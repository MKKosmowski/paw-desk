const express = require('express');
const {ObjectId} = require('mongodb');
const {db} = require("../../database");
const validateEntryData = require("./entryValidation");

const router = express.Router();

router.put('/entry/:id', async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    if (!["open", "in_progress", "closed"].includes(req.body?.status)) {
        return res.status(400).json({message: "Nieprawidłowy status wpisu"});
    }

    const entryData = validateEntryData(req.body);
    if (entryData.message) {
        return res.status(400).json(entryData);
    }

    try {
        const result = await db.collection("entry").updateOne(
            {_id: new ObjectId(req.params.id), userId: req.session.userId},
            {$set: {...entryData, status: req.body.status, updatedAt: new Date()}},
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono wpisu"});
        }

        return res.status(200).json({message: "Wpis zaktualizowano poprawnie"});
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd aktualizacji wpisu"});
    }
});

router.delete('/entry/:id', async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    try {
        const result = await db.collection("entry").deleteOne({
            _id: new ObjectId(req.params.id),
            userId: req.session.userId,
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono wpisu"});
        }

        return res.status(200).json({message: "Wpis usunięto poprawnie"});
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd usuwania wpisu"});
    }
});

module.exports = router;
