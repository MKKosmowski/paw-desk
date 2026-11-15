const express = require('express');
const {db} = require("../db");
const publicUser = require("../utils/publicUser");
const {ObjectId} = require("mongodb");
const requireLogin = require("../middlewares/requireLogin");

const router = express.Router();

// Kept for the assignment; the frontend currently uses /api/check instead.
router.get("/api/me", requireLogin, async (req, res, next) => {
    try {
        const users = db.collection("users");
        const user = await users.findOne({
            _id: new ObjectId(req.session.userId),
        });

        if(!user) {
            return req.session.destroy(() => {
                res.status(401).json({message: "Konto nie istnieje."});
            });
        }

        return res.status(200).json({user: publicUser(user)});
    } catch(error) {
        return next(error);
    }
})

module.exports = router;