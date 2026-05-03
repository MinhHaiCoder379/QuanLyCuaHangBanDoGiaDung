const bcrypt = require("bcrypt");
const userRepository = require("../repositories/userRepository");
const { ApiError } = require("../utils/ApiError");
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require("../utils/jwt");

const SALT_ROUNDS = 10;

function issueTokens(user) {
  const payload = { userId: user.UserId, email: user.Email, role: user.Role };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

async function register({ fullName, email, password, phone }) {
  try {
    console.log("[authService.register] Request:", { fullName, email, phone: phone ? "***" : null });
    
    if (!fullName?.trim() || !email?.trim() || !password?.trim()) {
      throw new ApiError(400, "Vui lòng điền đầy đủ thông tin.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await userRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ApiError(409, "Email này đã được đăng ký.");
    }
    if (phone?.trim()) {
      const phoneExists = await userRepository.findByPhone(phone.trim());
      if (phoneExists) {
        throw new ApiError(409, "Số điện thoại này đã được đăng ký.");
      }
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await userRepository.createUser({
      FullName: fullName.trim(),
      Email: normalizedEmail,
      Phone: phone ? phone.trim() : null,
      PasswordHash: passwordHash,
      Role: "user",
      CreatedAt: new Date(),
    });

    console.log("[authService.register] User created:", { userId: user.UserId, email: user.Email });

    const tokens = issueTokens(user);

    return {
      UserId: user.UserId,
      FullName: user.FullName,
      Email: user.Email,
      Role: user.Role,
      Token: tokens.accessToken,
      AccessToken: tokens.accessToken,
      RefreshToken: tokens.refreshToken,
      RequiresPasswordChange: false,
    };
  } catch (error) {
    console.error("[authService.register] ERROR:", error);
    console.error("[authService.register] Stack:", error.stack);
    throw error;
  }
}

async function login({ email, password }) {
  if (!email?.trim() || !password?.trim()) {
    throw new ApiError(400, "Vui lòng điền đầy đủ thông tin.");
  }
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findByEmail(normalizedEmail);
  if (!user) {
    throw new ApiError(401, "Email hoặc mật khẩu không đúng.");
  }

  const isValidPassword = await bcrypt.compare(password, user.PasswordHash);
  if (!isValidPassword) {
    throw new ApiError(401, "Email hoặc mật khẩu không đúng.");
  }

  const tokens = issueTokens(user);

  return {
    UserId: user.UserId,
    FullName: user.FullName,
    Email: user.Email,
    Role: user.Role,
    Token: tokens.accessToken,
    AccessToken: tokens.accessToken,
    RefreshToken: tokens.refreshToken,
    RequiresPasswordChange: false,
  };
}

async function me(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new ApiError(401, "Unauthorized");
  }
  return {
    UserId: user.UserId,
    FullName: user.FullName,
    Email: user.Email,
    Role: user.Role,
    CreatedAt: user.CreatedAt,
    RequiresPasswordChange: user.RequiresPasswordChange,
  };
}

async function updateProfile(userId, { fullName }) {
  if (!fullName?.trim()) {
    throw new ApiError(400, "Họ tên không được để trống.");
  }
  const updated = await userRepository.updateUser(userId, { FullName: fullName.trim() });
  return { UserId: updated.UserId, FullName: updated.FullName, Email: updated.Email, Role: updated.Role };
}

async function changePassword(userId, { currentPassword, newPassword }) {
  if (!newPassword || newPassword.length < 6) {
    throw new ApiError(400, "Mật khẩu mới phải có ít nhất 6 ký tự.");
  }
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new ApiError(401, "Unauthorized");
  }
  if (!user.RequiresPasswordChange) {
    if (!currentPassword) {
      throw new ApiError(400, "Vui lòng nhập mật khẩu hiện tại.");
    }
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.PasswordHash);
    if (!isCurrentPasswordValid) {
      throw new ApiError(400, "Mật khẩu hiện tại không đúng.");
    }
  }
  const newPasswordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await userRepository.updateUser(userId, { PasswordHash: newPasswordHash, RequiresPasswordChange: false });
  return { message: "Đổi mật khẩu thành công." };
}

async function refreshToken(refreshToken) {
  if (!refreshToken) {
    throw new ApiError(400, "refreshToken is required");
  }
  const decoded = verifyRefreshToken(refreshToken);
  const user = await userRepository.findById(decoded.userId);
  if (!user) {
    throw new ApiError(401, "Unauthorized");
  }
  return issueTokens(user);
}

module.exports = { register, login, me, updateProfile, changePassword, refreshToken };

