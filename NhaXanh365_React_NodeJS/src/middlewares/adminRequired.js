const { authMiddleware } = require("./authMiddleware");
const { roleMiddleware } = require("./roleMiddleware");

function adminRequired(req, res, next) {
  authMiddleware(req, res, (err) => {
    if (err) return next(err);
    return roleMiddleware("admin")(req, res, next);
  });
}

module.exports = { adminRequired };

