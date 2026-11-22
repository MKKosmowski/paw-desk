const express = require("express");
// const fs = require("fs");
const {db} = require("../../db");
const logger = require("../../utils/logger");
const bcrypt = require("bcrypt");
const logActivity = require("../../utils/activityLog");
// const USERS_FILE_PATH = process.env.USERS_FILE_PATH;

const router = express.Router();

router.post("/", async (req, res) => {
    const user = req.body;

    if (!user || typeof user !== "object" || Array.isArray(user)) {
        return res.status(400).json({message: "Dane użytkownika są nieprawidłowe"});
    } else if (typeof user.firstname !== "string" || !user.firstname.trim()) {
        return res.status(400).json({message: "Imię musi być podane"});
    } else if (typeof user.lastname !== "string" || !user.lastname.trim()) {
        return res.status(400).json({message: "Nazwisko musi być podane"});
    } else if (typeof user.login !== "string" || !user.login.trim()) {
        return res.status(400).json({message: "Login musi być podany"});
    } else if (typeof user.password !== "string" || !user.password) {
        return res.status(400).json({message: "Hasło musi być podane"});
    } else if (user.password.length < 6) {
        return res.status(400).json({message: "Hasło musi mieć co najmniej 6 znaków"});
    }

    // File database
    // fs.readFile(USERS_FILE_PATH, "utf-8", (err, data) => {
    // 	if (err) {
    // 		return res
    // 			.status(500)
    // 			.json({ message: "Wystąpił błąd z plikiem users.json" });
    // 	} else {
    // 		const parsed = JSON.parse(data);
    //
    // 		if (parsed.users.find((u) => u.login == user.login))
    // 			return res
    // 				.status(400)
    // 				.json({ message: "Użytkownik o podanym loginie już istnieje" });
    //
    // 		parsed.users.push(user);
    //
    // 		fs.writeFile(
    // 			"./data/users.json",
    // 			JSON.stringify(parsed, null, 2),
    // 			(err) => {
    // 				if (err) {
    // 					return res.status(500).json({ message: "Błąd serwera" });
    // 				}
    // 				return res
    // 					.status(201)
    // 					.json({ message: "Pomyślnie dodano użytkownika" });
    // 			},
    // 		);
    // 	}
    // });

    try {
        const users = db.collection("users");
        const login = user.login.trim();
        const loginFound = await users.findOne({login: login});

        if (loginFound) return res.status(400).send({message: "Użytkownik o tym loginie już istnieje"})

        const cleanUser = {
            password: await bcrypt.hash(user.password, 10),
            login: login,
            firstname: user.firstname.trim(),
            lastname: user.lastname.trim(),
            role: "user",
        }

        const result = await users.insertOne({...cleanUser, createdAt: new Date(), updatedAt: new Date()});
        await logActivity({
            user: {id: result.insertedId, login},
            targetType: "user",
            action: "register",
            targetId: result.insertedId,
            details: `Rejestracja konta ${login}`,
        });

        return res.status(201).send({message: "Pomyślnie dodano użytkownika"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err)
        return res.status(500).send({message: "Błąd serwera - nie można dodać użytkownika"});
    }
});

module.exports = router;
