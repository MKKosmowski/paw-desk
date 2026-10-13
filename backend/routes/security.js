const express = require('express');
const {db} = require("../database");
const publicUser = require("../utils/publicUser");
const {ObjectId} = require("mongodb");

const router = express.Router();

const requireLogin = (req, res, next) => {
    if(!req.session.userId) {
        return res.status(401).json({message: "Zaloguj się, aby wykonać akcję."});
    }

    next();
}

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