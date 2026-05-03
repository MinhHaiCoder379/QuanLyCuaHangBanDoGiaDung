const categoryService = require("../services/categoryService");

async function getAll(req, res, next) {
  try {
    const data = await categoryService.getAll();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll };

