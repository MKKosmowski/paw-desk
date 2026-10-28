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

    if (typeof title !== "string" || !title.trim()) {
        return {message: "Tytuł wpisu musi być podany"};
    }

    if (title.trim().length > 200) {
        return {message: "Tytuł wpisu może mieć maksymalnie 200 znaków"};
    }

    if (typeof description !== "string" || !description.trim()) {
        return {message: "Opis wpisu musi być podany"};
    }

    if (typeof category !== "string" || !category.trim()) {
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

module.exports = validateEntryData;
