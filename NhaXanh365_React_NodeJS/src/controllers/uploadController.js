const uploadService = require("../services/uploadService");

async function uploadProductImage(req, res, next) {
  try {
    const result = uploadService.saveProductImage(req.file);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { uploadProductImage };

