const assert = require("node:assert/strict");
const test = require("node:test");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./entryById");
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
let updateFilter;
let updateData;
let deleteFilter;
let messageDeleteFilter;

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: (name) => name === "categories"
                ? {find: () => ({toArray: async () => [{normalizedName: "account"}]})}
                : {
                    findOne: async () => ({title: "Tytuł wpisu"}),
                    updateOne: async (filter, update) => {
                        updateFilter = filter;
                        updateData = update;
                        return {matchedCount: 1};
                    },
                    deleteOne: async (filter) => {
                        deleteFilter = filter;
                        return {deletedCount: 1};
                    },
                    deleteMany: async (filter) => {
                        messageDeleteFilter = filter;
                        return {deletedCount: 1};
                    },
                },
        },
    },
};

const router = require("./entryById");

function getHandler(method) {
    const layer = router.stack.find(
        (item) => item.route?.path === "/entry/:id" && item.route.methods[method],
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

test("updates only the logged-in user's entry", async () => {
    const response = createResponse();
    const request = {
        params: {id: "507f1f77bcf86cd799439011"},
        body: {
            title: "New title",
            description: "New description",
            category: "account",
            status: "closed",
        },
        session: {userId: "user-id", user: {id: "user-id", login: "jan"}},
    };

    await getHandler("put")(request, response);

    assert.equal(response.statusCode, 200);
    assert.equal(updateFilter.userId, "user-id");
    assert.equal(updateFilter._id.toString(), request.params.id);
    assert.equal(updateData.$set.status, "closed");
    assert.equal(loggedActivities.at(-1).action, "update");
    assert.equal(loggedActivities.at(-1).details, "New title (status: closed)");
});

test("deletes only the logged-in user's entry", async () => {
    const response = createResponse();
    const request = {
        params: {id: "507f1f77bcf86cd799439011"},
        session: {userId: "user-id", user: {id: "user-id", login: "jan"}},
    };

    await getHandler("delete")(request, response);

    assert.equal(response.statusCode, 200);
    assert.equal(deleteFilter.userId, "user-id");
    assert.equal(deleteFilter._id.toString(), request.params.id);
    assert.equal(messageDeleteFilter.entryId.toString(), request.params.id);
    assert.equal(loggedActivities.at(-1).targetType, "entry");
    assert.equal(loggedActivities.at(-1).action, "delete");
    assert.equal(loggedActivities.at(-1).details, "Tytuł wpisu");
});

test("allows an admin to update any entry", async () => {
    const response = createResponse();

    await getHandler("put")({
        params: {id: "507f1f77bcf86cd799439011"},
        body: {
            title: "Admin title",
            description: "Admin description",
            category: "account",
            status: "open",
        },
        session: {userId: "admin-id", user: {id: "admin-id", login: "ada", role: "admin"}},
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(updateFilter.userId, undefined);
});

test("allows an admin to delete any entry", async () => {
    const response = createResponse();

    await getHandler("delete")({
        params: {id: "507f1f77bcf86cd799439011"},
        session: {userId: "admin-id", user: {id: "admin-id", login: "ada", role: "admin"}},
    }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(deleteFilter.userId, undefined);
});

test("rejects an invalid entry id", async () => {
    const response = createResponse();

    await getHandler("delete")(
        {params: {id: "not-an-object-id"}, session: {userId: "user-id", user: {id: "user-id", login: "jan"}}},
        response,
    );

    assert.equal(response.statusCode, 400);
});

delete require.cache[activityLogPath];
delete require.cache[routePath];
delete require.cache[databasePath];
