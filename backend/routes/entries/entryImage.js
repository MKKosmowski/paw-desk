const express = require("express");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {ObjectId} = require("mongodb");
const {db} = require("../../db");
const logger = require("../../utils/logger");
const {validateImage, MAX_IMAGE_SIZE} = require("./imageValidation");
const logActivity = require("../../utils/activityLog");

const router = express.Router();
const UPLOAD_DIR = path.join(__dirname, "../../uploads");
fs.mkdirSync(UPLOAD_DIR, {recursive: true});

const isAdmin = (req) => req.session.user?.role === "admin";
// Parsuje body do Buffera tylko dla tych typów; dla innych req.body zostaje puste.
const readImage = express.raw({type: ["image/png", "image/jpeg"], limit: MAX_IMAGE_SIZE});

// Autor wpisu albo admin (tak jak przy edycji wpisu).
function ownEntryFilter(req) {
    const filter = {_id: new ObjectId(req.params.id)};
    if (!isAdmin(req)) {
        filter.userId = req.session.userId;
    }
    return filter;
}

async function removeImageFile(fileName) {
    try {
        await fs.promises.unlink(path.join(UPLOAD_DIR, fileName));
    } catch (err) {
        if (err.code !== "ENOENT") {
            logger.error("Błąd obsługi zapytania", err);
        }
    }
}

router.put("/entry/:id/image", readImage, async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    const image = validateImage(req.body);
    if (image.message) {
        return res.status(400).json(image);
    }

    let fileName;
    try {
        const filter = ownEntryFilter(req);
        const entry = await db.collection("entry").findOne(filter);
        if (!entry) {
            return res.status(404).json({message: "Nie znaleziono wpisu"});
        }

        // Nazwę pliku nadaje serwer – nigdy nie używamy nazwy od użytkownika.
        fileName = crypto.randomUUID() + image.extension;
        await fs.promises.writeFile(path.join(UPLOAD_DIR, fileName), req.body);

        await db.collection("entry").updateOne(filter, {
            $set: {
                image: {fileName, mimeType: image.mimeType, size: req.body.length, uploadedAt: new Date()},
                updatedAt: new Date(),
            },
        });

        if (entry.image) {
            await removeImageFile(entry.image.fileName);
        }

        await logActivity({
            user: req.session.user,
            targetType: "entry",
            action: "update",
            targetId: req.params.id,
            details: "Dodano obraz: " + entry.title,
        });

        return res.status(200).json({message: "Obraz zapisano poprawnie"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        if (fileName) {
            await removeImageFile(fileName);
        }
        return res.status(500).json({message: "Błąd zapisu obrazu"});
    }
});

// Obraz widzi każdy zalogowany (requireLogin działa dla całego routera wpisów).
router.get("/entry/:id/image", async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    try {
        const entry = await db.collection("entry").findOne({_id: new ObjectId(req.params.id)});
        if (!entry?.image) {
            return res.status(404).json({message: "Nie znaleziono obrazu"});
        }

        res.type(entry.image.mimeType);
        // root dodatkowo blokuje ścieżki z "..".
        return res.sendFile(entry.image.fileName, {root: UPLOAD_DIR}, (err) => {
            if (err && !res.headersSent) {
                res.status(404).json({message: "Nie znaleziono obrazu"});
            }
        });
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd odczytu obrazu"});
    }
});

router.delete("/entry/:id/image", async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({message: "Nieprawidłowy identyfikator wpisu"});
    }

    try {
        const filter = ownEntryFilter(req);
        const entry = await db.collection("entry").findOne(filter);
        if (!entry?.image) {
            return res.status(404).json({message: "Nie znaleziono obrazu"});
        }

        await db.collection("entry").updateOne(filter, {
            $unset: {image: ""},
            $set: {updatedAt: new Date()},
        });
        await removeImageFile(entry.image.fileName);

        await logActivity({
            user: req.session.user,
            targetType: "entry",
            action: "update",
            targetId: req.params.id,
            details: "Usunięto obraz: " + entry.title,
        });

        return res.status(200).json({message: "Obraz usunięto"});
    } catch (err) {
        logger.error("Błąd obsługi zapytania", err);
        return res.status(500).json({message: "Błąd usuwania obrazu"});
    }
});

// Bez tego za duży plik skończyłby się stroną błędu w HTML zamiast JSON-a.
router.use((err, req, res, next) => {
    if (err.type === "entity.too.large") {
        return res.status(413).json({message: "Obraz może mieć maksymalnie 2 MB"});
    }
    return next(err);
});

module.exports = router;
module.exports.removeImageFile = removeImageFile;
