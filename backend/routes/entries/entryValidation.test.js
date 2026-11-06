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
    }, ["other"]);

    assert.deepEqual(result, {
        title: "Nowy wpis",
        description: "Opis wpisu",
        category: "other",
    });
});

test("accepts a category from the database", () => {
    const result = validateEntryData({
        title: "Nowy wpis",
        description: "Opis wpisu",
        category: "Sprzęt",
    }, ["sprzęt"]);

    assert.deepEqual(result.category, "sprzęt");
});

test("rejects a category that is not in the database", () => {
    const result = validateEntryData({
        title: "Nowy wpis",
        description: "Opis wpisu",
        category: "old-category",
    }, ["other"]);

    assert.deepEqual(result, {message: "Nieprawidłowa kategoria wpisu"});
});

test("rejects invisible whitespace in entry fields", () => {
    const result = validateEntryData({
        title: "\u200B\uFEFF",
        description: "Opis wpisu",
        category: "other",
    }, ["other"]);

    assert.deepEqual(result, {message: "Tytuł wpisu musi być podany"});
});
