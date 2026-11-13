const assert = require("node:assert/strict");
const test = require("node:test");
const {ObjectId} = require("mongodb");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./router");
const logs = [
    {
        _id: new ObjectId(),
        userId: "1",
        userLogin: "ada",
        targetType: "entry",
        action: "delete",
        targetId: "2",
        details: "Tytuł",
        createdAt: new Date(),
    },
];
let listedFilter;
let listedSort;
let listedSkip;
let listedLimit;

require.cache[databasePath] = {
    id: databasePath,
    filename: databasePath,
    loaded: true,
    exports: {
        db: {
            collection: () => ({
                countDocuments: async () => logs.length,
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
                                            return {toArray: async () => [...logs]};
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

const router = require("./router");
const handler = router.stack.find(
    (item) => item.route?.path === "/" && item.route.methods.get,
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

test("lists the newest logs first with default pagination", async () => {
    const response = createResponse();

    await handler({}, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(listedFilter, {});
    assert.deepEqual(listedSort, {createdAt: -1});
    assert.equal(listedSkip, 0);
    assert.equal(listedLimit, 20);
    assert.equal(response.body.logs[0]._id, logs[0]._id.toString());
    assert.deepEqual(response.body.pagination, {page: 1, limit: 20, total: 1, totalPages: 1});
});

test("supports page, limit and target type filter", async () => {
    const response = createResponse();

    await handler({query: {page: "3", limit: "5", targetType: "user"}}, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(listedFilter, {targetType: "user"});
    assert.equal(listedSkip, 10);
    assert.equal(listedLimit, 5);
});

test("supports date range filter", async () => {
    const response = createResponse();

    await handler({query: {dateFrom: "2026-11-01T00:00:00.000Z", dateTo: "2026-11-30T23:59:59.999Z"}}, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(listedFilter, {
        createdAt: {
            $gte: new Date("2026-11-01T00:00:00.000Z"),
            $lte: new Date("2026-11-30T23:59:59.999Z"),
        },
    });
});

test("rejects invalid list parameters", async () => {
    const invalidQueries = [
        {targetType: "message"},
        {limit: "999"},
        {page: "0"},
        {dateFrom: "nie-data"},
        {dateTo: "nie-data"},
        {dateFrom: "2026-12-01T00:00:00.000Z", dateTo: "2026-11-01T00:00:00.000Z"},
    ];
    for (const query of invalidQueries) {
        const response = createResponse();

        await handler({query}, response);

        assert.equal(response.statusCode, 400);
    }
});

delete require.cache[routePath];
delete require.cache[databasePath];
