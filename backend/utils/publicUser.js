const publicUser = (user) => {
    return {
        id: (user._id ?? user.id).toString(),
        login: user.login,
        firstname: user.firstname,
        lastname: user.lastname,
        email: user.email,
    }
}

module.exports = publicUser;