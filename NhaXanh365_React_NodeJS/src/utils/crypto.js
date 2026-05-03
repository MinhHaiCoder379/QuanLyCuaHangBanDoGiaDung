const crypto = require("crypto");

// Giữ tương thích với backend .NET hiện tại:
// PasswordHash = Base64(SHA256(UTF8(password)))
function sha256Base64(plainText) {
  const hash = crypto.createHash("sha256").update(String(plainText), "utf8").digest();
  return Buffer.from(hash).toString("base64");
}

module.exports = { sha256Base64 };

