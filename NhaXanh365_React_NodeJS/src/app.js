require("dotenv").config();

const { createApp } = require("./config/app");
const { connectDb, disconnectDb } = require("./config/db");

const port = Number(process.env.PORT || 3001);
const app = createApp();

async function start() {
  try {
    await connectDb();
  } catch (err) {
    console.warn("[startup] Database connection error (non-blocking):", err.message);
  }

  app.listen(port, () => {
    console.log(`[server] ✓ NhaXanh365 Node API listening on http://localhost:${port}`);
    console.log(`[server] Swagger UI: http://localhost:${port}/api-docs`);
    console.log(`[server] Ảnh sản phẩm: http://localhost:${port}/assets/images/<tên-file>`);
  });
}

process.on("SIGTERM", async () => {
  console.log("[shutdown] SIGTERM received");
  await disconnectDb();
  process.exit(0);
});

start().catch((err) => {
  console.error("[startup] Fatal error:", err);
  process.exit(1);
});

