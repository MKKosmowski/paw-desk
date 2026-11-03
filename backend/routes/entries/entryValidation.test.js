const assert = require("node:assert/strict");
const test = require("node:test");

const validateEntryData = require("./entryValidation");

test("requires a category", () => {
    const result = validateEntryData({
        title: "Nowy wpis",
        description: "Opis wpisu",
    });

    assert.deepEqual(result, {message: "Kategoria wpisu musi być podana"});
});

test("accepts the other category", () => {
    const result = validateEntryData({
        title: "Nowy wpis",
        description: "Opis wpisu",
        category: "other",
    });

    assert.deepEqual(result, {
        title: "Nowy wpis",
        description: "Opis wpisu",
        category: "other",
    });
});

test("rejects invisible whitespace in entry fields", () => {
    const result = validateEntryData({
        title: "\u200B\uFEFF",
        description: "Opis wpisu",
        category: "other",
    });

    assert.deepEqual(result, {message: "Tytuł wpisu musi być podany"});
});
