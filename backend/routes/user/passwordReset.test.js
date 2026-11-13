const assert = require("node:assert/strict");
const test = require("node:test");
const bcrypt = require("bcrypt");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./passwordReset");
const activityLogPath = require.resolve("../../utils/activityLog");
const loggedActivities = [];

require.cache[activityLogPath] = {
    id: activityLogPath,
    filename: activityLogPath,
    loaded: true,
    exports: async (activity) => {
        loggedActivities.push(activity);
    },
};
const user = {_id: "user-id", login: "jan", password: "old-hash"};
let update;

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: () => ({
                findOne: async (filter) => (filter.login === "jan" ? user : null),
                updateOne: async (filter, changes) => {
                    update = {filter, changes};
                },
            }),
        },
    },
};

const router = require("./passwordReset");
const handler = router.stack.find(
    (item) => item.route?.path === "/" && item.route.methods.post,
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

test("rejects a request without login", async () => {
    const response = createResponse();

    await handler({body: {password: "secret1"}}, response);

    assert.equal(response.statusCode, 400);
});

test("rejects a too short or too long password", async () => {
    const short = createResponse();
    const long = createResponse();

    await handler({body: {login: "jan", password: "abcde"}}, short);
    await handler({body: {login: "jan", password: "a".repeat(101)}}, long);

    assert.equal(short.statusCode, 400);
    assert.equal(long.statusCode, 400);
});

test("returns 404 for an unknown login", async () => {
    const response = createResponse();

    await handler({body: {login: "nobody", password: "secret1"}}, response);

    assert.equal(response.statusCode, 404);
});

test("stores only a hash as pending password and keeps the current one", async () => {
    update = null;
    const response = createResponse();

    await handler({body: {login: " jan ", password: "secret1"}}, response);

    assert.equal(response.statusCode, 200);
    assert.notEqual(update.changes.$set.pendingPassword, "secret1");
    assert.equal(await bcrypt.compare("secret1", update.changes.$set.pendingPassword), true);
    assert.equal("password" in update.changes.$set, false);
    assert.equal(loggedActivities.at(-1).action, "password_request");
    assert.deepEqual(loggedActivities.at(-1).user, {id: "user-id", login: "jan"});
});

delete require.cache[activityLogPath];
delete require.cache[routePath];
delete require.cache[databasePath];
