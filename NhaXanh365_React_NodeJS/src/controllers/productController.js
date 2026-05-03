const productService = require("../services/productService");
const { sendSuccess } = require("../utils/response");

async function list(req, res, next) {
  try {
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const products = await productService.listProducts({
      search: req.query.search,
      categoryId,
      page: req.query.page,
      pageSize: req.query.pageSize,
    });
    sendSuccess(res, products, "Get products successfully");
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const product = await productService.getProductById(req.params.id);
    sendSuccess(res, product, "Get product successfully");
  } catch (err) {
    next(err);
  }
}

async function getReviews(req, res, next) {
  try {
    const result = await productService.getReviews(req.params.id);
    sendSuccess(res, result, "Get product reviews successfully");
  } catch (err) {
    next(err);
  }
}

async function createOrUpdateReview(req, res, next) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      const err = new Error("Unauthorized");
      err.statusCode = 401;
      throw err;
    }
    const result = await productService.createOrUpdateReview(req.params.id, userId, req.body);
    sendSuccess(res, result, "Create or update review successfully");
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const result = await productService.createProduct(req.body);
    sendSuccess(res, result, "Create product successfully", 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const result = await productService.updateProduct(req.params.id, req.body);
    sendSuccess(res, result, "Update product successfully");
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    await productService.deleteProduct(req.params.id);
    sendSuccess(res, null, "Delete product successfully");
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove, getReviews, createOrUpdateReview };

