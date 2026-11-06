const {db} = require("../../db");

async function getCategoryNames() {
    const categories = await db.collection("categories").find({}).toArray();

    return categories
        .map((category) => category.normalizedName ?? category.name)
        .filter((category) => typeof category === "string")
        .map((category) => category.trim().toLowerCase());
}

module.exports = getCategoryNames;
