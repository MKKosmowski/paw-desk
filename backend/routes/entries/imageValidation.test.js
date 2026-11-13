const assert = require("node:assert/strict");
const test = require("node:test");
const {validateImage, MAX_IMAGE_SIZE} = require("./imageValidation");

const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

test("recognizes a PNG file by its first bytes", () => {
    const result = validateImage(Buffer.from([...PNG_HEADER, 1, 2, 3]));

    assert.deepEqual(result, {mimeType: "image/png", extension: ".png"});
});

test("recognizes a JPEG file by its first bytes", () => {
    const result = validateImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2]));

    assert.deepEqual(result, {mimeType: "image/jpeg", extension: ".jpg"});
});

test("rejects a text file", () => {
    assert.ok(validateImage(Buffer.from("hello")).message);
});

test("rejects an empty or missing body", () => {
    assert.ok(validateImage(Buffer.alloc(0)).message);
    assert.ok(validateImage(undefined).message);
    assert.ok(validateImage({}).message);
});

test("rejects a file larger than 2 MB", () => {
    const body = Buffer.alloc(MAX_IMAGE_SIZE + 1);
    Buffer.from(PNG_HEADER).copy(body);

    assert.equal(validateImage(body).message, "Obraz może mieć maksymalnie 2 MB");
});
