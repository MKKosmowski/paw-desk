// Uruchamia się tylko przy pierwszym starcie, gdy wolumen z danymi jest pusty.
// Tworzy użytkownika aplikacji z dostępem tylko do jej bazy.
const appDb = process.env.MONGO_APP_DB;

db.getSiblingDB(appDb).createUser({
    user: process.env.MONGO_APP_USER,
    pwd: process.env.MONGO_APP_PASSWORD,
    roles: [{role: "readWrite", db: appDb}]
});
