const assert = require("node:assert/strict");
const test = require("node:test");

const logger = require("./logger");

test("info prints one JSON line with level, message and fields", () => {
    const originalConsoleLog = console.log;
    const lines = [];
    console.log = (line) => lines.push(line);

    try {
        logger.info("request", {method: "GET", status: 200});
    } finally {
        console.log = originalConsoleLog;
    }

    assert.equal(lines.length, 1);
    const entry = JSON.parse(lines[0]);
    assert.equal(entry.level, "info");
    assert.equal(entry.message, "request");
    assert.equal(entry.method, "GET");
    assert.equal(entry.status, 200);
    assert.equal(new Date(entry.time).toISOString(), entry.time);
});

test("error prints level, message, error text and stack", () => {
    const originalConsoleError = console.error;
    const lines = [];
    console.error = (line) => lines.push(line);

    try {
        logger.error("Coś poszło nie tak", new Error("boom"));
    } finally {
        console.error = originalConsoleError;
    }

    assert.equal(lines.length, 1);
    const entry = JSON.parse(lines[0]);
    assert.equal(entry.level, "error");
    assert.equal(entry.message, "Coś poszło nie tak");
    assert.equal(entry.error, "boom");
    assert.ok(entry.stack);
});
