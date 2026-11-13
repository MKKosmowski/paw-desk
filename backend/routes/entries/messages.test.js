const assert = require("node:assert/strict");
const test = require("node:test");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./messages");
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
let insertedMessage;
let entryUpdate;
let messageUpdateFilter;
let messageDeleteFilter;
let requestedUserId;
let foundEntry = {
    _id: "507f1f77bcf86cd799439011",
    userId: "entry-owner",
    title: "Tytuł wpisu",
    status: "in_progress",
};

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: (name) => {
                if (name === "entry") {
                    return {
                        findOne: async () => foundEntry,
                        updateOne: async (filter, update) => {
                            entryUpdate = {filter, update};
                            return {matchedCount: 1};
                        },
                    };
                }

                if (name === "users") {
                    return {
                        findOne: async (filter) => {
                            requestedUserId = filter._id.toString();
                            return {
                                _id: filter._id,
                                firstname: "Jan",
                                lastname: "Kowalski",
                                login: "jan",
                            };
                        },
                    };
                }

                return {
                    insertOne: async (message) => {
                        insertedMessage = message;
                    },
                    updateOne: async (filter) => {
                        messageUpdateFilter = filter;
                        return {matchedCount: 1};
                    },
                    deleteOne: async (filter) => {
                        messageDeleteFilter = filter;
                        return {deletedCount: 1};
                    },
                    find: (filter) => ({
                        sort: () => ({
                            toArray: async () => [{
                                ...filter,
                                userId: "another-user",
                                content: "Odpowiedź",
                            }],
                        }),
                    }),
                };
            },
        },
    },
};

const router = require("./messages");

function getHandler(method) {
    const layer = router.stack.find(
        (item) => item.route?.path === "/entry/:id/messages" && item.route.methods[method],
    );
    return layer.route.stack[0].handle;
}

function getMessageHandler(method) {
    const layer = router.stack.find(
        (item) =>
            item.route?.path === "/entry/:id/messages/:messageId" &&
            item.route.methods[method],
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

test("adds a message and closes the entry when requested", async () => {
    const response = createResponse();

    await getHandler("post")(
        {
            params: {id: "507f1f77bcf86cd799439011"},
            body: {content: "Rozwiązanie problemu", closeEntry: true},
            session: {userId: "entry-owner", user: {id: "entry-owner", login: "jan"}},
        },
        response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(insertedMessage.entryId.toString(), "507f1f77bcf86cd799439011");
    assert.equal(insertedMessage.isEntryAuthor, true);
    assert.equal(entryUpdate.update.$set.status, "closed");
    assert.equal(loggedActivities.at(-1).targetType, "entry");
    assert.equal(loggedActivities.at(-1).action, "close");
    assert.equal(loggedActivities.at(-1).details, "Tytuł wpisu");
});

test("rejects closing an entry when the current user is not the owner", async () => {
    foundEntry = {
        _id: "507f1f77bcf86cd799439011",
        userId: "entry-owner",
        status: "in_progress",
    };
    insertedMessage = undefined;
    entryUpdate = undefined;
    const response = createResponse();

    await getHandler("post")(
        {
            params: {id: "507f1f77bcf86cd799439011"},
            body: {content: "Nie mogę zamknąć wpisu", closeEntry: true},
            session: {userId: "another-user"},
        },
        response,
    );

    assert.equal(response.statusCode, 403);
    assert.equal(insertedMessage, undefined);
    assert.equal(entryUpdate, undefined);
});

test("does not add a message to a closed entry", async () => {
    foundEntry = {
        _id: "507f1f77bcf86cd799439011",
        userId: "entry-owner",
        status: "closed",
    };
    insertedMessage = undefined;
    const response = createResponse();

    await getHandler("post")(
        {
            params: {id: "507f1f77bcf86cd799439011"},
            body: {content: "Kolejna wiadomość", closeEntry: false},
            session: {userId: "another-user"},
        },
        response,
    );

    assert.equal(response.statusCode, 400);
    assert.equal(insertedMessage, undefined);
});

test("gets messages for an entry without filtering by the current user", async () => {
    foundEntry = {
        _id: "507f1f77bcf86cd799439011",
        userId: "entry-owner",
        status: "in_progress",
    };
    const response = createResponse();

    await getHandler("get")(
        {
            params: {id: "507f1f77bcf86cd799439011"},
            session: {userId: "another-user"},
        },
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.messages[0].entryId.toString(), "507f1f77bcf86cd799439011");
    assert.equal(response.body.messages[0].authorName, "Jan Kowalski");
    assert.equal(requestedUserId, "another-user");
});

test("allows an admin to update any message", async () => {
    const response = createResponse();

    await getMessageHandler("put")(
        {
            params: {
                id: "507f1f77bcf86cd799439011",
                messageId: "507f1f77bcf86cd799439012",
            },
            body: {content: "Zmieniona wiadomość"},
            session: {userId: "admin-id", user: {role: "admin"}},
        },
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(messageUpdateFilter.userId, undefined);
});

test("allows an admin to delete any message", async () => {
    const response = createResponse();

    await getMessageHandler("delete")(
        {
            params: {
                id: "507f1f77bcf86cd799439011",
                messageId: "507f1f77bcf86cd799439012",
            },
            session: {userId: "admin-id", user: {role: "admin"}},
        },
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(messageDeleteFilter.userId, undefined);
});

test("rejects an invalid entry id", async () => {
    const response = createResponse();

    await getHandler("get")({params: {id: "not-an-id"}, session: {userId: "user-id"}}, response);

    assert.equal(response.statusCode, 400);
});

delete require.cache[activityLogPath];
delete require.cache[routePath];
delete require.cache[databasePath];
