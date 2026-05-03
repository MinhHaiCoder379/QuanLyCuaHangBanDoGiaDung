import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const legacyImagesDir = path.resolve(__dirname, "../assets/images");

function frontendWebImagesPlugin() {
  return {
    name: "frontend-web-assets-images",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url?.split("?")[0] || "";
        if (!rawUrl.startsWith("/assets/images/")) return next();

        const decoded = decodeURIComponent(rawUrl.slice("/assets/images/".length));
        if (!decoded || decoded.includes("..")) return next();

        const filePath = path.resolve(legacyImagesDir, decoded);
        const rel = path.relative(legacyImagesDir, filePath);
        if (rel.startsWith("..") || path.isAbsolute(rel)) return next();

        fs.readFile(filePath, (err, buf) => {
          if (err) return next();
          const ext = path.extname(filePath).toLowerCase();
          const types = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".webp": "image/webp",
            ".gif": "image/gif",
            ".svg": "image/svg+xml",
            ".ico": "image/x-icon",
          };
          res.setHeader("Content-Type", types[ext] || "application/octet-stream");
          res.end(buf);
        });
      });
    },
    closeBundle() {
      if (!fs.existsSync(legacyImagesDir)) return;
      const dest = path.resolve(__dirname, "dist/assets/images");
      fs.mkdirSync(dest, { recursive: true });
      fs.cpSync(legacyImagesDir, dest, { recursive: true, force: true });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), frontendWebImagesPlugin()],
});
