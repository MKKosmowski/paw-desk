const express = require('express');
const router = express.Router();
const {db} = require("../../db")
const validateEntryData = require("./entryValidation");
const getCategoryNames = require("./getCategoryNames");
const logActivity = require("../../utils/activityLog");

router.post('/entry', async (req, res) => {
    try {
        const entryData = validateEntryData(req.body, await getCategoryNames());
        if (entryData.message) {
            return res.status(400).json(entryData);
        }

        const entries = db.collection("entry");
        const result = await entries.insertOne({
            userId: req.session.userId,
            ...entryData,
            status: "open",
            createdAt: new Date(),
        });
        await logActivity({
            user: req.session.user,
            targetType: "entry",
            action: "create",
            targetId: result.insertedId,
            details: entryData.title,
        });

        // id jest potrzebne frontendowi, żeby po zapisie wpisu wgrać do niego obraz.
        return res.status(201).json({message: "Wpis dodano poprawnie", id: result.insertedId});
    } catch (err) {
        return res.status(500).json({message: "Błąd bazy danych"});
    }
})

module.exports = router;