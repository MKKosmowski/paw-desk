const express = require('express');
const router = express.Router();
const {db} = require("../../database")
const validateEntryData = require("./entryValidation");

router.post('/entry', async (req, res) => {
    const entryData = validateEntryData(req.body);
    if (entryData.message) {
        return res.status(400).json(entryData);
    }

    try {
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