const express = require('express');
const router = express.Router();
const {db} = require('../../database')

router.get('/entries', async (req, res) => {
    const entriesCollection = db.collection("entry");

    const entriesList = await entriesCollection.find({}).toArray();

    return res.status(200).send({entries: entriesList});

})

module.exports = router;