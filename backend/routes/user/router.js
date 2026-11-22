const express = require("express");
const {ObjectId} = require("mongodb");
const bcrypt = require("bcrypt");
const {db} = require("../../db");
const logger = require("../../utils/logger");
const publicUser = require("../../utils/publicUser");
const logActivity = require("../../utils/activityLog");

const router = express.Router();
const MAX_FIELD_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 6;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const SORT_FIELDS = new Set(["login", "firstname", "lastname", "role", "createdAt"]);
const USER_ROLES = new Set(["user", "admin"]);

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

function parsePositiveInteger(value, fallback, maximum) {
    if (value === undefined) {
        return fallback;
    }

    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
        return null;
    }

    const number = Number(value);
    return number <= maximum ? number : null;
}

function parseListOptions(query) {
    query = query || {};
    const page = parsePositiveInteger(query.page, DEFAULT_PAGE, Number.MAX_SAFE_INTEGER);
    const limit = parsePositiveInteger(query.limit, DEFAULT_LIMIT, MAX_LIMIT);
    const sort = query.sort ?? "login";
    const order = query.order ?? "asc";
    const role = query.role;
    const search = query.search;
    const passwordRequest = query.passwordRequest;

    if (
        page === null ||
        limit === null ||
        typeof sort !== "string" ||
        !SORT_FIELDS.has(sort) ||
        typeof order !== "string" ||
        !["asc", "desc"].includes(order) ||
        (role !== undefined && (typeof role !== "string" || !USER_ROLES.has(role))) ||
        (passwordRequest !== undefined && passwordRequest !== "true") ||
        (search !== undefined && (
            typeof search !== "string" || search.trim().length === 0 || search.length > MAX_FIELD_LENGTH
        ))
    ) {
        return null;
    }

    return {
        page,
        limit,
        sort,
        direction: order === "asc" ? 1 : -1,
        role,
        search: search?.trim(),
        passwordRequest: passwordRequest === "true",
    };
}

router.get("/", async (req, res) => {
    const options = parseListOptions(req.query);
    if (!options) {
        return res.status(400).json({message: "Nieprawidłowe parametry listy użytkowników"});
    }

    const filter = {};
    if (options.role) {
        filter.role = options.role;
    }
    if (options.passwordRequest) {
        filter.pendingPassword = {$exists: true};
    }
    if (options.search) {
        const search = {$regex: options.search, $options: "i"};
        filter.$or = [
            {login: search},
            {firstname: search},
            {lastname: search},
        ];
    }

    try {
        const usersCollection = db.collection("users");
        const total = await usersCollection.countDocuments(filter);
        const users = await usersCollection
            .find(filter)
            .sort({[options.sort]: options.direction})
            .skip((options.page - 1) * options.limit)
            .limit(options.limit)
            .toArray();

        return res.status(200).json({
            users: users.map(publicUser),
            pagination: {
                page: options.page,
                limit: options.limit,
                total,
                totalPages: Math.ceil(total / options.limit),
            },
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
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
        await logActivity({
            user: req.session.user,
            targetType: "user",
            action: "create",
            targetId: result.insertedId,
            details: `Dodano konto ${user.login} (${user.role})`,
        });

        return res.status(201).json({
            message: "Użytkownik dodany poprawnie",
            user: publicUser({_id: result.insertedId, ...user}),
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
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
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd pobierania użytkownika"});
    }
});

router.put("/:id", async (req, res) => {
    const userId = parseUserId(req.params.id);
    if (!userId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator użytkownika"});
    }

    if (isCurrentUser(req, userId)) {
        return res.status(400).json({message: "Nie możesz edytować własnego konta"});
    }

    const userData = validateUser(req.body, false);
    if (userData.message) {
        return res.status(400).json(userData);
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

        const update = {$set: updates};
        if (userData.password) {
            // Ręcznie ustawione hasło unieważnia oczekującą prośbę o zmianę hasła.
            update.$unset = {pendingPassword: ""};
        }

        const result = await users.updateOne({_id: userId}, update);
        if (result.matchedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono użytkownika"});
        }

        await logActivity({
            user: req.session.user,
            targetType: "user",
            action: "update",
            targetId: userId,
            details: `Zmieniono konto ${userData.login}${userData.password ? ", nowe hasło" : ""}`,
        });

        const updatedUser = await users.findOne({_id: userId});
        return res.status(200).json({
            message: "Użytkownik zaktualizowany poprawnie",
            user: publicUser(updatedUser),
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd aktualizacji użytkownika"});
    }
});

router.post("/:id/password-request/approve", async (req, res) => {
    const userId = parseUserId(req.params.id);
    if (!userId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator użytkownika"});
    }

    try {
        const users = db.collection("users");
        const user = await users.findOne({_id: userId});
        if (!user || !user.pendingPassword) {
            return res.status(404).json({message: "Nie znaleziono prośby o zmianę hasła"});
        }

        await users.updateOne(
            {_id: userId},
            {
                $set: {password: user.pendingPassword, updatedAt: new Date()},
                $unset: {pendingPassword: ""},
            },
        );

        await logActivity({
            user: req.session.user,
            targetType: "user",
            action: "password_approve",
            targetId: userId,
            details: `Zaakceptowano zmianę hasła ${user.login}`,
        });

        return res.status(200).json({message: "Hasło zaakceptowane"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd akceptowania prośby o zmianę hasła"});
    }
});

router.post("/:id/password-request/reject", async (req, res) => {
    const userId = parseUserId(req.params.id);
    if (!userId) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator użytkownika"});
    }

    try {
        const users = db.collection("users");
        const user = await users.findOne({_id: userId, pendingPassword: {$exists: true}});
        if (!user) {
            return res.status(404).json({message: "Nie znaleziono prośby o zmianę hasła"});
        }

        await users.updateOne(
            {_id: userId},
            {$set: {updatedAt: new Date()}, $unset: {pendingPassword: ""}},
        );
        await logActivity({
            user: req.session.user,
            targetType: "user",
            action: "password_reject",
            targetId: userId,
            details: `Odrzucono zmianę hasła ${user.login}`,
        });

        return res.status(200).json({message: "Prośba o zmianę hasła odrzucona"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd odrzucania prośby o zmianę hasła"});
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
        const users = db.collection("users");
        const user = await users.findOne({_id: userId});
        if (!user) {
            return res.status(404).json({message: "Nie znaleziono użytkownika"});
        }

        const result = await users.deleteOne({_id: userId});
        if (result.deletedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono użytkownika"});
        }

        await logActivity({
            user: req.session.user,
            targetType: "user",
            action: "delete",
            targetId: userId,
            details: `Usunięto konto ${user.login}`,
        });

        return res.status(200).json({message: "Użytkownik usunięty poprawnie"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd usuwania użytkownika"});
    }
});

module.exports = router;
