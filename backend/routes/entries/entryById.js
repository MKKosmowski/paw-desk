const express = require('express');
const {ObjectId} = require('mongodb');
const {db} = require("../../db");
const logger = require("../../utils/logger");
const validateEntryData = require("./entryValidation");
const getCategoryNames = require("./getCategoryNames");
const logActivity = require("../../utils/activityLog");
const {removeImageFile} = require("./entryImage");

const router = express.Router();
const isAdmin = (req) => req.session.user?.role === "admin";

router.put('/entry/:id', async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    if (!["open", "in_progress", "closed"].includes(req.body?.status)) {
        return res.status(400).json({message: "Nieprawidłowy status wpisu"});
    }

    try {
        const entryData = validateEntryData(req.body, await getCategoryNames());
        if (entryData.message) {
            return res.status(400).json(entryData);
        }

        const filter = {_id: new ObjectId(req.params.id)};
        if (!isAdmin(req)) {
            filter.userId = req.session.userId;
        }

        const result = await db.collection("entry").updateOne(
            filter,
            {$set: {...entryData, status: req.body.status, updatedAt: new Date()}},
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono wpisu"});
        }

        await logActivity({
            user: req.session.user,
            targetType: "entry",
            action: "update",
            targetId: req.params.id,
            details: `${entryData.title} (status: ${req.body.status})`,
        });

        return res.status(200).json({message: "Wpis zaktualizowano poprawnie"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd aktualizacji wpisu"});
    }
});

router.delete('/entry/:id', async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    try {
        const filter = {_id: new ObjectId(req.params.id)};
        if (!isAdmin(req)) {
            filter.userId = req.session.userId;
        }

        const entry = await db.collection("entry").findOne(filter);
        if (!entry) {
            return res.status(404).json({message: "Nie znaleziono wpisu"});
        }

        const result = await db.collection("entry").deleteOne(filter);

        if (result.deletedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono wpisu"});
        }

        await db.collection("messages").deleteMany({entryId: new ObjectId(req.params.id)});
        if (entry.image) {
            await removeImageFile(entry.image.fileName);
        }
        await logActivity({
            user: req.session.user,
            targetType: "entry",
            action: "delete",
            targetId: req.params.id,
            details: entry.title,
        });

        return res.status(200).json({message: "Wpis usunięto poprawnie"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd usuwania wpisu"});
    }
});

module.exports = router;
