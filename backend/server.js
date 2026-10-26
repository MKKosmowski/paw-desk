require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const session = require("express-session");

const authMiddleware = require("./middlewares/auth.js");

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

// Routers
const loginRouter = require("./routes/user/login");
const registrationRouter = require("./routes/user/registration");
const toolsRouter = require("./routes/tools");
const securityRouter = require("./routes/security");
const entriesRouter = require("./routes/entries/router");
// const {MongoClient} = require("mongodb");
const {client} = require("./database");

app.use("/api/registration", registrationRouter);
app.use("/api/", loginRouter);
app.use("/", toolsRouter);
app.use("/", securityRouter)
app.use("/api/", entriesRouter);

const startServer = async () => {
	try {
		await client.connect();

		// Listening
		app.listen(PORT, () => {
			console.log(`Listening on port ${PORT}`);
		});
	} catch(err) {
		console.error("Nie udało się połączyć z bazą danych: ", err.message)
	}
}

startServer();

