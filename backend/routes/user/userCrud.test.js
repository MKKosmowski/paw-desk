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
const users = [
    {
        _id: new ObjectId(),
        login: "jan",
        firstname: "Jan",
        lastname: "Kowalski",
        password: "$2b$10$not-returned",
        role: "user",
    },
];
let insertedUser;
let listedFilter;
let listedSort;
let listedSkip;
let listedLimit;

function sameId(left, right) {
    return left?.toString() === right?.toString();
}

function createCollection() {
    return {
        find: (filter) => {
            listedFilter = filter;
            return {
                sort: (sort) => {
                    listedSort = sort;
                    return {
                        skip: (skip) => {
                            listedSkip = skip;
                            return {
                                limit: (limit) => {
                                    listedLimit = limit;
                                    return {toArray: async () => [...users]};
                                },
                            };
                        },
                    };
                },
            };
        },
        countDocuments: async () => users.length,
        findOne: async (filter) => users.find((user) => (
            (filter.login && user.login === filter.login) ||
            (filter._id && sameId(user._id, filter._id))
        )) || null,
        insertOne: async (user) => {
            insertedUser = {_id: new ObjectId(), ...user};
            users.push(insertedUser);
            return {insertedId: insertedUser._id};
        },
        updateOne: async (filter, update) => {
            const user = users.find((item) => sameId(item._id, filter._id));
            if (!user) {
                return {matchedCount: 0};
            }

            Object.assign(user, update.$set);
            return {matchedCount: 1};
        },
        deleteOne: async (filter) => {
            const index = users.findIndex((user) => sameId(user._id, filter._id));
            if (index === -1) {
                return {deletedCount: 0};
            }

            users.splice(index, 1);
            return {deletedCount: 1};
        },
    };
}

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: () => createCollection(),
        },
    },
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

test("lists users without exposing passwords", async () => {
    const response = createResponse();

    await getHandler("get", "/")({}, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.users[0].login, "jan");
    assert.equal(response.body.users[0].password, undefined);
    assert.deepEqual(response.body.pagination, {
        page: 1,
        limit: 10,
        total: users.length,
        totalPages: 1,
    });
});

test("supports user role filtering, sorting and pagination", async () => {
    const response = createResponse();

    await getHandler("get", "/")(
        {query: {page: "2", limit: "5", sort: "firstname", order: "asc", role: "admin"}},
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.deepEqual(listedFilter, {role: "admin"});
    assert.deepEqual(listedSort, {firstname: 1});
    assert.equal(listedSkip, 5);
    assert.equal(listedLimit, 5);
    assert.equal(response.body.pagination.page, 2);
    assert.equal(response.body.pagination.limit, 5);
});

test("rejects invalid user list parameters", async () => {
    const response = createResponse();

    await getHandler("get", "/")({query: {limit: "0"}}, response);

    assert.equal(response.statusCode, 400);
});

test("creates an administrator with a hashed password", async () => {
    const response = createResponse();

    await getHandler("post", "/")(
        {
            body: {
                firstname: "Ada",
                lastname: "Admin",
                login: "ada",
                password: "secret123",
                role: "admin",
            },
            session,
        },
        response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(insertedUser.role, "admin");
    assert.equal(loggedActivities.at(-1).targetType, "user");
    assert.equal(loggedActivities.at(-1).action, "create");
    assert.equal(loggedActivities.at(-1).targetId, insertedUser._id);
    assert.notEqual(insertedUser.password, "secret123");
    assert.equal(response.body.user.password, undefined);
});

test("rejects duplicate logins", async () => {
    const response = createResponse();

    await getHandler("post", "/")(
        {
            body: {
                firstname: "Jan",
                lastname: "Nowy",
                login: "jan",
                password: "secret123",
                role: "user",
            },
        },
        response,
    );

    assert.equal(response.statusCode, 409);
});

test("updates and deletes a user", async () => {
    const response = createResponse();
    const userId = users[0]._id.toString();

    await getHandler("put", "/:id")(
        {
            params: {id: userId},
            body: {
                firstname: "Jan",
                lastname: "Zmieniony",
                login: "jan",
                role: "admin",
            },
            session,
        },
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.user.lastname, "Zmieniony");
    assert.equal(response.body.user.role, "admin");
    assert.equal(response.body.user.password, undefined);
    assert.equal(loggedActivities.at(-1).action, "update");

    await getHandler("delete", "/:id")({params: {id: userId}, session}, response);

    assert.equal(response.statusCode, 200);
    assert.equal(loggedActivities.at(-1).action, "delete");
    assert.equal(loggedActivities.at(-1).details, "Usunięto konto jan");
});

test("rejects invalid user data and ids", async () => {
    const invalidDataResponse = createResponse();
    await getHandler("post", "/")({body: {login: "only-login"}}, invalidDataResponse);
    assert.equal(invalidDataResponse.statusCode, 400);

    const invalidIdResponse = createResponse();
    await getHandler("get", "/:id")({params: {id: "not-an-id"}}, invalidIdResponse);
    assert.equal(invalidIdResponse.statusCode, 400);
});

test("does not allow deleting the current administrator", async () => {
    const response = createResponse();
    const currentUserId = users[0]._id.toString();

    await getHandler("delete", "/:id")(
        {
            params: {id: currentUserId},
            session: {userId: currentUserId},
        },
        response,
    );

    assert.equal(response.statusCode, 400);
});

delete require.cache[activityLogPath];
delete require.cache[routePath];
delete require.cache[databasePath];
