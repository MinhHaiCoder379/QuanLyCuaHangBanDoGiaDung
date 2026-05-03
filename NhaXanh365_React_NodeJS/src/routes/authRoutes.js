const express = require("express");
const { z } = require("zod");

const authController = require("../controllers/authController");
const { validateBody } = require("../middlewares/validate");
const { authRequired } = require("../middlewares/authRequired");

const router = express.Router();

const registerSchema = z.object({
  fullName: z.string().trim().min(1, "fullName is required").max(100),
  email: z.string().trim().email("email is invalid").max(150),
  phone: z.string().trim().max(20).optional(),
  password: z.string().min(6, "password must be at least 6 chars").max(200),
});

const loginSchema = z.object({
  email: z.string().trim().email("email is invalid").max(150),
  password: z.string().min(1, "password is required").max(200),
});

router.post("/register", validateBody(registerSchema), authController.register);
router.post("/login", validateBody(loginSchema), authController.login);
router.post("/refresh-token", validateBody(z.object({ refreshToken: z.string().min(1) })), authController.refreshToken);
router.get("/me", authRequired, authController.me);
router.put("/profile", authRequired, validateBody(z.object({ fullName: z.string().min(1).max(100) })), authController.updateProfile);
router.put(
  "/change-password",
  authRequired,
  validateBody(z.object({ currentPassword: z.string().optional(), newPassword: z.string().min(6).max(200) })),
  authController.changePassword
);

module.exports = { authRoutes: router };

