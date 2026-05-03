const { authMiddleware } = require("./authMiddleware");

const authRequired = authMiddleware;

module.exports = { authRequired };

