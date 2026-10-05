const express = require("express");
const fs = require("fs");
const {db} = require("../../database");
const USERS_FILE_PATH = process.env.USERS_FILE_PATH;

const router = express.Router();

router.post("/", async (req, res) => {
	const user = req.body;

	if (!user.firstname) {
		return res.status(400).json({ message: "Imię musi być podane" });
	} else if (!user.lastname) {
		return res.status(400).json({ message: "Imię musi być podane" });
	} else if (!user.login) {
		return res.status(400).json({ message: "Imię musi być podane" });
	} else if (!user.password) {
		return res.status(400).json({ message: "Imię musi być podane" });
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
	} catch (err) {

	}
});

module.exports = router;
