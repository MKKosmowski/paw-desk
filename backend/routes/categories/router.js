const express = require("express");
const {ObjectId} = require("mongodb");
const {db} = require("../../db");

const router = express.Router();
const MAX_CATEGORY_NAME_LENGTH = 100;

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

router.get("/", async (req, res) => {
    try {
        const categories = await db.collection("categories")
            .find({})
            .sort({name: 1})
            .toArray();

        return res.status(200).json({
            categories: categories.map(toPublicCategory),
        });
    } catch (err) {
        console.error(err);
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

        return res.status(201).json({
            message: "Kategoria dodana poprawnie",
            category: toPublicCategory({_id: result.insertedId, ...category}),
        });
    } catch (err) {
        console.error(err);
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
        console.error(err);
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

        const updatedCategory = await categories.findOne({_id: categoryId});
        return res.status(200).json({
            message: "Kategoria zaktualizowana poprawnie",
            category: toPublicCategory(updatedCategory),
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd aktualizacji kategorii"});
    }
});

router.delete("/:id", async (req, res) => {
    const categoryId = parseCategoryId(req.params.id);
    if (!categoryId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator kategorii"});
    }

    try {
        const result = await db.collection("categories").deleteOne({_id: categoryId});
        if (result.deletedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono kategorii"});
        }

        return res.status(200).json({message: "Kategoria usunięta poprawnie"});
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd usuwania kategorii"});
    }
});

module.exports = router;
