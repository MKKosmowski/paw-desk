const express = require("express");
// const fs = require("fs");
const {db} = require("../../db");
const logger = require("../../utils/logger");
const bcrypt = require("bcrypt");
const publicUser = require("../../utils/publicUser");

// const USERS_FILE_PATH = process.env.USERS_FILE_PATH;
const COOKIE_NAME = process.env.COOKIE_NAME;

const router = express.Router();

router.post("/login", async (req, res) => {
	const user = req.body;

	if (
		!user ||
		typeof user !== "object" ||
		Array.isArray(user) ||
		typeof user.login !== "string" ||
		!user.login.trim() ||
		typeof user.password !== "string" ||
		!user.password
	)
		return res
			.status(400)
			.json({ message: "Login oraz hasło nie zostały podane" });

	// File database
	// fs.readFile(USERS_FILE_PATH, "utf-8", (err, data) => {
	// 	if (err)
	// 		return res
	// 			.status(500)
	// 			.json({ message: "Błąd otwarcia pliku użytkowników" });
	//
	// 	const parsed = JSON.parse(data);
	//
	// 	const result = parsed.users.find(
	// 		(u) => u.login === user.login && u.password === user.password,
	// 	);
	//
	// 	if (!result)
	// 		return res.status(401).json({ message: "Niepoprawny login lub hasło" });
	//
	// 	// res.cookie("username", user.login, { maxAge: 60000, httpOnly: true });
	// 	const { password, ...signedIn } = result;
	// 	req.session.user = signedIn;
	//
	// 	return res
	// 		.status(200)
	// 		.json({ message: "Zalogowano poprawnie", user: signedIn });
	// });

	try {
		const users = db.collection("users");

		const foundUser = await users.findOne({login: user.login.trim()});

		if(!foundUser) return res.status(401).send({message: "Niepoprawny login lub hasło"});

		if(!await bcrypt.compare(user.password, foundUser.password)) {
			if (foundUser.pendingPassword && await bcrypt.compare(user.password, foundUser.pendingPassword)) {
				return res.status(401).send({
					message: "Twoja prośba o zmianę hasła czeka na akceptację administratora. Do tego czasu obowiązuje stare hasło.",
				});
			}

			return res.status(401).send({message: "Niepoprawny login lub hasło"});
		}
		// console.log(foundUser);

		const safeUser = publicUser(foundUser);

		req.session.regenerate((regenerateError) => {
			if (regenerateError) {
				logger.error("Błąd obsługi zapytania", regenerateError);
				return res.status(500).json({message: 'Nie udało się rozpocząć sesji'});
			}

			req.session.user = safeUser;
			req.session.userId = safeUser.id;

			req.session.save((saveError) => {
				if (saveError) {
					logger.error("Błąd obsługi zapytania", saveError);
					return res.status(500).json({
						message: 'Nie udało się zapisać sesji',
					});
				}

				return res.status(200).json({
					message: 'Zalogowano poprawnie',
					user: safeUser,
				});
			});
		});
	} catch (err) {
		logger.error("Błąd obsługi zapytania", err);
		return res.status(500).send({message: "Błąd serwera - nie można pobrać użytkownika z bazy danych"})
	}
});

router.post("/logout", (req, res) => {
	req.session.destroy((err) => {
		if (err) return res.status(500).json({ message: "Błąd wylogowania" });

		res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: "lax" });

		return res.status(200).json({ message: "Wylogowano poprawnie" });
	});
});

module.exports = router;
