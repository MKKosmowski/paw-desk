const express = require("express");
const {ObjectId} = require("mongodb");
const bcrypt = require("bcrypt");
const {db} = require("../../db");
const publicUser = require("../../utils/publicUser");

const router = express.Router();
const MAX_FIELD_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 6;

function validateUser(body, passwordRequired) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return {message: "Dane użytkownika są nieprawidłowe"};
    }

    const fields = [
        ["firstname", "Imię"],
        ["lastname", "Nazwisko"],
        ["login", "Login"],
    ];
    for (const [field, label] of fields) {
        if (typeof body[field] !== "string" || !body[field].trim()) {
            return {message: `${label} musi być podane`};
        }
        if (body[field].trim().length > MAX_FIELD_LENGTH) {
            return {message: `${label} może mieć maksymalnie 100 znaków`};
        }
    }

    if (body.role !== "user" && body.role !== "admin") {
        return {message: "Rola użytkownika jest nieprawidłowa"};
    }

    if (body.password !== undefined && typeof body.password !== "string") {
        return {message: "Hasło jest nieprawidłowe"};
    }

    const hasPassword = typeof body.password === "string" && body.password.length > 0;
    if (passwordRequired && !hasPassword) {
        return {message: "Hasło musi być podane"};
    }
    if (hasPassword && body.password.length < MIN_PASSWORD_LENGTH) {
        return {message: "Hasło musi mieć co najmniej 6 znaków"};
    }
    if (hasPassword && body.password.length > MAX_FIELD_LENGTH) {
        return {message: "Hasło może mieć maksymalnie 100 znaków"};
    }

    return {
        firstname: body.firstname.trim(),
        lastname: body.lastname.trim(),
        login: body.login.trim(),
        role: body.role,
        password: hasPassword ? body.password : null,
    };
}

function parseUserId(id) {
    return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

function isCurrentUser(req, userId) {
    return req.session?.userId?.toString() === userId.toString();
}

router.get("/", async (req, res) => {
    try {
        const users = await db.collection("users")
            .find({})
            .sort({login: 1})
            .toArray();

        return res.status(200).json({
            users: users.map(publicUser),
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd pobierania użytkowników"});
    }
});

router.post("/", async (req, res) => {
    const userData = validateUser(req.body, true);
    if (userData.message) {
        return res.status(400).json(userData);
    }

    try {
        const users = db.collection("users");
        const duplicate = await users.findOne({login: userData.login});
        if (duplicate) {
            return res.status(409).json({message: "Użytkownik o tym loginie już istnieje"});
        }

        const now = new Date();
        const user = {
            firstname: userData.firstname,
            lastname: userData.lastname,
            login: userData.login,
            password: await bcrypt.hash(userData.password, 10),
            role: userData.role,
            createdAt: now,
            updatedAt: now,
        };
        const result = await users.insertOne(user);

        return res.status(201).json({
            message: "Użytkownik dodany poprawnie",
            user: publicUser({_id: result.insertedId, ...user}),
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd dodawania użytkownika"});
    }
});

router.get("/:id", async (req, res) => {
    const userId = parseUserId(req.params.id);
    if (!userId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator użytkownika"});
    }

    try {
        const user = await db.collection("users").findOne({_id: userId});
        if (!user) {
            return res.status(404).json({message: "Nie znaleziono użytkownika"});
        }

        return res.status(200).json({user: publicUser(user)});
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd pobierania użytkownika"});
    }
});

router.put("/:id", async (req, res) => {
    const userId = parseUserId(req.params.id);
    if (!userId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator użytkownika"});
    }

    const userData = validateUser(req.body, false);
    if (userData.message) {
        return res.status(400).json(userData);
    }
    if (isCurrentUser(req, userId) && userData.role !== "admin") {
        return res.status(400).json({message: "Nie możesz odebrać sobie roli administratora"});
    }

    try {
        const users = db.collection("users");
        const duplicate = await users.findOne({login: userData.login});
        if (duplicate && duplicate._id.toString() !== userId.toString()) {
            return res.status(409).json({message: "Użytkownik o tym loginie już istnieje"});
        }

        const updates = {
            firstname: userData.firstname,
            lastname: userData.lastname,
            login: userData.login,
            role: userData.role,
            updatedAt: new Date(),
        };
        if (userData.password) {
            updates.password = await bcrypt.hash(userData.password, 10);
        }

        const result = await users.updateOne({_id: userId}, {$set: updates});
        if (result.matchedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono użytkownika"});
        }

        const updatedUser = await users.findOne({_id: userId});
        return res.status(200).json({
            message: "Użytkownik zaktualizowany poprawnie",
            user: publicUser(updatedUser),
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd aktualizacji użytkownika"});
    }
});

router.delete("/:id", async (req, res) => {
    const userId = parseUserId(req.params.id);
    if (!userId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator użytkownika"});
    }
    if (isCurrentUser(req, userId)) {
        return res.status(400).json({message: "Nie możesz usunąć własnego konta"});
    }

    try {
        const result = await db.collection("users").deleteOne({_id: userId});
        if (result.deletedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono użytkownika"});
        }

        return res.status(200).json({message: "Użytkownik usunięty poprawnie"});
    } catch (err) {
        console.error(err);
        return res.status(500).json({message: "Błąd usuwania użytkownika"});
    }
});

module.exports = router;
