const express = require('express');
const router = express.Router();
const {db} = require("../../database")

router.post('/entry', async (req, res) => {
    const title = req.body.title;

    try {
        const entries = db.collection("entry");
        await entries.insertOne({title: title})
    } catch (err) {
        res.status(500).json({message: "Błąd bazy danych"});
    }

    res.status(201).json({message: "Wpis dodano poprawnie"});
})

module.exports = router;