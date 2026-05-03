const { prisma } = require("../config/prisma");

async function findManyActive({ search, categoryId }) {
  const where = { IsActive: true };
  if (search) {
    where.OR = [
      { Name: { contains: search } },
      { Description: { contains: search } },
    ];
  }
  if (categoryId) where.CategoryId = categoryId;

  return prisma.products.findMany({
    where,
    orderBy: { Name: "asc" },
  });
}

async function findById(productId) {
  return prisma.products.findUnique({
    where: { ProductId: productId },
  });
}

async function findReviews(productId) {
  return prisma.productReviews.findMany({
    where: { ProductId: productId },
    include: { Users: { select: { FullName: true } } },
    orderBy: { CreatedAt: "desc" },
  });
}

async function findReviewByUser(productId, userId) {
  return prisma.productReviews.findUnique({
    where: { ProductId_UserId: { ProductId: productId, UserId: userId } },
  });
}

module.exports = { findManyActive, findById, findReviews, findReviewByUser };

