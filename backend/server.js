require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const {rateLimit} = require("express-rate-limit");
const helmet = require("helmet");

const authMiddleware = require("./middlewares/auth.js");
const {client} = require("./db");
const logger = require("./utils/logger");

// Constants
const SESSION_SECRET = process.env.SESSION_SECRET;

const COOKIE_NAME = process.env.COOKIE_NAME;

const COOKIE_OPTIONS = {
	httpOnly: true,
	sameSite: "lax",
	secure: process.env.COOKIE_SECURE === "true", // true dopiero po wdrożeniu HTTPS
	maxAge: 60 * 60 * 1000,
};

// Express initialization
const app = express();
const PORT = 3000;

// Backend stoi za nginx: IP klienta bierzemy z nagłówka X-Forwarded-For (potrzebne rate limitowi).
app.set("trust proxy", 1);

// Każde zapytanie: jedna linia JSON (ścieżka bez query stringa, bez body).
app.use((req, res, next) => {
	const start = Date.now();
	const path = req.originalUrl.split("?")[0];
	res.on("finish", () => {
		logger.info("request", {
			method: req.method,
			path,
			status: res.statusCode,
			durationMs: Date.now() - start,
			ip: req.ip,
		});
	});
	next();
});

// Middlewares
app.use(
	helmet({
		crossOriginResourcePolicy: { policy: "same-site" },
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
		// Sessions are stored in MongoDB (collection "sessions"), so they survive a restart.
		store: MongoStore.create({client, dbName: process.env.MONGODB_DBNAME}),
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
			logger.info(`Listening on port ${PORT}`);
		});
	} catch(err) {
		logger.error("Nie udało się połączyć z bazą danych", err);
	}
}

startServer();
