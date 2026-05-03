const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const orderRepository = require("../repositories/orderRepository");
const { ApiError } = require("../utils/ApiError");

function generateOrderCode() {
  const now = new Date();
  return `DH${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}${String(
    now.getHours()
  ).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}${String(now.getSeconds()).padStart(2, "0")}${String(
    now.getMilliseconds()
  ).padStart(3, "0")}`;
}

function toOrderDto(o) {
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

async function createOrder({ userId, fullName, phone, address, paymentMethod, items, promotionCode }) {
  if (!items?.length) {
    throw new ApiError(400, "Đơn hàng phải có ít nhất một sản phẩm.");
  }
  if (!fullName?.trim() || !phone?.trim() || !address?.trim()) {
    throw new ApiError(400, "Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ.");
  }
  const paymentMethodNormalized = (paymentMethod || "").trim().toLowerCase();
  if (paymentMethodNormalized !== "cod" && paymentMethodNormalized !== "bank") {
    throw new ApiError(400, "Phương thức thanh toán không hợp lệ. Chọn COD hoặc Chuyển khoản.");
  }

  const productIds = items.map((i) => i.productId);
  const products = await orderRepository.findActiveProductsByIds(productIds);

  const byId = new Map(products.map((p) => [p.ProductId, p]));
  const normalizedItems = items.map((i) => {
    const product = byId.get(i.productId);
    if (!product) {
      throw new ApiError(400, "Một số sản phẩm không tồn tại hoặc đã ngừng kinh doanh.");
    }
    if (i.quantity <= 0) {
      throw new ApiError(400, "Số lượng sản phẩm phải lớn hơn 0.");
    }
    if (product.Stock < i.quantity) {
      throw new ApiError(400, `Sản phẩm "${product.Name}" không đủ tồn kho (còn ${product.Stock}).`);
    }
    return {
      productId: product.ProductId,
      productName: product.Name,
      productPrice: product.Price,
      quantity: i.quantity,
      imageUrl: product.ImageUrl,
    };
  });

  const totalAmount = normalizedItems.reduce((sum, i) => sum + Number(i.productPrice) * i.quantity, 0);
  let discountAmount = 0;
  let promoCodeToSave = null;

  if (promotionCode) {
    const code = promotionCode.trim().toUpperCase();
    const promo = await orderRepository.findValidPromotion(code);

    if (!promo || (promo.UsageLimit && promo.UsedCount >= promo.UsageLimit)) {
      throw new ApiError(400, "Mã giảm giá không hợp lệ hoặc đã hết hạn.");
    }
    if (promo.MinOrderAmount && totalAmount < Number(promo.MinOrderAmount)) {
      throw new ApiError(400, `Đơn hàng tối thiểu ${Number(promo.MinOrderAmount).toLocaleString("vi-VN")} đ để áp dụng mã.`);
    }
    promoCodeToSave = code;
    if (promo.DiscountType === "percent") {
      const val = Math.min(Math.max(Number(promo.DiscountValue), 0), 100);
      discountAmount = Math.round((totalAmount * val) / 100 * 100) / 100;
    } else {
      discountAmount = Math.min(Number(promo.DiscountValue), totalAmount);
    }
  }

  const orderCode = generateOrderCode();

  const created = await orderRepository.createOrderTransactional({
    orderData: {
      OrderCode: orderCode,
      UserId: userId,
      FullName: fullName.trim(),
      Phone: phone.trim(),
      Address: address.trim(),
      PaymentMethod: paymentMethodNormalized,
      TotalAmount: totalAmount - discountAmount,
      PromotionCode: promoCodeToSave,
      DiscountAmount: discountAmount,
      Status: "Đang xử lý",
      PaymentStatus: "Chưa thanh toán",
      CreatedAt: new Date(),
      ProcessingEndTime: new Date(Date.now() + 24 * 3600 * 1000),
    },
    normalizedItems,
    promotionCode: promoCodeToSave,
  });

  return {
    OrderId: created.OrderId,
    OrderCode: created.OrderCode,
    TotalAmount: created.TotalAmount,
    Status: created.Status,
    CreatedAt: created.CreatedAt,
  };
}

async function getMyOrders(userId, { page, pageSize }) {
  const normalizedPage = Number.isInteger(Number(page)) ? Math.max(1, Number(page)) : 1;
  const normalizedPageSize = Number.isInteger(Number(pageSize)) ? Math.min(100, Math.max(1, Number(pageSize))) : 10;
  const [orders, total] = await Promise.all([
    orderRepository.findUserOrders(userId, normalizedPage, normalizedPageSize),
    orderRepository.countUserOrders(userId),
  ]);
  return {
    items: orders.map(toOrderDto),
    pagination: {
      page: normalizedPage,
      pageSize: normalizedPageSize,
      total,
      totalPages: Math.ceil(total / normalizedPageSize) || 1,
    },
  };
}

async function cancelOrder(orderId, userId) {
  const order = await orderRepository.findUserOrderWithItems(Number(orderId), userId);
  if (!order) {
    throw new ApiError(404, "Not Found");
  }
  if (order.Status !== "Đang xử lý") {
    throw new ApiError(400, "Chỉ có thể hủy đơn hàng đang xử lý.");
  }
  if (order.ProcessingEndTime && new Date() >= new Date(order.ProcessingEndTime)) {
    throw new ApiError(400, "Đơn hàng đã hết thời gian hủy.");
  }
  await orderRepository.cancelOrderAndRestoreStock(order);
  return { message: "Đã hủy đơn hàng thành công." };
}

async function uploadProof(orderId, userId, file) {
  const order = await orderRepository.findUserOrder(Number(orderId), userId);
  if (!order) {
    throw new ApiError(404, "Không tìm thấy đơn hàng.");
  }
  if (order.PaymentMethod !== "bank") {
    throw new ApiError(400, "Chỉ cần upload minh chứng cho đơn thanh toán chuyển khoản.");
  }
  if (!file) {
    throw new ApiError(400, "Vui lòng chọn ảnh minh chứng.");
  }
  const dir = path.resolve(process.cwd(), "public", "uploads", "proofs");
  fs.mkdirSync(dir, { recursive: true });
  const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
  const fileName = `proof_${order.OrderId}_${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(dir, fileName);
  fs.writeFileSync(fullPath, file.buffer);
  const paymentProofUrl = `/uploads/proofs/${fileName}`;
  const updated = await orderRepository.updateOrder(order.OrderId, {
    PaymentProofUrl: paymentProofUrl,
    PaymentStatus: "Chờ xác nhận",
    UpdatedAt: new Date(),
  });
  return {
    message: "Upload minh chứng thành công. Vui lòng chờ admin xác nhận.",
    paymentProofUrl: updated.PaymentProofUrl,
    paymentStatus: updated.PaymentStatus,
  };
}

module.exports = { createOrder, getMyOrders, cancelOrder, uploadProof };

