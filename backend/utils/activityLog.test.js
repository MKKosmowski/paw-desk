const assert = require("node:assert/strict");
const test = require("node:test");

const databasePath = require.resolve("../db");
const helperPath = require.resolve("./activityLog");
let collectionName;
let insertedLog;
let insertError = null;

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: (name) => {
                collectionName = name;
                return {
                    insertOne: async (log) => {
                        if (insertError) {
                            throw insertError;
                        }
                        insertedLog = log;
                    },
                };
            },
        },
    },
};

const logActivity = require("./activityLog");

test("saves a log with string ids and a creation date", async () => {
    await logActivity({
        user: {id: 123, login: "ada"},
        targetType: "entry",
        action: "delete",
        targetId: 456,
        details: "Tytuł wpisu",
    });

    assert.equal(collectionName, "logs");
    assert.equal(insertedLog.userId, "123");
    assert.equal(insertedLog.userLogin, "ada");
    assert.equal(insertedLog.targetType, "entry");
    assert.equal(insertedLog.action, "delete");
    assert.equal(insertedLog.targetId, "456");
    assert.equal(insertedLog.details, "Tytuł wpisu");
    assert.ok(insertedLog.createdAt instanceof Date);
});

test("uses an empty string when details are missing", async () => {
    await logActivity({user: {id: "1", login: "ada"}, targetType: "user", action: "create", targetId: "2"});

    assert.equal(insertedLog.details, "");
});

test("does not throw when saving the log fails", async () => {
    insertError = new Error("db down");
    const originalConsoleError = console.error;
    console.error = () => {};

    try {
        await assert.doesNotReject(
            logActivity({user: {id: "1", login: "ada"}, targetType: "user", action: "create", targetId: "2"}),
        );
    } finally {
        console.error = originalConsoleError;
        insertError = null;
    }
});

delete require.cache[helperPath];
delete require.cache[databasePath];
