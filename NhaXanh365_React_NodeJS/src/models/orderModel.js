const { prisma } = require("../config/prisma");

async function createOrderWithItems({ orderData, items }) {
  return prisma.orders.create({
    data: {
      ...orderData,
      OrderItems: {
        create: items.map((i) => ({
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
}

module.exports = { createOrderWithItems };

