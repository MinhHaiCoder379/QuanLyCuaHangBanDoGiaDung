const productRepository = require("../repositories/productRepository");
const { ApiError } = require("../utils/ApiError");

function toProductDto(p) {
  return {
    ProductId: p.ProductId,
    CategoryId: p.CategoryId,
    Name: p.Name,
    Description: p.Description,
    Price: p.Price,
    ImageUrl: p.ImageUrl,
    IsActive: p.IsActive,
    Stock: p.Stock,
  };
}

async function listProducts({ search, categoryId, page, pageSize }) {
  try {
    // Sanitize and validate inputs
    const normalizedPage = Number.isInteger(Number(page)) ? Math.max(1, Number(page)) : 1;
    const normalizedPageSize = Number.isInteger(Number(pageSize)) ? Math.min(100, Math.max(1, Number(pageSize))) : 10;
    
    console.log("[productService.listProducts] Params:", { search, categoryId, page: normalizedPage, pageSize: normalizedPageSize });
    
    const [products, total] = await Promise.all([
      productRepository.findManyActive({ search, categoryId, page: normalizedPage, pageSize: normalizedPageSize }),
      productRepository.countActive({ search, categoryId }),
    ]);
    
    console.log("[productService.listProducts] Results:", { productsCount: products.length, total });
    
    return {
      items: products.map(toProductDto),
      pagination: {
        page: normalizedPage,
        pageSize: normalizedPageSize,
        total,
        totalPages: Math.ceil(total / normalizedPageSize) || 1,
      },
    };
  } catch (error) {
    console.error("[productService.listProducts] ERROR:", error);
    console.error("[productService.listProducts] Stack:", error.stack);
    throw error;
  }
}

async function getProductById(id) {
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    const err = new Error("Invalid product id");
    throw new ApiError(400, err.message);
  }

  const product = await productRepository.findById(productId);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (!product.IsActive) {
    throw new ApiError(404, "Not Found");
  }
  return toProductDto(product);
}

async function getReviews(productId) {
  const id = Number(productId);
  const product = await productRepository.findById(id);
  if (!product || !product.IsActive) {
    throw new ApiError(404, "Not Found");
  }

  const reviews = await productRepository.findReviews(id);
  const shaped = reviews.map((r) => ({
    ReviewId: r.ReviewId,
    UserId: r.UserId,
    UserName: r.User?.FullName,
    Rating: r.Rating,
    Comment: r.Comment,
    CreatedAt: r.CreatedAt,
  }));
  const avg = shaped.length ? shaped.reduce((s, r) => s + r.Rating, 0) / shaped.length : 0;
  return { averageRating: Number(avg.toFixed(1)), totalCount: shaped.length, reviews: shaped };
}

async function createOrUpdateReview(productId, userId, { rating, comment }) {
  const id = Number(productId);
  if (rating < 1 || rating > 5) {
    throw new ApiError(400, "Đánh giá phải từ 1 đến 5 sao.");
  }
  const product = await productRepository.findById(id);
  if (!product || !product.IsActive) {
    throw new ApiError(404, "Not Found");
  }

  const existing = await productRepository.findReviewByUser(id, userId);
  if (existing) {
    const updated = await productRepository.updateReview(existing.ReviewId, {
      Rating: rating,
      Comment: comment?.trim() || null,
      CreatedAt: new Date(),
    });
    return { message: "Đã cập nhật đánh giá.", reviewId: updated.ReviewId };
  }

  const created = await productRepository.createReview({
    ProductId: id,
    UserId: userId,
    Rating: rating,
    Comment: comment?.trim() || null,
    CreatedAt: new Date(),
  });
  return { message: "Đã gửi đánh giá.", reviewId: created.ReviewId };
}

async function createProduct(payload) {
  const created = await productRepository.createProduct({
    CategoryId: payload.categoryId,
    Name: payload.name.trim(),
    Description: payload.description?.trim() || null,
    Price: payload.price,
    ImageUrl: payload.imageUrl?.trim() || null,
    IsActive: true,
    Stock: payload.stock,
    CreatedAt: new Date(),
  });
  return toProductDto(created);
}

async function updateProduct(id, payload) {
  const product = await getProductById(id);
  const updated = await productRepository.updateProduct(product.ProductId, {
    CategoryId: payload.categoryId,
    Name: payload.name.trim(),
    Description: payload.description?.trim() || null,
    Price: payload.price,
    ImageUrl: payload.imageUrl?.trim() || null,
    Stock: payload.stock,
    UpdatedAt: new Date(),
  });
  return toProductDto(updated);
}

async function deleteProduct(id) {
  const product = await getProductById(id);
  await productRepository.softDeleteProduct(product.ProductId);
}

module.exports = { listProducts, getProductById, createProduct, updateProduct, deleteProduct, getReviews, createOrUpdateReview };

