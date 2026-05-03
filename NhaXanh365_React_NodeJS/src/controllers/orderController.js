const orderService = require("../services/orderService");
const { ApiError } = require("../utils/ApiError");
const { sendSuccess } = require("../utils/response");

async function create(req, res, next) {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }

    const created = await orderService.createOrder({
      userId,
      fullName: req.body.fullName,
      phone: req.body.phone,
      address: req.body.address,
      paymentMethod: req.body.paymentMethod,
      promotionCode: req.body.promotionCode ?? null,
      items: req.body.items,
    });

    sendSuccess(res, created, "Create order successfully", 201);
  } catch (err) {
    next(err);
  }
}

async function myOrders(req, res, next) {
  try {
    const data = await orderService.getMyOrders(req.user.userId, {
      page: req.query.page,
      pageSize: req.query.pageSize,
    });
    sendSuccess(res, data, "Get my orders successfully");
  } catch (err) {
    next(err);
  }
}

async function uploadProof(req, res, next) {
  try {
    const data = await orderService.uploadProof(req.params.orderId, req.user.userId, req.file);
    sendSuccess(res, data, "Upload payment proof successfully");
  } catch (err) {
    next(err);
  }
}

async function cancel(req, res, next) {
  try {
    const data = await orderService.cancelOrder(req.params.orderId, req.user.userId);
    sendSuccess(res, data, "Cancel order successfully");
  } catch (err) {
    next(err);
  }
}

module.exports = { create, myOrders, uploadProof, cancel };

