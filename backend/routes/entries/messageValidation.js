function validateMessageData(body) {
    const content = body?.content;
    const closeEntry = body?.closeEntry;

    if (isBlank(content)) {
        return {message: "Treść wiadomości musi być podana"};
    }

    if (content.trim().length > 2000) {
        return {message: "Wiadomość może mieć maksymalnie 2000 znaków"};
    }

    if (typeof closeEntry !== "boolean") {
        return {message: "Informacja o zamknięciu wpisu jest nieprawidłowa"};
    }

    return {
        content: content.trim(),
        closeEntry,
    };
}

function isBlank(value) {
    return typeof value !== "string" || !/[^\s\u200B\uFEFF]/u.test(value);
}

module.exports = validateMessageData;
