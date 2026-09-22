const express = require("express");
const fs = require("fs");
const USERS_FILE_PATH = process.env.USERS_FILE_PATH;

const router = express.Router();

router.post("/", (req, res) => {
	const user = req.body;

	if (!user.login || !user.password)
		return res
			.status(400)
			.json({ message: "Login oraz hasło nie zostały podane" });

	fs.readFile(USERS_FILE_PATH, "utf-8", (err, data) => {
		if (err)
			return res
				.status(500)
				.json({ message: "Błąd otwarcia pliku użytkowników" });

		const parsed = JSON.parse(data);

		const result = parsed.users.find(
			(u) => u.login == user.login && u.password == user.password,
		);

		if (!result)
			return res.status(401).json({ message: "Niepoprawny login lub hasło" });

		// res.cookie("username", user.login, { maxAge: 60000, httpOnly: true });
		const { password, ...signedIn } = result;
		req.session.user = signedIn;

		return res
			.status(200)
			.json({ message: "Zalogowano poprawnie", user: signedIn });
	});
});

module.exports = router;
