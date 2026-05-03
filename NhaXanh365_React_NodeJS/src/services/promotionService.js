const { prisma } = require("../config/prisma");

async function validatePromotion({ code, amount = 0 }) {
  if (!code?.trim()) {
    return { valid: false, discountAmount: 0, message: "Vui lòng nhập mã giảm giá." };
  }
  const c = code.trim().toUpperCase();
  const p = await prisma.promotions.findFirst({
    where: { Code: c, IsActive: true, StartDate: { lte: new Date() }, EndDate: { gte: new Date() } },
  });
  if (!p || (p.UsageLimit && p.UsedCount >= p.UsageLimit)) {
    return { valid: false, discountAmount: 0, message: "Mã không hợp lệ hoặc đã hết hạn." };
  }
  if (p.MinOrderAmount && Number(amount) < Number(p.MinOrderAmount)) {
    return { valid: false, discountAmount: 0, message: `Đơn tối thiểu ${Number(p.MinOrderAmount).toLocaleString("vi-VN")} đ để áp dụng.` };
  }
  const amt = Number(amount);
  const discountAmount = p.DiscountType === "percent"
    ? Math.round((amt * Math.max(0, Math.min(100, Number(p.DiscountValue)))) * 100 / 10000) * 100 / 100
    : Math.min(Number(p.DiscountValue), amt);
  return { valid: true, discountAmount, message: discountAmount > 0 ? `Giảm ${discountAmount.toLocaleString("vi-VN")} đ` : "" };
}

async function getAll() {
  return prisma.promotions.findMany({ orderBy: { StartDate: "desc" } });
}

async function createPromotion(input) {
  if (!input.code?.trim()) {
    const e = new Error("Mã không được để trống.");
    e.statusCode = 400;
    throw e;
  }
  if (Number(input.discountValue) <= 0) {
    const e = new Error("Giá trị giảm phải lớn hơn 0.");
    e.statusCode = 400;
    throw e;
  }
  if (new Date(input.endDate) < new Date(input.startDate)) {
    const e = new Error("Ngày kết thúc phải sau ngày bắt đầu.");
    e.statusCode = 400;
    throw e;
  }
  const code = input.code.trim().toUpperCase();
  const exists = await prisma.promotions.findUnique({ where: { Code: code } });
  if (exists) {
    const e = new Error("Mã này đã tồn tại.");
    e.statusCode = 409;
    throw e;
  }
  return prisma.promotions.create({
    data: {
      Code: code,
      Description: input.description?.trim() || null,
      DiscountType: (input.discountType || "").toLowerCase() === "fixed" ? "fixed" : "percent",
      DiscountValue: Number(input.discountValue),
      MinOrderAmount: input.minOrderAmount == null ? null : Number(input.minOrderAmount),
      StartDate: new Date(input.startDate),
      EndDate: new Date(input.endDate),
      IsActive: Boolean(input.isActive),
      UsageLimit: input.usageLimit ?? null,
    },
  });
}

module.exports = { validatePromotion, getAll, createPromotion };

