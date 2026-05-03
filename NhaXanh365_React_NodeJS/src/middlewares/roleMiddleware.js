const { ApiError } = require("../utils/ApiError");

function roleMiddleware(...allowedRoles) {
  const normalized = allowedRoles.map((r) => String(r).toLowerCase());
  return (req, res, next) => {
    const currentRole = String(req.user?.role || "").toLowerCase();
    if (!normalized.includes(currentRole)) {
      return next(new ApiError(403, "Forbidden"));
    }
    return next();
  };
}

module.exports = { roleMiddleware };
