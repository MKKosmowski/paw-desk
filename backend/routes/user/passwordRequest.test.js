const assert = require("node:assert/strict");
const test = require("node:test");
const {ObjectId} = require("mongodb");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./router");
const activityLogPath = require.resolve("../../utils/activityLog");
const loggedActivities = [];
const session = {user: {id: "admin-id", login: "ada"}};

require.cache[activityLogPath] = {
    id: activityLogPath,
    filename: activityLogPath,
    loaded: true,
    exports: async (activity) => {
        loggedActivities.push(activity);
    },
};
let users;
let listedFilter;

function sameId(left, right) {
    return left?.toString() === right?.toString();
}

function resetUsers() {
    users = [
        {_id: new ObjectId(), login: "jan", firstname: "Jan", lastname: "Kowalski", role: "user",
            password: "old-hash", pendingPassword: "new-hash"},
        {_id: new ObjectId(), login: "ada", firstname: "Ada", lastname: "Admin", role: "admin",
            password: "ada-hash"},
    ];
}

function createCollection() {
    return {
        find: (filter) => {
            listedFilter = filter;
            return {
                sort: () => ({skip: () => ({limit: () => ({toArray: async () => [...users]})})}),
            };
        },
        countDocuments: async () => users.length,
        findOne: async (filter) => users.find((user) => (
            (filter._id && sameId(user._id, filter._id) && (!filter.pendingPassword || user.pendingPassword)) ||
            (filter.login && user.login === filter.login)
        )) || null,
        updateOne: async (filter, update) => {
            const user = users.find((item) => sameId(item._id, filter._id));
            if (!user || (filter.pendingPassword && !user.pendingPassword)) {
                return {matchedCount: 0};
            }

            Object.assign(user, update.$set);
            for (const field of Object.keys(update.$unset ?? {})) {
                delete user[field];
            }
            return {matchedCount: 1};
        },
    };
}

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {db: {collection: () => createCollection()}},
};

const router = require("./router");

function getHandler(method, path) {
    const layer = router.stack.find(
        (item) => item.route?.path === path && item.route.methods[method],
    );
    return layer.route.stack[0].handle;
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

test("approving a request makes the pending password the current one", async () => {
    resetUsers();
    const response = createResponse();

    await getHandler("post", "/:id/password-request/approve")(
        {params: {id: users[0]._id.toString()}, session},
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(loggedActivities.at(-1).action, "password_approve");
    assert.equal(users[0].password, "new-hash");
    assert.equal("pendingPassword" in users[0], false);
});

test("approving without a pending request returns 404", async () => {
    resetUsers();
    const response = createResponse();

    await getHandler("post", "/:id/password-request/approve")({params: {id: users[1]._id.toString()}}, response);

    assert.equal(response.statusCode, 404);
    assert.equal(users[1].password, "ada-hash");
});

test("rejecting a request removes it and keeps the current password", async () => {
    resetUsers();
    const response = createResponse();

    await getHandler("post", "/:id/password-request/reject")(
        {params: {id: users[0]._id.toString()}, session},
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(loggedActivities.at(-1).action, "password_reject");
    assert.equal(users[0].password, "old-hash");
    assert.equal("pendingPassword" in users[0], false);
});

test("rejecting without a pending request returns 404", async () => {
    resetUsers();
    const response = createResponse();

    await getHandler("post", "/:id/password-request/reject")({params: {id: users[1]._id.toString()}}, response);

    assert.equal(response.statusCode, 404);
});

test("rejects an invalid user id", async () => {
    const response = createResponse();

    await getHandler("post", "/:id/password-request/approve")({params: {id: "bad-id"}}, response);

    assert.equal(response.statusCode, 400);
});

test("lists only users with a password request when asked", async () => {
    resetUsers();
    const response = createResponse();

    await getHandler("get", "/")({query: {passwordRequest: "true"}}, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(listedFilter.pendingPassword, {$exists: true});
    assert.equal(response.body.users[0].passwordRequest, true);
    assert.equal(JSON.stringify(response.body).includes("new-hash"), false);
});

test("rejects an invalid passwordRequest filter", async () => {
    const response = createResponse();

    await getHandler("get", "/")({query: {passwordRequest: "1"}}, response);

    assert.equal(response.statusCode, 400);
});

test("setting a password manually removes the pending request", async () => {
    resetUsers();
    const response = createResponse();
    const body = {firstname: "Jan", lastname: "Kowalski", login: "jan", role: "user", password: "manual1"};

    await getHandler("put", "/:id")({params: {id: users[0]._id.toString()}, body, session}, response);

    assert.equal(response.statusCode, 200);
    assert.equal("pendingPassword" in users[0], false);
    assert.ok(loggedActivities.at(-1).details.endsWith("nowe hasło"));
});

test("editing without a password keeps the pending request", async () => {
    resetUsers();
    const response = createResponse();
    const body = {firstname: "Jan", lastname: "Nowak", login: "jan", role: "user"};

    await getHandler("put", "/:id")({params: {id: users[0]._id.toString()}, body, session}, response);

    assert.equal(response.statusCode, 200);
    assert.equal(users[0].pendingPassword, "new-hash");
});

delete require.cache[activityLogPath];
delete require.cache[routePath];
delete require.cache[databasePath];
