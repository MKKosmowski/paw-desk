const categories = ["technical", "account", "billing", "other"];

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

    if (typeof category !== "string" || !categories.includes(category.trim())) {
        return {message: "Nieprawidłowa kategoria wpisu"};
    }

    return {
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
    };
}

module.exports = validateEntryData;
