const {ObjectId} = require("mongodb");
const {db} = require("../db");
const publicUser = require("../utils/publicUser");

function requireLogin(req, res, next) {
    if (!req.session?.userId || !ObjectId.isValid(req.session.userId)) {
        return res.status(401).json({message: "Zaloguj się, aby wykonać akcję."});
    }

    db.collection("users").findOne({_id: new ObjectId(req.session.userId)})
        .then((user) => {
            if (!user) {
                return req.session.destroy((error) => {
                    if (error) {
                        return next(error);
                    }

                    return res.status(401).json({message: "Konto nie istnieje."});
                });
            }

            req.session.user = publicUser(user);
            return next();
        })
        .catch(next);
}

module.exports = requireLogin;
