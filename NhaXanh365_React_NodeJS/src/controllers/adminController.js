const adminService = require("../services/adminService");

async function getAllOrders(req, res, next) {
  try {
    res.json(await adminService.getAllOrders(req.query.status));
  } catch (e) {
    next(e);
  }
}
async function updateOrderStatus(req, res, next) {
  try {
    res.json(await adminService.updateOrderStatus(req.params.orderId, req.body.newStatus));
  } catch (e) {
    next(e);
  }
}
async function getUsers(req, res, next) {
  try {
    res.json(await adminService.getUsers());
  } catch (e) {
    next(e);
  }
}
async function deleteUser(req, res, next) {
  try {
    await adminService.deleteUser(req.params.userId);
    res.status(204).end();
  } catch (e) {
    next(e);
  }
}
async function getFeedbacks(req, res, next) {
  try {
    res.json(await adminService.getFeedbacks());
  } catch (e) {
    next(e);
  }
}
async function updateFeedback(req, res, next) {
  try {
    res.json(await adminService.updateFeedback(req.params.feedbackId, req.body));
  } catch (e) {
    next(e);
  }
}
async function confirmPayment(req, res, next) {
  try {
    res.json(await adminService.confirmPayment(req.params.orderId, req.body));
  } catch (e) {
    next(e);
  }
}
async function getUserDetail(req, res, next) {
  try {
    res.json(await adminService.getUserDetail(req.params.userId));
  } catch (e) {
    next(e);
  }
}
async function getStats(req, res, next) {
  try {
    res.json(await adminService.getStats());
  } catch (e) {
    next(e);
  }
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

