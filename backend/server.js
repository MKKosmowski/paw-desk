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
const toolsRouter = require("./routes/tools");

app.use("/api/registration", registrationRouter);
app.use("/api/", loginRouter);
app.use("/", toolsRouter);

app.listen(PORT, () => {
	console.log(`Listening on port ${PORT}`);
});
