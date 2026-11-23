const assert = require("node:assert/strict");
const test = require("node:test");
const bcrypt = require("bcrypt");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./login");
let databaseUser;

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: () => ({
                findOne: async () => databaseUser,
            }),
        },
    },
};

const router = require("./login");
const handler = router.stack.find(
    (item) => item.route?.path === "/login" && item.route.methods.post,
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
        send(body) {
            this.body = body;
            return this;
        },
    };
}

async function createUser(withPendingPassword) {
    return {
        _id: "user-id",
        login: "jan",
        password: await bcrypt.hash("stare123", 4),
        ...(withPendingPassword ? {pendingPassword: await bcrypt.hash("nowe123", 4)} : {}),
    };
}

test("tells the user that the new password waits for administrator approval", async () => {
    databaseUser = await createUser(true);
    const response = createResponse();

    await handler({body: {login: "jan", password: "nowe123"}}, response);

    assert.equal(response.statusCode, 401);
    assert.match(response.body.message, /czeka na akceptację administratora/);
});

test("keeps the usual message for a wrong password", async () => {
    databaseUser = await createUser(true);
    const response = createResponse();

    await handler({body: {login: "jan", password: "zlehaslo"}}, response);

    assert.equal(response.statusCode, 401);
    assert.equal(response.body.message, "Niepoprawny login lub hasło");
});

test("keeps the usual message when there is no pending request", async () => {
    databaseUser = await createUser(false);
    const response = createResponse();

    await handler({body: {login: "jan", password: "nowe123"}}, response);

    assert.equal(response.statusCode, 401);
    assert.equal(response.body.message, "Niepoprawny login lub hasło");
});

delete require.cache[routePath];
delete require.cache[databasePath];
