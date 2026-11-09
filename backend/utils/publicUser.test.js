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

test("exposes only a flag for a pending password request", () => {
    const withRequest = publicUser({_id: "one", pendingPassword: "$2b$10$hash"});
    const withoutRequest = publicUser({_id: "two"});

    assert.equal(withRequest.passwordRequest, true);
    assert.equal(withoutRequest.passwordRequest, false);
    assert.equal(JSON.stringify(withRequest).includes("$2b$10$hash"), false);
});

test("defaults missing or unsupported roles to user", () => {
    assert.equal(publicUser({_id: "one", role: "unknown"}).role, "user");
    assert.equal(publicUser({_id: "two"}).role, "user");
});
