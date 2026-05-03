const feedbackService = require("../services/feedbackService");

async function create(req, res, next) {
  try {
    const data = await feedbackService.createFeedback(req.body, req.user);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { create };

