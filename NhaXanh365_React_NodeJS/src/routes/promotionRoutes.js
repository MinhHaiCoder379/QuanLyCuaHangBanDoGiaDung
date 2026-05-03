const express = require("express");
const { z } = require("zod");
const promotionController = require("../controllers/promotionController");
const { adminRequired } = require("../middlewares/adminRequired");
const { validateBody } = require("../middlewares/validate");

const router = express.Router();

router.get("/validate", promotionController.validate);
router.get("/", adminRequired, promotionController.getAll);
router.post(
  "/",
  adminRequired,
  validateBody(
    z.object({
      code: z.string().min(1).max(50),
      description: z.string().max(200).optional(),
      discountType: z.string().min(1).max(20),
      discountValue: z.number().positive(),
      minOrderAmount: z.number().optional().nullable(),
      startDate: z.string(),
      endDate: z.string(),
      isActive: z.boolean(),
      usageLimit: z.number().int().positive().optional().nullable(),
    })
  ),
  promotionController.create
);

module.exports = { promotionRoutes: router };

