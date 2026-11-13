const assert = require("node:assert/strict");
const test = require("node:test");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./entryImage");
const activityLogPath = require.resolve("../../utils/activityLog");

require.cache[activityLogPath] = {
    id: activityLogPath,
    filename: activityLogPath,
    loaded: true,
    exports: async () => {},
};

let foundEntry;
let findFilter;
let updateCalled;

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: () => ({
                findOne: async (filter) => {
                    findFilter = filter;
                    return foundEntry;
                },
                updateOne: async () => {
                    updateCalled = true;
                    return {matchedCount: 1};
                },
            }),
        },
    },
};

const router = require("./entryImage");

// Ostatni element stosu trasy to handler (PUT ma przed nim jeszcze readImage).
function getHandler(method) {
    const layer = router.stack.find(
        (item) => item.route?.path === "/entry/:id/image" && item.route.methods[method],
    );
    return layer.route.stack.at(-1).handle;
}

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

const PNG_BODY = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const userSession = {userId: "user-id", user: {id: "user-id", login: "jan"}};

test("rejects a file that is not a PNG or JPEG", async () => {
    updateCalled = false;
    const response = createResponse();

    await getHandler("put")({
        params: {id: "507f1f77bcf86cd799439011"},
        body: Buffer.from("hello"),
        session: userSession,
    }, response);

    assert.equal(response.statusCode, 400);
    assert.equal(updateCalled, false);
});

test("returns 404 when the entry belongs to someone else", async () => {
    foundEntry = null;
    updateCalled = false;
    const response = createResponse();

    await getHandler("put")({
        params: {id: "507f1f77bcf86cd799439011"},
        body: PNG_BODY,
        session: userSession,
    }, response);

    assert.equal(response.statusCode, 404);
    assert.equal(findFilter.userId, "user-id");
    assert.equal(updateCalled, false);
});

test("returns 404 when the entry has no image", async () => {
    foundEntry = {title: "Wpis bez obrazu"};
    const response = createResponse();

    await getHandler("get")({
        params: {id: "507f1f77bcf86cd799439011"},
        session: userSession,
    }, response);

    assert.equal(response.statusCode, 404);
});

test("rejects an invalid entry id", async () => {
    const response = createResponse();

    await getHandler("delete")({params: {id: "not-an-object-id"}, session: userSession}, response);

    assert.equal(response.statusCode, 400);
});

delete require.cache[activityLogPath];
delete require.cache[routePath];
delete require.cache[databasePath];
