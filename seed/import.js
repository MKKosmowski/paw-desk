// Skrypt mongosh: wczytuje seed/data.json do bazy aplikacji.
// Uruchamiany w kontenerze, gdzie seed/ jest zamontowany jako /seed.
// Czyści kolekcje z pliku przed wstawieniem danych.
const data = EJSON.parse(fs.readFileSync("/seed/data.json", "utf8"));
const appDb = db.getSiblingDB(process.env.MONGO_APP_DB);

for (const name in data) {
    appDb.getCollection(name).deleteMany({});
    appDb.getCollection(name).insertMany(data[name]);
    print(name + ": " + data[name].length);
}
