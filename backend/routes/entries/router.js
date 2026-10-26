const express = require("express");
const entriesRouter = express.Router();
const requireLogin = require("../../middlewares/requireLogin");
const addEntry = require("./addEntry");
const getEntries = require("./getEntries");

entriesRouter.use(requireLogin);
entriesRouter.use('', addEntry);
entriesRouter.use('', getEntries);

module.exports = entriesRouter;