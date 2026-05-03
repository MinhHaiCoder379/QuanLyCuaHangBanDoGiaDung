const promotionService = require("../services/promotionService");

async function validate(req, res, next) {
  try {
    const data = await promotionService.validatePromotion({ code: req.query.code, amount: Number(req.query.amount || 0) });
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function getAll(req, res, next) {
  try {
    res.json(await promotionService.getAll());
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    res.json(await promotionService.createPromotion(req.body));
  } catch (err) {
    next(err);
  }
}

module.exports = { validate, getAll, create };

