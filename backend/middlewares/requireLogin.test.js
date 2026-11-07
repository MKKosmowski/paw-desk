const assert = require("node:assert/strict");
const test = require("node:test");
const {ObjectId} = require("mongodb");

const databasePath = require.resolve("../db");
const middlewarePath = require.resolve("./requireLogin");
const userId = new ObjectId();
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

const requireLogin = require("./requireLogin");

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

test("refreshes the session user from the database", async () => {
    databaseUser = {
        _id: userId,
        login: "jan",
        firstname: "Jan",
        lastname: "Kowalski",
        role: "admin",
    };
    const request = {session: {userId, user: {role: "user"}}};
    const response = createResponse();
    let nextCalled = false;

    await requireLogin(request, response, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(request.session.user.role, "admin");
});

test("destroys the session when the user no longer exists", async () => {
    databaseUser = null;
    let destroyed = false;
    const request = {
        session: {
            userId,
            destroy: (callback) => {
                destroyed = true;
                callback();
            },
        },
    };
    const response = createResponse();

    await requireLogin(request, response, () => {});

    assert.equal(destroyed, true);
    assert.equal(response.statusCode, 401);
});

delete require.cache[middlewarePath];
delete require.cache[databasePath];
