const assert = require("node:assert/strict");
const test = require("node:test");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./addEntry");
let insertedEntry;

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: (name) => name === "categories"
                ? {find: () => ({toArray: async () => [{normalizedName: "other"}]})}
                : {insertOne: async (entry) => {
                    insertedEntry = entry;
                }},
        },
    },
};

const router = require("./addEntry");
const handler = router.stack.find(
    (item) => item.route?.path === "/entry" && item.route.methods.post,
).route.stack[0].handle;

function createResponse() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        },
    };
}

test("creates every new entry as open", async () => {
    const response = createResponse();

    await handler(
        {
            body: {
                title: "Nowy wpis",
                description: "Opis wpisu",
                category: "other",
                status: "closed",
            },
            session: {userId: "user-id"},
        },
        response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(insertedEntry.status, "open");
});

delete require.cache[routePath];
delete require.cache[databasePath];
