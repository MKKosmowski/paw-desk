const express = require('express');
const router = express.Router();
const {db} = require("../../db")
const validateEntryData = require("./entryValidation");
const getCategoryNames = require("./getCategoryNames");

router.post('/entry', async (req, res) => {
    try {
        const entryData = validateEntryData(req.body, await getCategoryNames());
        if (entryData.message) {
            return res.status(400).json(entryData);
        }

        const entries = db.collection("entry");
        await entries.insertOne({
            userId: req.session.userId,
            ...entryData,
            status: "open",
            createdAt: new Date(),
        });
    } catch (err) {
        return res.status(500).json({message: "Błąd bazy danych"});
    }

    res.status(201).json({message: "Wpis dodano poprawnie"});
})

module.exports = router;