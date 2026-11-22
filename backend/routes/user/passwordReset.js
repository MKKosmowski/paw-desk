const express = require("express");
const {db} = require("../../db");
const logger = require("../../utils/logger");
const bcrypt = require("bcrypt");
const logActivity = require("../../utils/activityLog");

const router = express.Router();
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 100;

router.post("/", async (req, res) => {
    const data = req.body;

    if (!data || typeof data !== "object" || Array.isArray(data)) {
        return res.status(400).json({message: "Dane są nieprawidłowe"});
    } else if (typeof data.login !== "string" || !data.login.trim()) {
        return res.status(400).json({message: "Login musi być podany"});
    } else if (typeof data.password !== "string" || !data.password) {
        return res.status(400).json({message: "Hasło musi być podane"});
    } else if (data.password.length < MIN_PASSWORD_LENGTH) {
        return res.status(400).json({message: "Hasło musi mieć co najmniej 6 znaków"});
    } else if (data.password.length > MAX_PASSWORD_LENGTH) {
        return res.status(400).json({message: "Hasło może mieć maksymalnie 100 znaków"});
    }

    try {
        const users = db.collection("users");
        const user = await users.findOne({login: data.login.trim()});

        if (!user) {
            return res.status(404).json({message: "Nie znaleziono użytkownika o podanym loginie"});
        }

        await users.updateOne(
            {_id: user._id},
            {$set: {pendingPassword: await bcrypt.hash(data.password, 10), updatedAt: new Date()}},
        );

        await logActivity({
            user: {id: user._id, login: user.login},
            targetType: "user",
            action: "password_request",
            targetId: user._id,
            details: "Prośba o zmianę hasła",
        });

        return res.status(200).json({
            message: "Prośba wysłana. Nowe hasło zadziała po akceptacji administratora.",
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd serwera - nie można zapisać prośby o zmianę hasła"});
    }
});

module.exports = router;
