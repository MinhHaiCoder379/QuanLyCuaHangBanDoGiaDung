const express = require("express");
const { z } = require("zod");
const productController = require("../controllers/productController");
const { authMiddleware } = require("../middlewares/authMiddleware");
const { roleMiddleware } = require("../middlewares/roleMiddleware");
const { validateBody, validateQuery } = require("../middlewares/validate");

const router = express.Router();

const listQuerySchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().regex(/^\d+$/).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  pageSize: z.string().regex(/^\d+$/).optional(),
});

const upsertProductSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(1).max(200),
  description: z.string().max(5000).optional(),
  price: z.number().positive(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  stock: z.number().int().min(0),
});

// Mock products endpoint (for demo/testing)
router.get("/demo/mock", (req, res) => {
  res.json({
    success: true,
    message: "Mock products",
    data: {
      items: [
        { ProductId: 1, CategoryId: 1, Name: "Nồi cơm điện SUNHOUSE", Description: "1.5L, hàng chính hãng", Price: 850000, ImageUrl: null, IsActive: true, Stock: 10 },
        { ProductId: 2, CategoryId: 2, Name: "Quạt điện 3 cánh", Description: "Quạt đứng, tiêu thụ điện thấp", Price: 450000, ImageUrl: null, IsActive: true, Stock: 15 },
        { ProductId: 3, CategoryId: 3, Name: "Máy lọc nước Kangaroo", Description: "Lọc 3 cấp, 50 lít/ngày", Price: 2500000, ImageUrl: null, IsActive: true, Stock: 5 },
      ],
      pagination: { page: 1, pageSize: 10, total: 3, totalPages: 1 },
    },
  });
});

router.get("/", validateQuery(listQuerySchema), productController.list); // GET /products
router.get("/:id", productController.getById); // GET /products/:id
router.post("/", authMiddleware, roleMiddleware("admin"), validateBody(upsertProductSchema), productController.create); // POST /products
router.put("/:id", authMiddleware, roleMiddleware("admin"), validateBody(upsertProductSchema), productController.update); // PUT /products/:id
router.delete("/:id", authMiddleware, roleMiddleware("admin"), productController.remove); // DELETE /products/:id
router.get("/:id/reviews", productController.getReviews);
router.post(
  "/:id/reviews",
  authMiddleware,
  validateBody(z.object({ rating: z.number().int().min(1).max(5), comment: z.string().max(1000).optional() })),
  productController.createOrUpdateReview
);

module.exports = { productRoutes: router };

