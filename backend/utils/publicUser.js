const publicUser = (user) => {
    return {
        id: (user._id ?? user.id).toString(),
        login: user.login,
        firstname: user.firstname,
        lastname: user.lastname,
        email: user.email,
        role: user.role === "admin" ? "admin" : "user",
        passwordRequest: Boolean(user.pendingPassword),
    }
}

module.exports = publicUser;