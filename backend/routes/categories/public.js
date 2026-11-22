const express = require("express");
const {db} = require("../../db");
const logger = require("../../utils/logger");
const requireLogin = require("../../middlewares/requireLogin");

const router = express.Router();

router.get("/", requireLogin, async (req, res) => {
    try {
        const categories = await db.collection("categories")
            .find({})
            .sort({name: 1})
            .toArray();

        return res.status(200).json({
            categories: categories.map((category) => ({
                _id: category._id.toString(),
                name: category.name,
                normalizedName: category.normalizedName ?? category.name.toLowerCase(),
            })),
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd pobierania kategorii"});
    }
});

module.exports = router;
