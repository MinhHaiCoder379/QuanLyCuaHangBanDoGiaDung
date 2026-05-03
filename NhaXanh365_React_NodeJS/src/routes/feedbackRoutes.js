const express = require("express");
const { z } = require("zod");
const feedbackController = require("../controllers/feedbackController");
const { optionalAuth } = require("../middlewares/optionalAuth");
const { validateBody } = require("../middlewares/validate");

const router = express.Router();

router.post(
  "/",
  optionalAuth,
  validateBody(
    z.object({
      name: z.string().min(1).max(100),
      email: z.string().email().max(150),
      phone: z.string().max(20).optional(),
      message: z.string().min(1).max(5000),
    })
  ),
  feedbackController.create
);

module.exports = { feedbackRoutes: router };

