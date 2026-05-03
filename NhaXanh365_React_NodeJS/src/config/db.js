const { prisma } = require("./prisma");

async function connectDb() {
  let retries = 3;
  while (retries > 0) {
    try {
      await prisma.$connect();
      console.log("[db] ✓ Connected to database successfully");
      return;
    } catch (err) {
      retries--;
      if (retries === 0) {
        console.error("[db] Failed to connect after 3 attempts:", err.message);
        console.warn("[db] ⚠ Server will start but API calls may fail until database is available");
        return;
      }
      console.warn(`[db] Retry ${4 - retries}/3 - ${err.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function disconnectDb() {
  await prisma.$disconnect().catch(() => {});
}

module.exports = { connectDb, disconnectDb };
