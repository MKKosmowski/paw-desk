const express = require("express");
const publicUser = require("../utils/publicUser");

const router = express.Router();

router.get("/api/income", (req, res) => {
    res.status(200).json({
        message: `Witaj, ${req.query.imie} ${req.query.nazwisko}, twój dochód to ${req.query.kwota}`,
    });
});

router.get("/check", (req, res) => {
    // const username = req.cookies.username || null;
    const user = req.session.user ? publicUser(req.session.user) : null;

    res.status(200).json({ signedIn: user !== null, user });
});

router.get("/api/admin", (req, res) => {
    res.status(200).json({ message: "Tajna wiadomość" });
});

module.exports = router;