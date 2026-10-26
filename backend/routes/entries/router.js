const express = require("express");
const entriesRouter = express.Router();
const addEntry = require('./addEntry')
const getEntries = require('./getEntries');

entriesRouter.use('', addEntry);
entriesRouter.use('', getEntries);

module.exports = entriesRouter;