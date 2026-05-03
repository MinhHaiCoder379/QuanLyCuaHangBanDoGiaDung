const jwt = require("jsonwebtoken");

function signAccessToken(payload) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error("JWT_SECRET is missing");
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign(payload, secret, {
    issuer: process.env.JWT_ISSUER || "NhaXanh365",
    audience: process.env.JWT_AUDIENCE || "NhaXanh365Client",
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

function signRefreshToken(payload) {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error("JWT_REFRESH_SECRET or JWT_SECRET is missing");
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign(payload, secret, {
    issuer: process.env.JWT_ISSUER || "NhaXanh365",
    audience: process.env.JWT_AUDIENCE || "NhaXanh365Client",
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
  });
}

function verifyAccessToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error("JWT_SECRET is missing");
    err.statusCode = 500;
    throw err;
  }

  return jwt.verify(token, secret, {
    issuer: process.env.JWT_ISSUER || "NhaXanh365",
    audience: process.env.JWT_AUDIENCE || "NhaXanh365Client",
  });
}

function verifyRefreshToken(token) {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error("JWT_REFRESH_SECRET or JWT_SECRET is missing");
    err.statusCode = 500;
    throw err;
  }

  return jwt.verify(token, secret, {
    issuer: process.env.JWT_ISSUER || "NhaXanh365",
    audience: process.env.JWT_AUDIENCE || "NhaXanh365Client",
  });
}

module.exports = { signAccessToken, verifyAccessToken, signRefreshToken, verifyRefreshToken };

