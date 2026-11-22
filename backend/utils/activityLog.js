const {db} = require("../db");
const logger = require("./logger");

// Zapisuje jeden wpis w kolekcji logs. Błąd zapisu nie psuje głównej operacji.
async function logActivity({user, targetType, action, targetId, details}) {
    try {
        await db.collection("logs").insertOne({
            userId: String(user.id),
            userLogin: user.login,
            targetType,
            action,
            targetId: String(targetId),
            details: details ?? "",
            createdAt: new Date(),
        });
        logger.info("activity", {
            userId: String(user.id),
            userLogin: user.login,
            targetType,
            action,
            targetId: String(targetId),
            details: details ?? "",
        });
    } catch (err) {
        logger.error("Nie udało się zapisać logu aktywności", err);
    }
}

module.exports = logActivity;
