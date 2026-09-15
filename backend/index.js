const express = require("express");
const cors = require("cors");
const fs = require("fs");

const app = express();
const PORT = 3000;
const USERS_FILE_PATH = "./data/users.json";

app.use(cors());
app.use(express.json());

app.post("/api/registration", async (req, res) => {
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

	fs.readFile(USERS_FILE_PATH, "utf-8", (err, data) => {
		if (err) {
			return res
				.status(500)
				.json({ message: "Wystąpił błąd z plikiem users.json" });
		} else {
			const parsed = JSON.parse(data);

			if (parsed.users.find((u) => u.login == user.login))
				return res
					.status(400)
					.json({ message: "Użytkownik o podanym loginie już istnieje" });

			parsed.users.push(user);

			fs.writeFile(
				"./data/users.json",
				JSON.stringify(parsed, null, 2),
				(err) => {
					if (err) {
						return res.status(500).json({ message: "Błąd serwera" });
					}
					return res
						.status(201)
						.json({ message: "Pomyślnie dodano użytkownika" });
				},
			);
		}
	});
});

app.post("/api/login", (req, res) => {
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

		return res
			.status(200)
			.json({ message: "Zalogowano poprawnie", user: result });
	});
});

app.listen(PORT, () => {
	console.log(`Listening on port ${PORT}`);
});
