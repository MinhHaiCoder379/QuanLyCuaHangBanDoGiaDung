const express = require("express");
const multer = require("multer");
const { adminRequired } = require("../middlewares/adminRequired");
const uploadController = require("../controllers/uploadController");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.post("/product-image", adminRequired, upload.single("file"), uploadController.uploadProductImage);

module.exports = { uploadRoutes: router };

