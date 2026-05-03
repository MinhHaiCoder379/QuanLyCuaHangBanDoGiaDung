const { verifyAccessToken } = require("../utils/jwt");
const { ApiError } = require("../utils/ApiError");

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new ApiError(401, "Unauthorized - missing or invalid Bearer token"));
  }

  try {
    req.user = verifyAccessToken(token);
    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(new ApiError(401, "Token expired - please refresh"));
    }
    return next(new ApiError(401, "Invalid token"));
  }
}

module.exports = { authMiddleware };
