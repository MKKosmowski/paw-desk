function authMiddleware(req, res, next) {
    if (!req.session?.userId) {
        return res.status(401).json({message: "Zaloguj się, aby wykonać akcję."});
    }

    if (req.session.user?.role !== "admin") {
        return res.status(403).json({message: "Brak uprawnień administratora"});
    }

    next();
}

module.exports = authMiddleware;
