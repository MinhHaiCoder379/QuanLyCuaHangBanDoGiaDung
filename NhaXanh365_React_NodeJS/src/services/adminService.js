const { prisma } = require("../config/prisma");

function mapOrderDto(o) {
  return {
    OrderId: o.OrderId,
    OrderCode: o.OrderCode,
    FullName: o.FullName,
    Phone: o.Phone,
    Address: o.Address,
    PaymentMethod: o.PaymentMethod,
    TotalAmount: o.TotalAmount,
    PromotionCode: o.PromotionCode,
    DiscountAmount: o.DiscountAmount,
    Status: o.Status,
    PaymentStatus: o.PaymentStatus,
    PaymentProofUrl: o.PaymentProofUrl,
    CreatedAt: o.CreatedAt,
    ProcessingEndTime: o.ProcessingEndTime,
    Items: (o.OrderItems || []).map((i) => ({
      ProductName: i.ProductName,
      ProductPrice: i.ProductPrice,
      Quantity: i.Quantity,
      ImageUrl: i.ImageUrl,
    })),
  };
}

async function getAllOrders(status) {
  const orders = await prisma.orders.findMany({
    where: status ? { Status: status } : {},
    include: { OrderItems: true },
    orderBy: { CreatedAt: "desc" },
  });
  return orders.map(mapOrderDto);
}

async function updateOrderStatus(orderId, newStatus) {
  if (!newStatus?.trim()) {
    const e = new Error("Trạng thái mới không được để trống.");
    e.statusCode = 400;
    throw e;
  }
  const order = await prisma.orders.findUnique({ where: { OrderId: Number(orderId) } });
  if (!order) {
    const e = new Error("Not Found");
    e.statusCode = 404;
    throw e;
  }
  await prisma.orders.update({ where: { OrderId: order.OrderId }, data: { Status: newStatus.trim(), UpdatedAt: new Date() } });
  return { message: "Cập nhật trạng thái đơn hàng thành công." };
}

async function getUsers() {
  return prisma.users.findMany({ orderBy: { CreatedAt: "asc" } });
}

async function deleteUser(userId) {
  const user = await prisma.users.findUnique({ where: { UserId: Number(userId) } });
  if (!user) {
    const e = new Error("Not Found");
    e.statusCode = 404;
    throw e;
  }
  if ((user.Role || "").toLowerCase() === "admin") {
    const e = new Error("Không thể xóa tài khoản admin.");
    e.statusCode = 400;
    throw e;
  }
  await prisma.users.delete({ where: { UserId: user.UserId } });
}

async function getFeedbacks() {
  return prisma.feedbacks.findMany({ orderBy: { CreatedAt: "desc" } });
}

async function updateFeedback(feedbackId, { isResolved, adminNote }) {
  const f = await prisma.feedbacks.findUnique({ where: { FeedbackId: Number(feedbackId) } });
  if (!f) {
    const e = new Error("Not Found");
    e.statusCode = 404;
    throw e;
  }
  await prisma.feedbacks.update({ where: { FeedbackId: f.FeedbackId }, data: { IsResolved: !!isResolved, AdminNote: adminNote ?? null } });
  return { message: "Cập nhật phản hồi thành công." };
}

async function confirmPayment(orderId, { isApproved, note }) {
  const order = await prisma.orders.findUnique({ where: { OrderId: Number(orderId) } });
  if (!order) {
    const e = new Error("Not Found");
    e.statusCode = 404;
    throw e;
  }
  const data = {
    PaymentStatus: isApproved ? "Đã thanh toán" : "Từ chối",
    PaymentNote: note ?? null,
    UpdatedAt: new Date(),
  };
  if (isApproved && order.Status === "Đang xử lý") data.Status = "Đã xác nhận";
  await prisma.orders.update({ where: { OrderId: order.OrderId }, data });
  return { message: isApproved ? "Đã xác nhận thanh toán." : "Đã từ chối thanh toán." };
}

async function getUserDetail(userId) {
  const id = Number(userId);
  const user = await prisma.users.findUnique({ where: { UserId: id } });
  if (!user) {
    const e = new Error("Not Found");
    e.statusCode = 404;
    throw e;
  }
  const orders = await prisma.orders.findMany({ where: { UserId: id }, include: { OrderItems: true }, orderBy: { CreatedAt: "desc" } });
  const totalSpent = orders.filter((o) => o.Status !== "Đã hủy").reduce((s, o) => s + Number(o.TotalAmount), 0);
  return {
    UserId: user.UserId,
    FullName: user.FullName,
    Email: user.Email,
    Role: user.Role,
    CreatedAt: user.CreatedAt,
    totalOrders: orders.length,
    totalSpent,
    cancelledOrders: orders.filter((o) => o.Status === "Đã hủy").length,
    orders: orders.map(mapOrderDto),
  };
}

async function getStats() {
  const now = new Date();
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const q = Math.floor(now.getUTCMonth() / 3);
  const startOfQuarter = new Date(Date.UTC(now.getUTCFullYear(), q * 3, 1));

  const orders = await prisma.orders.findMany({ include: { OrderItems: true } });
  const valid = orders.filter((o) => o.Status !== "Đã hủy");
  const sum = (arr) => arr.reduce((s, o) => s + Number(o.TotalAmount), 0);
  const revenueThisMonth = sum(valid.filter((o) => new Date(o.CreatedAt) >= startOfMonth));
  const ordersThisMonth = valid.filter((o) => new Date(o.CreatedAt) >= startOfMonth).length;
  const revenueThisQuarter = sum(valid.filter((o) => new Date(o.CreatedAt) >= startOfQuarter));
  const ordersThisQuarter = valid.filter((o) => new Date(o.CreatedAt) >= startOfQuarter).length;
  const revenueThisYear = sum(valid.filter((o) => new Date(o.CreatedAt) >= startOfYear));
  const ordersThisYear = valid.filter((o) => new Date(o.CreatedAt) >= startOfYear).length;
  const totalOrders = orders.length;
  const totalRevenue = sum(valid);
  const totalUsers = await prisma.users.count({ where: { NOT: { Role: "admin" } } });
  const totalProducts = await prisma.products.count({ where: { IsActive: true } });

  const statusMap = {};
  for (const o of orders) statusMap[o.Status] = (statusMap[o.Status] || 0) + 1;
  const ordersByStatus = Object.entries(statusMap).map(([status, count]) => ({ status, count }));

  const topProductsMap = new Map();
  for (const o of valid) {
    for (const i of o.OrderItems) {
      const key = `${i.ProductId}|${i.ProductName}`;
      const prev = topProductsMap.get(key) || { productId: i.ProductId, productName: i.ProductName, totalSold: 0, totalRevenue: 0 };
      prev.totalSold += i.Quantity;
      prev.totalRevenue += Number(i.ProductPrice) * i.Quantity;
      topProductsMap.set(key, prev);
    }
  }
  const topProducts = Array.from(topProductsMap.values()).sort((a, b) => b.totalSold - a.totalSold).slice(0, 5);
  const recentOrders = orders
    .sort((a, b) => new Date(b.CreatedAt) - new Date(a.CreatedAt))
    .slice(0, 10)
    .map((o) => ({
      OrderId: o.OrderId,
      OrderCode: o.OrderCode,
      FullName: o.FullName,
      TotalAmount: o.TotalAmount,
      Status: o.Status,
      CreatedAt: o.CreatedAt,
      ItemCount: o.OrderItems.length,
    }));
  return {
    totalOrders,
    totalRevenue,
    totalUsers,
    totalProducts,
    revenueThisMonth,
    ordersThisMonth,
    revenueThisQuarter,
    ordersThisQuarter,
    revenueThisYear,
    ordersThisYear,
    ordersByStatus,
    topProducts,
    recentOrders,
    currentYear: now.getUTCFullYear(),
    currentMonth: now.getUTCMonth() + 1,
    currentQuarter: q + 1,
    revenueByMonth: [],
    revenueByQuarter: [],
    revenueByYear: [],
  };
}

module.exports = {
  getAllOrders,
  updateOrderStatus,
  getUsers,
  deleteUser,
  getFeedbacks,
  updateFeedback,
  confirmPayment,
  getUserDetail,
  getStats,
};

