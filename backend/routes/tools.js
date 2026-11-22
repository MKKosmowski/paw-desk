const express = require("express");
const {ObjectId} = require("mongodb");
const {db} = require("../db");
const logger = require("../utils/logger");
const publicUser = require("../utils/publicUser");

const router = express.Router();

router.get("/api/income", (req, res) => {
    res.status(200).json({
        message: `Witaj, ${req.query.imie} ${req.query.nazwisko}, twój dochód to ${req.query.kwota}`,
    });
});

router.get("/api/check",(req, res) => {
    if (!req.session?.userId || !ObjectId.isValid(req.session.userId)) {
        return res.status(200).json({signedIn: false, user: null});
    }

    return db.collection("users").findOne({_id: new ObjectId(req.session.userId)})
        .then((user) => {
            if (!user) {
            return req.session.destroy((error) => {
                if (error) {
                    logger.error("Błąd obsługi zapytania", error);
                    return res.status(500).json({message: "Błąd sprawdzania sesji"});
                }

                    res.status(200).json({signedIn: false, user: null});
                });
            }

            const safeUser = publicUser(user);
            req.session.user = safeUser;
            return res.status(200).json({signedIn: true, user: safeUser});
        })
        .catch((error) => {
            logger.error("Błąd obsługi zapytania", error);
            return res.status(500).json({message: "Błąd sprawdzania sesji"});
        });
});

router.get("/api/admin", (req, res) => {
    res.status(200).json({ message: "Tajna wiadomość" });
});

module.exports = router;