const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function saveProductImage(file) {
  if (!file) {
    const e = new Error("Vui lòng chọn file ảnh.");
    e.statusCode = 400;
    throw e;
  }
  const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
  if (!allowedTypes.includes((file.mimetype || "").toLowerCase())) {
    const e = new Error("Chỉ chấp nhận file ảnh (jpg, png, webp, gif).");
    e.statusCode = 400;
    throw e;
  }
  if (file.size > 5 * 1024 * 1024) {
    const e = new Error("Kích thước ảnh không được vượt quá 5MB.");
    e.statusCode = 400;
    throw e;
  }
  const uploadsFolder = path.resolve(process.cwd(), "public", "uploads", "products");
  fs.mkdirSync(uploadsFolder, { recursive: true });
  const ext = path.extname(file.originalname || ".jpg").toLowerCase();
  const fileName = `${crypto.randomUUID()}${ext}`;
  const filePath = path.join(uploadsFolder, fileName);
  fs.writeFileSync(filePath, file.buffer);
  const relativeUrl = `/uploads/products/${fileName}`;
  return { url: relativeUrl, fileName, size: file.size };
}

module.exports = { saveProductImage };

