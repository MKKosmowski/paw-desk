const express = require("express");
const {ObjectId} = require("mongodb");
const {db} = require("../../db");
const logger = require("../../utils/logger");
const logActivity = require("../../utils/activityLog");

const router = express.Router();
const MAX_CATEGORY_NAME_LENGTH = 100;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const SORT_FIELDS = new Set(["name", "createdAt"]);

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateCategoryName(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return {message: "Dane kategorii są nieprawidłowe"};
    }

    if (typeof body.name !== "string" || !body.name.trim()) {
        return {message: "Nazwa kategorii musi być podana"};
    }

    const name = body.name.trim();
    if (name.length > MAX_CATEGORY_NAME_LENGTH) {
        return {message: "Nazwa kategorii może mieć maksymalnie 100 znaków"};
    }

    return {
        name,
        normalizedName: name.toLowerCase(),
    };
}

function toPublicCategory(category) {
    return {
        _id: category._id.toString(),
        name: category.name,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
    };
}

function parseCategoryId(id) {
    return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

function parsePositiveInteger(value, fallback, maximum) {
    if (value === undefined) {
        return fallback;
    }

    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
        return null;
    }

    const number = Number(value);
    return number <= maximum ? number : null;
}

function parseListOptions(query) {
    query = query || {};
    const page = parsePositiveInteger(query.page, DEFAULT_PAGE, Number.MAX_SAFE_INTEGER);
    const limit = parsePositiveInteger(query.limit, DEFAULT_LIMIT, MAX_LIMIT);
    const sort = query.sort ?? "name";
    const order = query.order ?? "asc";
    const search = query.search;

    if (
        page === null ||
        limit === null ||
        typeof sort !== "string" ||
        !SORT_FIELDS.has(sort) ||
        typeof order !== "string" ||
        !["asc", "desc"].includes(order) ||
        (search !== undefined && (
            typeof search !== "string" ||
            search.trim().length === 0 ||
            search.length > MAX_CATEGORY_NAME_LENGTH
        ))
    ) {
        return null;
    }

    return {
        page,
        limit,
        sort,
        direction: order === "asc" ? 1 : -1,
        search: search?.trim(),
    };
}

router.get("/", async (req, res) => {
    const options = parseListOptions(req.query);
    if (!options) {
        return res.status(400).json({message: "Nieprawidłowe parametry listy kategorii"});
    }

    const filter = options.search
        ? {normalizedName: {$regex: options.search.toLowerCase(), $options: "i"}}
        : {};

    try {
        const categoriesCollection = db.collection("categories");
        const total = await categoriesCollection.countDocuments(filter);
        const categories = await categoriesCollection
            .find(filter)
            .sort({[options.sort]: options.direction})
            .skip((options.page - 1) * options.limit)
            .limit(options.limit)
            .toArray();

        return res.status(200).json({
            categories: categories.map(toPublicCategory),
            pagination: {
                page: options.page,
                limit: options.limit,
                total,
                totalPages: Math.ceil(total / options.limit),
            },
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd pobierania kategorii"});
    }
});

router.post("/", async (req, res) => {
    const categoryData = validateCategoryName(req.body);
    if (categoryData.message) {
        return res.status(400).json(categoryData);
    }

    try {
        const categories = db.collection("categories");
        const duplicate = await categories.findOne({
            normalizedName: categoryData.normalizedName,
        });

        if (duplicate) {
            return res.status(409).json({message: "Kategoria o tej nazwie już istnieje"});
        }

        const now = new Date();
        const category = {
            ...categoryData,
            createdAt: now,
            updatedAt: now,
        };
        const result = await categories.insertOne(category);
        await logActivity({
            user: req.session.user,
            targetType: "category",
            action: "create",
            targetId: result.insertedId,
            details: category.name,
        });

        return res.status(201).json({
            message: "Kategoria dodana poprawnie",
            category: toPublicCategory({_id: result.insertedId, ...category}),
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd dodawania kategorii"});
    }
});

router.get("/:id", async (req, res) => {
    const categoryId = parseCategoryId(req.params.id);
    if (!categoryId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator kategorii"});
    }

    try {
        const category = await db.collection("categories").findOne({_id: categoryId});
        if (!category) {
            return res.status(404).json({message: "Nie znaleziono kategorii"});
        }

        return res.status(200).json({category: toPublicCategory(category)});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd pobierania kategorii"});
    }
});

router.put("/:id", async (req, res) => {
    const categoryId = parseCategoryId(req.params.id);
    if (!categoryId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator kategorii"});
    }

    const categoryData = validateCategoryName(req.body);
    if (categoryData.message) {
        return res.status(400).json(categoryData);
    }

    try {
        const categories = db.collection("categories");
        const currentCategory = await categories.findOne({_id: categoryId});
        if (!currentCategory) {
            return res.status(404).json({message: "Nie znaleziono kategorii"});
        }

        const duplicate = await categories.findOne({
            normalizedName: categoryData.normalizedName,
        });

        if (duplicate && duplicate._id.toString() !== categoryId.toString()) {
            return res.status(409).json({message: "Kategoria o tej nazwie już istnieje"});
        }

        const result = await categories.updateOne(
            {_id: categoryId},
            {$set: {...categoryData, updatedAt: new Date()}},
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono kategorii"});
        }

        await db.collection("entry").updateMany(
            {
                category: {
                    $regex: `^${escapeRegex(currentCategory.normalizedName ?? currentCategory.name)}$`,
                    $options: "i",
                },
            },
            {$set: {category: categoryData.name}},
        );
        await logActivity({
            user: req.session.user,
            targetType: "category",
            action: "update",
            targetId: categoryId,
            details: `${currentCategory.name} → ${categoryData.name}`,
        });

        const updatedCategory = await categories.findOne({_id: categoryId});
        return res.status(200).json({
            message: "Kategoria zaktualizowana poprawnie",
            category: toPublicCategory(updatedCategory),
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd aktualizacji kategorii"});
    }
});

router.delete("/:id", async (req, res) => {
    const categoryId = parseCategoryId(req.params.id);
    if (!categoryId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator kategorii"});
    }

    try {
        const categories = db.collection("categories");
        const category = await categories.findOne({_id: categoryId});
        if (!category) {
            return res.status(404).json({message: "Nie znaleziono kategorii"});
        }

        const result = await categories.deleteOne({_id: categoryId});
        if (result.deletedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono kategorii"});
        }

        await db.collection("entry").updateMany(
            {
                category: {
                    $regex: `^${escapeRegex(category.normalizedName ?? category.name)}$`,
                    $options: "i",
                },
            },
            {$set: {category: "Usunięta kategoria"}},
        );
        await logActivity({
            user: req.session.user,
            targetType: "category",
            action: "delete",
            targetId: categoryId,
            details: category.name,
        });

        return res.status(200).json({message: "Kategoria usunięta poprawnie"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd usuwania kategorii"});
    }
});

module.exports = router;
