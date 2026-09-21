const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const session = require("express-session");

const app = express();
const PORT = 3000;

function authMiddleware(req, res, next) {
	if (req.headers.authorization === "haslo123") {
		next();
	} else {
		return res.status(403).json({ message: "Brak autoryzacji" });
	}
}

app.use(
	cors({
		origin: "http://localhost:4200",
		credentials: true,
	}),
);
app.use(express.json());
app.use(cookieParser());
app.use(
	session({
		secret: "klucz",
		resave: false,
		saveUninitialized: true,
		cookie: { secure: true },
	}),
);

app.use("/api/admin", authMiddleware);

const loginRouter = require("./routes/user/login");
const registrationRouter = require("./routes/user/registration");

app.use("/api/registration", registrationRouter);
app.use("/api/login", loginRouter);

app.get("/api/income", (req, res) => {
	res.status(200).json({
		message: `Witaj, ${req.query.imie} ${req.query.nazwisko}, twój dochód to ${req.query.kwota}`,
	});
});

app.get("/api/check", (req, res) => {
	const username = req.cookies.username || null;

	res.status(200).json({ signedIn: username });
});

app.get("/api/admin", (req, res) => {
	res.status(200).json({ message: "Tajna wiadomość" });
});

app.listen(PORT, () => {
	console.log(`Listening on port ${PORT}`);
});
