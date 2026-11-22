const express = require("express");
const {ObjectId} = require("mongodb");
const {db} = require("../../db");
const logger = require("../../utils/logger");
const validateMessageData = require("./messageValidation");
const logActivity = require("../../utils/activityLog");

const router = express.Router();
const isAdmin = (req) => req.session.user?.role === "admin";

function messageFilter(req, entryId, messageId) {
    const filter = {_id: messageId, entryId};
    if (!isAdmin(req)) {
        filter.userId = req.session.userId;
    }
    return filter;
}

router.get("/entry/:id/messages", async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    const entryId = new ObjectId(req.params.id);

    try {
        const entry = await db.collection("entry").findOne({_id: entryId});
        if (!entry) {
            return res.status(404).json({message: "Nie znaleziono wpisu"});
        }

        const messages = await db
            .collection("messages")
            .find({entryId})
            .sort({createdAt: 1})
            .toArray();

        const messagesWithAuthors = await Promise.all(
            messages.map(async (message) => {
                const userId = ObjectId.isValid(message.userId)
                    ? new ObjectId(message.userId)
                    : message.userId;
                const author = await db.collection("users").findOne({_id: userId});
                const authorName = author
                    ? [author.firstname, author.lastname].filter(Boolean).join(" ") ||
                      author.login ||
                      "Nieznany użytkownik"
                    : "Nieznany użytkownik";

                return {...message, authorName};
            }),
        );

        return res.status(200).json({messages: messagesWithAuthors});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd pobierania wiadomości"});
    }
});

router.post("/entry/:id/messages", async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    const messageData = validateMessageData(req.body);
    if (messageData.message) {
        return res.status(400).json(messageData);
    }

    const entryId = new ObjectId(req.params.id);

    try {
        const entry = await db.collection("entry").findOne({_id: entryId});
        if (!entry) {
            return res.status(404).json({message: "Nie znaleziono wpisu"});
        }

        if (entry.status === "closed") {
            return res.status(400).json({message: "Wpis jest już zamknięty"});
        }

        if (
            messageData.closeEntry &&
            !isAdmin(req) &&
            String(entry.userId) !== String(req.session.userId)
        ) {
            return res.status(403).json({message: "Tylko właściciel może zamknąć zgłoszenie"});
        }

        await db.collection("messages").insertOne({
            entryId,
            userId: req.session.userId,
            content: messageData.content,
            isEntryAuthor: String(entry.userId) === String(req.session.userId),
            createdAt: new Date(),
        });

        if (messageData.closeEntry) {
            await db.collection("entry").updateOne(
                {_id: entryId, status: {$ne: "closed"}},
                {
                    $set: {
                        status: "closed",
                        closedAt: new Date(),
                        closedBy: req.session.userId,
                        updatedAt: new Date(),
                    },
                },
            );
            await logActivity({
                user: req.session.user,
                targetType: "entry",
                action: "close",
                targetId: entryId,
                details: entry.title,
            });
        }

        return res.status(201).json({message: "Wiadomość dodano poprawnie"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd dodawania wiadomości"});
    }
});

router.put("/entry/:id/messages/:messageId", async (req, res) => {
    if (!ObjectId.isValid(req.params.id) || !ObjectId.isValid(req.params.messageId)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wiadomości"});
    }

    const messageData = validateMessageData({...req.body, closeEntry: false});

    if (messageData.message) {
        return res.status(400).json(messageData);
    }

    try {
        const result = await db.collection("messages").updateOne(
            messageFilter(
                req,
                new ObjectId(req.params.id),
                new ObjectId(req.params.messageId),
            ),
            {$set: {content: messageData.content, updatedAt: new Date()}},
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono wiadomości"});
        }

        return res.status(200).json({message: "Wiadomość zaktualizowano poprawnie"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd aktualizacji wiadomości"});
    }
});

router.delete("/entry/:id/messages/:messageId", async (req, res) => {
    if (!ObjectId.isValid(req.params.id) || !ObjectId.isValid(req.params.messageId)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wiadomości"});
    }

    try {
        const result = await db.collection("messages").deleteOne(
            messageFilter(
                req,
                new ObjectId(req.params.id),
                new ObjectId(req.params.messageId),
            ),
        );

        if (result.deletedCount === 0) {
            return res.status(404).json({message: "Nie znaleziono wiadomości"});
        }

        return res.status(200).json({message: "Wiadomość usunięto poprawnie"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd usuwania wiadomości"});
    }
});

module.exports = router;
