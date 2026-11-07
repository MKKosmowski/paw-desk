const requireLogin = require("./requireLogin");

function authMiddleware(req, res, next) {
    return requireLogin(req, res, () => {
        if (req.session.user.role !== "admin") {
            return res.status(403).json({message: "Brak uprawnień administratora"});
        }

        return next();
    });
}

module.exports = authMiddleware;
