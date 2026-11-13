const express = require("express");
const {db} = require("../../db");

const router = express.Router();
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const TARGET_TYPES = new Set(["user", "entry", "category"]);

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
    const targetType = query.targetType;

    if (
        page === null ||
        limit === null ||
        (targetType !== undefined && (typeof targetType !== "string" || !TARGET_TYPES.has(targetType)))
    ) {
        return null;
    }

    return {page, limit, targetType};
}

function toPublicLog(log) {
    return {...log, _id: log._id.toString()};
}

router.get("/", async (req, res) => {
    const options = parseListOptions(req.query);
    if (!options) {
        return res.status(400).json({message: "Nieprawidłowe parametry listy logów"});
    }

    const filter = options.targetType ? {targetType: options.targetType} : {};

    try {
        const logsCollection = db.collection("logs");
        const total = await logsCollection.countDocuments(filter);
        const logs = await logsCollection
            .find(filter)
            .sort({createdAt: -1})
            .skip((options.page - 1) * options.limit)
            .limit(options.limit)
            .toArray();

        return res.status(200).json({
            logs: logs.map(toPublicLog),
            pagination: {
                page: options.page,
                limit: options.limit,
                total,
                totalPages: Math.ceil(total / options.limit),
            },
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd pobierania logów"});
    }
});

module.exports = router;
