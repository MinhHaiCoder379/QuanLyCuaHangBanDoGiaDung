const authService = require("../services/authService");
const { sendSuccess } = require("../utils/response");

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    sendSuccess(res, result, "Register successfully", 201);
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    sendSuccess(res, result, "Login successfully");
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const result = await authService.me(req.user.userId);
    sendSuccess(res, result, "Get profile successfully");
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const result = await authService.updateProfile(req.user.userId, req.body);
    sendSuccess(res, result, "Update profile successfully");
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const result = await authService.changePassword(req.user.userId, req.body);
    sendSuccess(res, result, "Change password successfully");
  } catch (err) {
    next(err);
  }
}

async function refreshToken(req, res, next) {
  try {
    const result = await authService.refreshToken(req.body.refreshToken);
    sendSuccess(res, result, "Refresh token successfully");
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me, updateProfile, changePassword, refreshToken };

