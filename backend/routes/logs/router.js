const express = require("express");
const {db} = require("../../db");
const logger = require("../../utils/logger");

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

// Zwraca undefined, gdy brak parametru, Date dla poprawnej daty (ISO) albo null dla błędnej.
function parseDate(value) {
    if (value === undefined) {
        return undefined;
    }

    const date = typeof value === "string" ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date : null;
}

function parseListOptions(query) {
    query = query || {};
    const page = parsePositiveInteger(query.page, DEFAULT_PAGE, Number.MAX_SAFE_INTEGER);
    const limit = parsePositiveInteger(query.limit, DEFAULT_LIMIT, MAX_LIMIT);
    const targetType = query.targetType;
    const dateFrom = parseDate(query.dateFrom);
    const dateTo = parseDate(query.dateTo);

    if (
        page === null ||
        limit === null ||
        dateFrom === null ||
        dateTo === null ||
        (dateFrom && dateTo && dateFrom > dateTo) ||
        (targetType !== undefined && (typeof targetType !== "string" || !TARGET_TYPES.has(targetType)))
    ) {
        return null;
    }

    return {page, limit, targetType, dateFrom, dateTo};
}

function buildFilter(options) {
    const filter = {};
    if (options.targetType) {
        filter.targetType = options.targetType;
    }
    if (options.dateFrom || options.dateTo) {
        filter.createdAt = {};
        if (options.dateFrom) {
            filter.createdAt.$gte = options.dateFrom;
        }
        if (options.dateTo) {
            filter.createdAt.$lte = options.dateTo;
        }
    }
    return filter;
}

function toPublicLog(log) {
    return {...log, _id: log._id.toString()};
}

router.get("/", async (req, res) => {
    const options = parseListOptions(req.query);
    if (!options) {
        return res.status(400).json({message: "Nieprawidłowe parametry listy logów"});
    }

    const filter = buildFilter(options);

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
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd pobierania logów"});
    }
});

module.exports = router;
