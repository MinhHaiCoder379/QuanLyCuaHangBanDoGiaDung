const categoryModel = require("../models/categoryModel");

async function getAll() {
  return categoryModel.findAll();
}

module.exports = { getAll };

