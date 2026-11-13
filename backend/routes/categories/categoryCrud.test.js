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
const categories = [
    {_id: new ObjectId(), name: "techniczna", normalizedName: "techniczna"},
];
let listedFilter;
let listedSort;
let listedSkip;
let listedLimit;
let entryUpdateFilter;
let entryUpdateData;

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
                                    return {toArray: async () => [...categories]};
                                },
                            };
                        },
                    };
                },
            };
        },
        countDocuments: async () => categories.length,
        findOne: async (filter) => categories.find((category) => (
            (filter.normalizedName && category.normalizedName === filter.normalizedName) ||
            (filter._id && sameId(category._id, filter._id))
        )) || null,
        insertOne: async (category) => {
            const inserted = {_id: new ObjectId(), ...category};
            categories.push(inserted);
            return {insertedId: inserted._id};
        },
        updateOne: async (filter, update) => {
            const category = categories.find((item) => sameId(item._id, filter._id));
            if (!category) {
                return {matchedCount: 0};
            }

            Object.assign(category, update.$set);
            return {matchedCount: 1};
        },
        deleteOne: async (filter) => {
            const index = categories.findIndex((category) => sameId(category._id, filter._id));
            if (index === -1) {
                return {deletedCount: 0};
            }

            categories.splice(index, 1);
            return {deletedCount: 1};
        },
        updateMany: async (filter, update) => {
            entryUpdateFilter = filter;
            entryUpdateData = update;
            return {modifiedCount: 1};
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

test("lists categories", async () => {
    const response = createResponse();

    await getHandler("get", "/")({}, response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body.categories[0].name, "techniczna");
    assert.equal(response.body.categories[0].normalizedName, undefined);
    assert.deepEqual(response.body.pagination, {
        page: 1,
        limit: 10,
        total: categories.length,
        totalPages: 1,
    });
});

test("supports category search, sorting and pagination", async () => {
    const response = createResponse();

    await getHandler("get", "/")(
        {query: {page: "2", limit: "5", sort: "createdAt", order: "desc", search: "tech"}},
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(listedFilter.normalizedName.$regex, "tech");
    assert.equal(listedFilter.normalizedName.$options, "i");
    assert.deepEqual(listedSort, {createdAt: -1});
    assert.equal(listedSkip, 5);
    assert.equal(listedLimit, 5);
    assert.equal(response.body.pagination.page, 2);
    assert.equal(response.body.pagination.limit, 5);
});

test("rejects invalid category list parameters", async () => {
    const response = createResponse();

    await getHandler("get", "/")({query: {sort: "unknown"}}, response);

    assert.equal(response.statusCode, 400);
});

test("creates a category", async () => {
    const response = createResponse();

    await getHandler("post", "/")(
        {body: {name: "  Nowa kategoria  "}, session},
        response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.category.name, "Nowa kategoria");
    assert.equal(loggedActivities.at(-1).targetType, "category");
    assert.equal(loggedActivities.at(-1).action, "create");
    assert.equal(loggedActivities.at(-1).details, "Nowa kategoria");
});

test("rejects duplicate category names", async () => {
    const response = createResponse();

    await getHandler("post", "/")(
        {body: {name: "techniczna"}},
        response,
    );

    assert.equal(response.statusCode, 409);
});

test("gets a category by id", async () => {
    const response = createResponse();
    const categoryId = categories[0]._id.toString();

    await getHandler("get", "/:id")({params: {id: categoryId}}, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.category.name, "techniczna");
});

test("updates a category", async () => {
    const response = createResponse();
    const categoryId = categories[0]._id.toString();

    await getHandler("put", "/:id")(
        {params: {id: categoryId}, body: {name: "zaktualizowana"}, session},
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.category.name, "zaktualizowana");
    assert.equal(loggedActivities.at(-1).action, "update");
    assert.ok(loggedActivities.at(-1).details.endsWith("→ zaktualizowana"));
});

test("deletes a category", async () => {
    const response = createResponse();
    const categoryId = categories[0]._id.toString();

    await getHandler("delete", "/:id")({params: {id: categoryId}, session}, response);

    assert.equal(response.statusCode, 200);
    assert.equal(loggedActivities.at(-1).action, "delete");
    assert.equal(loggedActivities.at(-1).details, "zaktualizowana");
    assert.deepEqual(entryUpdateFilter, {
        category: {$regex: "^zaktualizowana$", $options: "i"},
    });
    assert.deepEqual(entryUpdateData, {$set: {category: "Usunięta kategoria"}});
});

test("rejects invalid category id", async () => {
    const response = createResponse();

    await getHandler("get", "/:id")({params: {id: "not-an-id"}}, response);

    assert.equal(response.statusCode, 400);
});

test("rejects an empty category name", async () => {
    const response = createResponse();

    await getHandler("post", "/")({body: {name: "   "}}, response);

    assert.equal(response.statusCode, 400);
});

delete require.cache[activityLogPath];
delete require.cache[routePath];
delete require.cache[databasePath];
