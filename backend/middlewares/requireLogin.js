function requireLogin(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({message: "Zaloguj się, aby wykonać akcję."});
    }

    next();
}

module.exports = requireLogin;
