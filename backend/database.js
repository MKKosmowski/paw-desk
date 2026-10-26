const {MongoClient} = require("mongodb");
require("dotenv").config();

const client = new MongoClient(process.env.MONGODB_URI)

const db = client.db(process.env.MONGODB_DBNAME)

module.exports = {
    client,
    db
}
