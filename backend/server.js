require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const {rateLimit} = require("express-rate-limit");
const helmet = require("helmet");

const authMiddleware = require("./middlewares/auth.js");

function isAllowedLanOrigin(origin) {
	if (!origin) {
		return true;
	}

	try {
		const url = new URL(origin);
		if (url.protocol !== "http:") {
			return false;
		}

		const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
		if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1") {
			return true;
		}

		if (/^f[cd][0-9a-f]{2}:/.test(hostname) || /^fe[89ab][0-9a-f]{2}:/.test(hostname)) {
			return true;
		}

		const octets = hostname.split(".").map(Number);
		if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
			return false;
		}

		return (
			octets[0] === 10 ||
			(octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
			(octets[0] === 192 && octets[1] === 168)
		);
	} catch {
		return false;
	}
}

// Constants
const SESSION_SECRET = process.env.SESSION_SECRET;

const COOKIE_NAME = process.env.COOKIE_NAME;

const COOKIE_OPTIONS = {
	httpOnly: true,
	sameSite: "lax",
	secure: false,
	maxAge: 60 * 60 * 1000,
};

// Express initialization
const app = express();
const PORT = 3000;

// Middlewares
app.use(
	helmet({
		crossOriginResourcePolicy: { policy: "same-site" },
	}),
);
app.use(
	cors({
		origin: (origin, callback) => {
			callback(null, isAllowedLanOrigin(origin));
		},
		credentials: true,
	}),
);
app.use(express.json({limit: "100kb"}));
app.use(cookieParser());
app.use(
	session({
		name: COOKIE_NAME,
		secret: SESSION_SECRET,
		resave: false,
		saveUninitialized: false,
		rolling: true, // Refresh the session cookie while the user is active.
		cookie: COOKIE_OPTIONS,
	}),
);
app.use(rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	limit: 100, // 100 requests
	message: { message: "Zbyt wiele zapytań. Spróbuj ponownie później." },
	standardHeaders: "draft-8",
	legacyHeaders: false
}))

const loginLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 10,
	message: { message: "Zbyt wiele zapytań. Spróbuj ponownie później." },
	standardHeaders: "draft-8",
	legacyHeaders: false
});

const registrationLimiter = rateLimit({
	windowMs: 60 * 60 * 1000,
	limit: 5,
	message: { message: "Zbyt wiele zapytań. Spróbuj ponownie później." },
	standardHeaders: "draft-8",
	legacyHeaders: false
});

const passwordResetLimiter = rateLimit({
	windowMs: 60 * 60 * 1000,
	limit: 5,
	message: { message: "Zbyt wiele zapytań. Spróbuj ponownie później." },
	standardHeaders: "draft-8",
	legacyHeaders: false
});

const createEntryLimiter = rateLimit({
	windowMs: 10 * 60 * 1000,
	limit: 5,
	message: { message: "Zbyt wiele zapytań. Spróbuj ponownie później." },
	standardHeaders: "draft-8",
	legacyHeaders: false
});

const messageLimiter = rateLimit({
	windowMs: 10 * 60 * 1000,
	limit: 20,
	message: { message: "Zbyt wiele zapytań. Spróbuj ponownie później." },
	standardHeaders: "draft-8",
	legacyHeaders: false
});

const imageLimiter = rateLimit({
	windowMs: 10 * 60 * 1000,
	limit: 10,
	message: { message: "Zbyt wiele zapytań. Spróbuj ponownie później." },
	standardHeaders: "draft-8",
	legacyHeaders: false
});

app.post("/api/login", loginLimiter);
app.post("/api/registration", registrationLimiter);
app.post("/api/password-reset", passwordResetLimiter);
app.post("/api/entry", createEntryLimiter);
app.post("/api/entry/:id/messages", messageLimiter);
app.put("/api/entry/:id/image", imageLimiter);

app.use("/api/admin", authMiddleware);

// Routers
const loginRouter = require("./routes/user/login");
const registrationRouter = require("./routes/user/registration");
const passwordResetRouter = require("./routes/user/passwordReset");
const toolsRouter = require("./routes/tools");
const securityRouter = require("./routes/security");
const entriesRouter = require("./routes/entries/router");
const categoriesRouter = require("./routes/categories/router");
const publicCategoriesRouter = require("./routes/categories/public");
const adminUsersRouter = require("./routes/user/router");
const logsRouter = require("./routes/logs/router");
// const {MongoClient} = require("mongodb");
const {client} = require("./db");

app.use("/api/registration", registrationRouter);
app.use("/api/password-reset", passwordResetRouter);
app.use("/api/", loginRouter);
app.use("/", toolsRouter);
app.use("/", securityRouter)
app.use("/api/", entriesRouter);
app.use("/api/categories", publicCategoriesRouter);
app.use("/api/admin/categories", categoriesRouter);
app.use("/api/admin/users", adminUsersRouter);
app.use("/api/admin/logs", logsRouter);

const startServer = async () => {
	try {
		await client.connect();

		// Listening
		app.listen(PORT, "0.0.0.0", () => {
			console.log(`Listening on port ${PORT}`);
		});
	} catch(err) {
		console.error("Nie udało się połączyć z bazą danych: ", err.message)
	}
}

startServer();
