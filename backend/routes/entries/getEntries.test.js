const assert = require("node:assert/strict");
const test = require("node:test");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./getEntries");

let findFilter;
let countFilter;
let sortOptions;
let skipValue;
let limitValue;

const entries = [
    {title: "Drugi wpis", category: "technical", status: "open"},
    {title: "Pierwszy wpis", category: "account", status: "closed"},
];

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: () => ({
                countDocuments: async (filter) => {
                    countFilter = filter;
                    return 5;
                },
                find: (filter) => {
                    findFilter = filter;
                    return {
                        sort: (options) => {
                            sortOptions = options;
                            return {
                                skip: (value) => {
                                    skipValue = value;
                                    return {
                                        limit: (limit) => {
                                            limitValue = limit;
                                            return {
                                                toArray: async () => entries,
                                            };
                                        },
                                    };
                                },
                            };
                        },
                    };
                },
            }),
        },
    },
};

const router = require("./getEntries");
const handler = router.stack.find(
    (item) => item.route?.path === "/entries" && item.route.methods.get,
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

test("filters, sorts and paginates entries", async () => {
    const response = createResponse();

    await handler({
        query: {
            page: "2",
            limit: "2",
            sort: "title",
            order: "asc",
            category: "technical",
            status: "open",
            scope: "mine",
        },
        session: {userId: "user-id"},
    }, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(findFilter, {
        userId: "user-id",
        category: {$regex: "^technical$", $options: "i"},
        status: "open",
    });
    assert.deepEqual(countFilter, findFilter);
    assert.deepEqual(sortOptions, {title: 1});
    assert.equal(skipValue, 2);
    assert.equal(limitValue, 2);
    assert.deepEqual(response.body, {
        entries,
        pagination: {page: 2, limit: 2, total: 5, totalPages: 3},
    });
});

test("rejects invalid pagination and filter values", async () => {
    const response = createResponse();

    await handler({
        query: {page: "0", limit: "100", status: "unknown", sort: "password"},
        session: {userId: "user-id"},
    }, response);

    assert.equal(response.statusCode, 400);
    assert.deepEqual(response.body, {message: "Nieprawidłowe parametry listy wpisów"});
});

delete require.cache[routePath];
delete require.cache[databasePath];
