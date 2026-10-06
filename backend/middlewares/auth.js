function authMiddleware(req, res, next) {
    if (req.headers.authorization === "haslo123") {
        next();
    } else {
        return res.status(403).json({ message: "Brak autoryzacji" });
    }
}

module.exports = authMiddleware;
