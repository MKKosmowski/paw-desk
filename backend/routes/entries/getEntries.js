const express = require('express');
const router = express.Router();
const {db} = require('../../database')

router.get('/entries', async (req, res) => {
    try {
        const entriesCollection = db.collection("entry");
        const entriesList = await entriesCollection
            .find({userId: req.session.userId})
            .sort({createdAt: -1})
            .toArray();

        return res.status(200).send({entries: entriesList});
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd pobierania wpisów"});
    }
})

module.exports = router;