const express = require("express");
const entriesRouter = express.Router();
const requireLogin = require("../../middlewares/requireLogin");
const addEntry = require("./addEntry");
const getEntries = require("./getEntries");
const entryById = require("./entryById");
const messages = require("./messages");

entriesRouter.use(requireLogin);
entriesRouter.use('', addEntry);
entriesRouter.use('', getEntries);
entriesRouter.use('', entryById);
entriesRouter.use('', messages);

module.exports = entriesRouter;