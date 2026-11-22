const express = require("express");
const {db} = require("../../db");
const logger = require("../../utils/logger");

const router = express.Router();
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const SORT_FIELDS = new Set(["createdAt", "title", "status", "category"]);
const ENTRY_STATUSES = new Set(["open", "in_progress", "closed"]);

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
    const page = parsePositiveInteger(query.page, DEFAULT_PAGE, Number.MAX_SAFE_INTEGER);
    const limit = parsePositiveInteger(query.limit, DEFAULT_LIMIT, MAX_LIMIT);
    const sort = query.sort ?? "createdAt";
    const order = query.order ?? "desc";
    const scope = query.scope ?? "all";
    const category = query.category;
    const status = query.status;

    if (
        page === null ||
        limit === null ||
        typeof sort !== "string" ||
        !SORT_FIELDS.has(sort) ||
        typeof order !== "string" ||
        !["asc", "desc"].includes(order) ||
        typeof scope !== "string" ||
        !["all", "mine"].includes(scope) ||
        (category !== undefined && (
            typeof category !== "string" || category.trim().length === 0 || category.length > 100
        )) ||
        (status !== undefined && (typeof status !== "string" || !ENTRY_STATUSES.has(status)))
    ) {
        return null;
    }

    return {
        page,
        limit,
        sort,
        direction: order === "asc" ? 1 : -1,
        scope,
        category: category?.trim(),
        status,
    };
}

router.get("/entries", async (req, res) => {
    const options = parseListOptions(req.query);
    if (!options) {
        return res.status(400).json({message: "Nieprawidłowe parametry listy wpisów"});
    }

    const filter = {};
    if (options.scope === "mine") {
        filter.userId = req.session.userId;
    }
    if (options.category) {
        filter.category = {
            $regex: `^${escapeRegex(options.category)}$`,
            $options: "i",
        };
    }
    if (options.status) {
        filter.status = options.status;
    }

    try {
        const entriesCollection = db.collection("entry");
        const total = await entriesCollection.countDocuments(filter);
        const entriesList = await entriesCollection
            .find(filter)
            .sort({[options.sort]: options.direction})
            .skip((options.page - 1) * options.limit)
            .limit(options.limit)
            .toArray();

        return res.status(200).json({
            entries: entriesList,
            pagination: {
                page: options.page,
                limit: options.limit,
                total,
                totalPages: Math.ceil(total / options.limit),
            },
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd pobierania wpisów"});
    }
});

module.exports = router;
