const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const session = require("express-session");
require("dotenv").config();

const SESSION_SECRET = process.env.SESSION_SECRET;

const COOKIE_NAME = process.env.COOKIE_NAME;
const COOKIE_OPTIONS = {
	httpOnly: true,
	sameSite: "lax",
	secure: false,
	maxAge: 60 * 60 * 1000,
};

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
		name: COOKIE_NAME,
		secret: SESSION_SECRET,
		resave: false,
		saveUninitialized: false,
		cookie: COOKIE_OPTIONS,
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

app.get("/check", (req, res) => {
	// const username = req.cookies.username || null;
	const user = req.session.user;

	res.status(200).json({ signedIn: typeof user.login === "string", user });
});

app.post("/api/logout", (req, res) => {
	req.session.destroy((err) => {
		if (err) return res.status(500).json({ message: "Błąd wylogowania" });

		res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: "lax" });

		return res.status(200).json({ message: "Wylogowano poprawnie" });
	});
});

app.get("/api/admin", (req, res) => {
	res.status(200).json({ message: "Tajna wiadomość" });
});

app.listen(PORT, () => {
	console.log(`Listening on port ${PORT}`);
});
