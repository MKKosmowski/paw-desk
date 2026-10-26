const express = require('express');
const router = express.Router();
const {db} = require("../../database")

const categories = ["technical", "account", "billing", "other"];

router.post('/entry', async (req, res) => {
    const title = req.body?.title;
    const description = req.body?.description;
    const category = req.body?.category;

    if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({message: "Tytuł wpisu musi być podany"});
    }

    if (title.trim().length > 200) {
        return res.status(400).json({message: "Tytuł wpisu może mieć maksymalnie 200 znaków"});
    }

    if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({message: "Opis wpisu musi być podany"});
    }

    if (typeof category !== "string" || !categories.includes(category.trim())) {
        return res.status(400).json({message: "Nieprawidłowa kategoria wpisu"});
    }

    try {
        const entries = db.collection("entry");
        await entries.insertOne({
            userId: req.session.userId,
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            status: "new",
            createdAt: new Date(),
        });
    } catch (err) {
        return res.status(500).json({message: "Błąd bazy danych"});
    }

    res.status(201).json({message: "Wpis dodano poprawnie"});
})

module.exports = router;