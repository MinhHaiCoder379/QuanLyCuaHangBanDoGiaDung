const { prisma } = require("../config/prisma");

function findActiveProductsByIds(productIds) {
  return prisma.products.findMany({
    where: { ProductId: { in: productIds }, IsActive: true },
    select: { ProductId: true, Name: true, Price: true, ImageUrl: true, Stock: true },
  });
}

function findValidPromotion(code, now = new Date()) {
  return prisma.promotions.findFirst({
    where: {
      Code: code,
      IsActive: true,
      StartDate: { lte: now },
      EndDate: { gte: now },
    },
  });
}

function createOrderTransactional({ orderData, normalizedItems, promotionCode }) {
  return prisma.$transaction(async (tx) => {
    for (const item of normalizedItems) {
      await tx.products.update({
        where: { ProductId: item.productId },
        data: { Stock: { decrement: item.quantity } },
      });
    }

    if (promotionCode) {
      await tx.promotions.update({
        where: { Code: promotionCode },
        data: { UsedCount: { increment: 1 } },
      });
    }

    return tx.orders.create({
      data: {
        ...orderData,
        OrderItems: {
          create: normalizedItems.map((i) => ({
            ProductId: i.productId,
            ProductName: i.productName,
            ProductPrice: i.productPrice,
            Quantity: i.quantity,
            ImageUrl: i.imageUrl ?? null,
          })),
        },
      },
      include: { OrderItems: true },
    });
  });
}

function findUserOrders(userId, page, pageSize) {
  return prisma.orders.findMany({
    where: { UserId: userId },
    include: { OrderItems: true },
    orderBy: { CreatedAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
}

function countUserOrders(userId) {
  return prisma.orders.count({ where: { UserId: userId } });
}

function findUserOrderWithItems(orderId, userId) {
  return prisma.orders.findFirst({
    where: { OrderId: orderId, UserId: userId },
    include: { OrderItems: true },
  });
}

function cancelOrderAndRestoreStock(order) {
  return prisma.$transaction(async (tx) => {
    await tx.orders.update({ where: { OrderId: order.OrderId }, data: { Status: "Đã hủy", UpdatedAt: new Date() } });
    for (const item of order.OrderItems) {
      await tx.products.update({ where: { ProductId: item.ProductId }, data: { Stock: { increment: item.Quantity } } });
    }
  });
}

function findUserOrder(orderId, userId) {
  return prisma.orders.findFirst({ where: { OrderId: orderId, UserId: userId } });
}

function updateOrder(orderId, data) {
  return prisma.orders.update({ where: { OrderId: orderId }, data });
}

module.exports = {
  findActiveProductsByIds,
  findValidPromotion,
  createOrderTransactional,
  findUserOrders,
  countUserOrders,
  findUserOrderWithItems,
  cancelOrderAndRestoreStock,
  findUserOrder,
  updateOrder,
};
