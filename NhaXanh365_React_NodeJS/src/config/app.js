const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
const fs = require("fs");
const swaggerUi = require("swagger-ui-express");

const { notFoundHandler } = require("../middlewares/notFoundHandler");
const { errorHandler } = require("../middlewares/errorHandler");

const { authRoutes } = require("../routes/authRoutes");
const { productRoutes } = require("../routes/productRoutes");
const { orderRoutes } = require("../routes/orderRoutes");
const { categoryRoutes } = require("../routes/categoryRoutes");
const { promotionRoutes } = require("../routes/promotionRoutes");
const { feedbackRoutes } = require("../routes/feedbackRoutes");
const { uploadRoutes } = require("../routes/uploadRoutes");
const { adminRoutes } = require("../routes/adminRoutes");

const openApiDocument = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../docs/openapi.json"), "utf8")
);

function resolveProductImagesDir() {
  if (process.env.PRODUCT_IMAGES_DIR) {
    return path.resolve(process.env.PRODUCT_IMAGES_DIR);
  }
  return path.resolve(process.cwd(), "..", "frontend_web", "assets", "images");
}

function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
    })
  );
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan("dev"));
  app.use("/uploads", express.static(path.resolve(process.cwd(), "public", "uploads")));

  const productImagesRoot = resolveProductImagesDir();
  if (fs.existsSync(productImagesRoot)) {
    app.use("/assets/images", express.static(productImagesRoot));
    console.log("[static] Product images → GET /assets/images/*  from", productImagesRoot);
  } else {
    console.warn("[static] PRODUCT_IMAGES_DIR not found — ảnh sản phẩm sẽ 404:", productImagesRoot);
  }

  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument, { explorer: true }));

  app.get("/", (req, res) => {
    res.json({
      success: true,
      message: "API is running",
      data: {
        name: "NhaXanh365 Node API",
        status: "ok",
        version: "2.0.0-refactored",
        swaggerUi: "/api-docs",
        productImages: "/assets/images/{filename}",
        endpoints: {
          auth: "/api/auth",
          products: "/api/products",
          orders: "/api/orders",
          categories: "/api/categories",
          promotions: "/api/promotions",
          feedbacks: "/api/feedbacks",
          uploads: "/api/uploads",
          admin: "/api/admin",
        },
      },
    });
  });

  app.get("/health", (req, res) => {
    res.json({ success: true, message: "Service is alive" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/promotions", promotionRoutes);
  app.use("/api/feedbacks", feedbackRoutes);
  app.use("/api/uploads", uploadRoutes);
  app.use("/api/admin", adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
