const assert = require("node:assert/strict");
const test = require("node:test");

const databasePath = require.resolve("../../database");
const routePath = require.resolve("./registration");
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
});

delete require.cache[routePath];
delete require.cache[databasePath];
