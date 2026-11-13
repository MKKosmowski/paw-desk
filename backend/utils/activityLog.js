const {db} = require("../db");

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
    } catch (err) {
        console.error("Nie udało się zapisać logu aktywności", err);
    }
}

module.exports = logActivity;
