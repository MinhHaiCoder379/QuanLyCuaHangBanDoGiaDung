const { prisma } = require("../config/prisma");

function findManyActive({ search, categoryId, page, pageSize }) {
  try {
    // Ensure page and pageSize are valid numbers
    const safePage = Number(page);
    const safePageSize = Number(pageSize);
    
    if (!Number.isInteger(safePage) || safePage < 1) {
      console.warn("[productRepository.findManyActive] Invalid page:", page, "defaulting to 1");
    }
    if (!Number.isInteger(safePageSize) || safePageSize < 1) {
      console.warn("[productRepository.findManyActive] Invalid pageSize:", pageSize, "defaulting to 10");
    }
    
    const where = { IsActive: true };

    if (search) {
      where.OR = [{ Name: { contains: search } }, { Description: { contains: search } }];
    }
    if (categoryId) where.CategoryId = Number(categoryId);

    const skip = (safePage - 1) * safePageSize;
    const take = safePageSize;
    
    console.log("[productRepository.findManyActive] Query:", { where, skip, take });

  return prisma.products.findMany({
    where,
    include: { Categories: true },
    orderBy: { Name: "asc" },
    skip,
    take,
  });
  } catch (error) {
    console.error("[productRepository.findManyActive] PRISMA ERROR:", error);
    console.error("[productRepository.findManyActive] Error details:", error.message);
    throw error;
  }
}

function countActive({ search, categoryId }) {
  const where = { IsActive: true };
  if (search) {
    where.OR = [{ Name: { contains: search } }, { Description: { contains: search } }];
  }
  if (categoryId) where.CategoryId = categoryId;
  return prisma.products.count({ where });
}

function findById(productId) {
  return prisma.products.findUnique({
    where: { ProductId: productId },
    include: { Categories: true },
  });
}

function createProduct(data) {
  return prisma.products.create({ data });
}

function updateProduct(productId, data) {
  return prisma.products.update({ where: { ProductId: productId }, data });
}

function softDeleteProduct(productId) {
  return prisma.products.update({
    where: { ProductId: productId },
    data: { IsActive: false, UpdatedAt: new Date() },
  });
}

function findReviews(productId) {
  return prisma.productReviews.findMany({
    where: { ProductId: productId },
    include: { Users: { select: { FullName: true } } },
    orderBy: { CreatedAt: "desc" },
  });
}

function findReviewByUser(productId, userId) {
  return prisma.productReviews.findUnique({
    where: { ProductId_UserId: { ProductId: productId, UserId: userId } },
  });
}

function updateReview(reviewId, data) {
  return prisma.productReviews.update({ where: { ReviewId: reviewId }, data });
}

function createReview(data) {
  return prisma.productReviews.create({ data });
}

module.exports = {
  findManyActive,
  countActive,
  findById,
  createProduct,
  updateProduct,
  softDeleteProduct,
  findReviews,
  findReviewByUser,
  updateReview,
  createReview,
};
