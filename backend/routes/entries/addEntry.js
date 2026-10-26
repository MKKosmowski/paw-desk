const express = require('express');
const router = express.Router();
const {db} = require("../../database")

router.post('/entry', async (req, res) => {
    const title = req.body?.title;

    if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({message: "Tytuł wpisu musi być podany"});
    }

    if (title.trim().length > 200) {
        return res.status(400).json({message: "Tytuł wpisu może mieć maksymalnie 200 znaków"});
    }

    try {
        const entries = db.collection("entry");
        await entries.insertOne({title: title.trim()});
    } catch (err) {
        return res.status(500).json({message: "Błąd bazy danych"});
    }

    res.status(201).json({message: "Wpis dodano poprawnie"});
})

module.exports = router;