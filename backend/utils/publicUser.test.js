const assert = require("node:assert/strict");
const test = require("node:test");

const publicUser = require("./publicUser");

test("includes the admin role in the public user", () => {
    const user = publicUser({
        _id: "user-id",
        login: "admin",
        firstname: "Ada",
        lastname: "Admin",
        role: "admin",
    });

    assert.equal(user.role, "admin");
});

test("defaults missing or unsupported roles to user", () => {
    assert.equal(publicUser({_id: "one", role: "unknown"}).role, "user");
    assert.equal(publicUser({_id: "two"}).role, "user");
});
