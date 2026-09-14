const express = require("express");
const cors = require("cors");
const fs = require("fs");

const app = express();
const PORT = 3000;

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

	fs.readFile("./data/users.json", "utf-8", (err, data) => {
		if (err) {
			return res
				.status(500)
				.json({ message: "Wystąpił błąd z plikiem users.json" });
		} else {
			const parsed = JSON.parse(data);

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

app.listen(PORT, () => {
	console.log(`Listening on port ${PORT}`);
});
