const { verifyAccessToken } = require("../utils/jwt");

function optionalAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme === "Bearer" && token) {
    try {
      req.user = verifyAccessToken(token);
    } catch {
      // ignore token invalid for optional auth
    }
  }
  next();
}

module.exports = { optionalAuth };

