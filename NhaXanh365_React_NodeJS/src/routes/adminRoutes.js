const express = require("express");
const { z } = require("zod");
const adminController = require("../controllers/adminController");
const { adminRequired } = require("../middlewares/adminRequired");
const { validateBody } = require("../middlewares/validate");

const router = express.Router();
router.use(adminRequired);

router.get("/orders", adminController.getAllOrders);
router.patch("/orders/:orderId/status", validateBody(z.object({ newStatus: z.string().min(1) })), adminController.updateOrderStatus);
router.patch(
  "/orders/:orderId/confirm-payment",
  validateBody(z.object({ isApproved: z.boolean(), note: z.string().optional().nullable() })),
  adminController.confirmPayment
);
router.get("/users", adminController.getUsers);
router.delete("/users/:userId", adminController.deleteUser);
router.get("/users/:userId/detail", adminController.getUserDetail);
router.get("/feedbacks", adminController.getFeedbacks);
router.patch(
  "/feedbacks/:feedbackId",
  validateBody(z.object({ isResolved: z.boolean(), adminNote: z.string().optional().nullable() })),
  adminController.updateFeedback
);
router.get("/stats", adminController.getStats);

module.exports = { adminRoutes: router };

