const assert = require("node:assert/strict");
const test = require("node:test");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./registration");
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
let insertedUser;

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: () => ({
                findOne: async () => null,
                insertOne: async (user) => {
                    insertedUser = user;
                    return {insertedId: "new-user-id"};
                },
            }),
        },
    },
};

const router = require("./registration");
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
        send(body) {
            this.body = body;
            return this;
        },
    };
}

test("always registers new accounts with the user role", async () => {
    const response = createResponse();

    await handler(
        {
            body: {
                firstname: "Jan",
                lastname: "Kowalski",
                login: "jan",
                password: "secret",
                role: "admin",
            },
        },
        response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(insertedUser.role, "user");
    assert.equal(loggedActivities.at(-1).action, "register");
    assert.equal(loggedActivities.at(-1).targetId, "new-user-id");
    assert.deepEqual(loggedActivities.at(-1).user, {id: "new-user-id", login: "jan"});
});

delete require.cache[activityLogPath];
delete require.cache[routePath];
delete require.cache[databasePath];
