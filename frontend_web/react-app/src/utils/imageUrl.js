/** Gốc API (không kèm /api) — ảnh được phục vụ từ backend: GET {origin}/assets/images/... */
export function getPublicApiOrigin() {
  const raw = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
  const trimmed = raw.replace(/\/api\/?$/i, "").replace(/\/$/, "");
  return trimmed || "http://localhost:3001";
}

export function productImagePlaceholderUrl() {
  return `${getPublicApiOrigin()}/assets/images/${encodeURIComponent("icon nha xanh.png")}`;
}

/**
 * Turn DB/local paths into a full URL: {API}/assets/images/...
 * Handles full Windows paths, "assets/images/file", http(s), data:, và plain filenames.
 */
export function resolveProductImageUrl(raw) {
  if (raw == null || String(raw).trim() === "") return productImagePlaceholderUrl();

  let s = String(raw).trim();
  if (/^https?:\/\//i.test(s) || s.startsWith("data:") || s.startsWith("//")) return s;

  s = s.replace(/\\/g, "/");
  const lower = s.toLowerCase();
  const marker = "assets/images/";
  const idx = lower.indexOf(marker);
  if (idx !== -1) {
    s = s.slice(idx + marker.length);
  } else {
    const parts = s.split("/").filter(Boolean);
    s = parts.length ? parts[parts.length - 1] : s;
  }

  if (!s || s === "." || s === "..") return productImagePlaceholderUrl();

  const segments = s.split("/").filter((p) => p && p !== "." && p !== "..");
  if (!segments.length) return productImagePlaceholderUrl();

  const pathPart = "/assets/images/" + segments.map(encodeURIComponent).join("/");
  return `${getPublicApiOrigin()}${pathPart}`;
}
