const express = require("express");
const { z } = require("zod");
const multer = require("multer");

const orderController = require("../controllers/orderController");
const { validateBody, validateQuery } = require("../middlewares/validate");
const { authRequired } = require("../middlewares/authRequired");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const orderSchema = z.object({
  fullName: z.string().trim().min(1, "fullName is required").max(100),
  phone: z.string().trim().min(1, "phone is required").max(20),
  address: z.string().trim().min(1, "address is required").max(255),
  paymentMethod: z.string().trim().min(1, "paymentMethod is required").max(20),
  promotionCode: z.string().trim().max(50).optional(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, "items is required"),
});

const myOrdersQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).optional(),
  pageSize: z.string().regex(/^\d+$/).optional(),
});

router.post("/", authRequired, validateBody(orderSchema), orderController.create); // POST /orders
router.get("/my", authRequired, validateQuery(myOrdersQuerySchema), orderController.myOrders);
router.post("/:orderId/upload-proof", authRequired, upload.single("file"), orderController.uploadProof); // legacy
router.post("/:orderId/payment-proof", authRequired, upload.single("file"), orderController.uploadProof); // REST alias
router.post("/:orderId/cancel", authRequired, orderController.cancel); // legacy
router.delete("/:orderId", authRequired, orderController.cancel); // REST alias

module.exports = { orderRoutes: router };

