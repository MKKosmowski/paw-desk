const assert = require("node:assert/strict");
const test = require("node:test");
const {ObjectId} = require("mongodb");

const databasePath = require.resolve("../../db");
const routePath = require.resolve("./router");
const categories = [
    {_id: new ObjectId(), name: "techniczna", normalizedName: "techniczna"},
];

function sameId(left, right) {
    return left?.toString() === right?.toString();
}

function createCollection() {
    return {
        find: () => ({
            sort: () => ({
                toArray: async () => [...categories],
            }),
        }),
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
});

test("creates a category", async () => {
    const response = createResponse();

    await getHandler("post", "/")(
        {body: {name: "  Nowa kategoria  "}},
        response,
    );

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.category.name, "Nowa kategoria");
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
        {params: {id: categoryId}, body: {name: "zaktualizowana"}},
        response,
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.category.name, "zaktualizowana");
});

test("deletes a category", async () => {
    const response = createResponse();
    const categoryId = categories[0]._id.toString();

    await getHandler("delete", "/:id")({params: {id: categoryId}}, response);

    assert.equal(response.statusCode, 200);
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

delete require.cache[routePath];
delete require.cache[databasePath];
