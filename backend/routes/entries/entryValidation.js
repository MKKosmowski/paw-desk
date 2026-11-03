const categories = [
    "kotlin",
    "xaml",
    "angular",
    "express",
    "wpf",
    "csharp",
    "theory",
    "technical",
    "account",
    "billing",
    "other",
];

function validateEntryData(body) {
    const title = body?.title;
    const description = body?.description;
    const category = body?.category;

    if (isBlank(title)) {
        return {message: "Tytuł wpisu musi być podany"};
    }

    if (title.trim().length > 200) {
        return {message: "Tytuł wpisu może mieć maksymalnie 200 znaków"};
    }

    if (isBlank(description)) {
        return {message: "Opis wpisu musi być podany"};
    }

    if (isBlank(category)) {
        return {message: "Kategoria wpisu musi być podana"};
    }

    const normalizedCategory = category.trim().toLowerCase();
    if (!categories.includes(normalizedCategory)) {
        return {message: "Nieprawidłowa kategoria wpisu"};
    }

    return {
        title: title.trim(),
        description: description.trim(),
        category: normalizedCategory,
    };
}

function isBlank(value) {
    return typeof value !== "string" || !/[^\s\u200B\uFEFF]/u.test(value);
}

module.exports = validateEntryData;
