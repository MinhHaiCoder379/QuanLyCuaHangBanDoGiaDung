// ============================================================
// api.js – Trung tâm giao tiếp với NhaXanh365 Back-End API
// ============================================================

const API_BASE = "https://localhost:7079/api"; // Đổi lại nếu port khác
const API_BASE_URL = API_BASE.replace(/\/api\/?$/, ""); // Gốc backend (để dùng cho link uploads)

// ─── Dọn dẹp dữ liệu cũ (localStorage từ hệ thống cũ) ───────
(function cleanOldData() {
  // Xóa các key của hệ thống cũ dùng localStorage làm DB
  const OLD_KEYS = ["users", "products", "orders", "feedbacks",
                    "deletedProducts", "initialProducts"];
  OLD_KEYS.forEach(key => localStorage.removeItem(key));

  // Nếu loggedUser cũ (có field "fullname" thường, không có "token") → xóa
  const oldUser = localStorage.getItem("loggedUser");
  if (oldUser) {
    try {
      const parsed = JSON.parse(oldUser);
      // Cấu trúc cũ: có "fullname" (lowercase) và không có "userId"
      if (parsed.fullname !== undefined && parsed.userId === undefined) {
        localStorage.removeItem("loggedUser");
        localStorage.removeItem("token");
        console.info("[api.js] Đã dọn dẹp dữ liệu auth cũ.");
      }
    } catch {
      localStorage.removeItem("loggedUser");
      localStorage.removeItem("token");
    }
  }
})();

// ─── Token / User helpers ────────────────────────────────────
const Auth = {
  getToken()   { return localStorage.getItem("token"); },
  setToken(t)  { localStorage.setItem("token", t); },
  removeToken(){ localStorage.removeItem("token"); },

  getUser() {
    try { return JSON.parse(localStorage.getItem("loggedUser")); }
    catch { return null; }
  },
  setUser(u)   { localStorage.setItem("loggedUser", JSON.stringify(u)); },
  removeUser() { localStorage.removeItem("loggedUser"); },

  isLoggedIn() { return !!Auth.getToken(); },
  isAdmin()    { const u = Auth.getUser(); return u && u.role === "admin"; },

  logout() {
    Auth.removeToken();
    Auth.removeUser();
    window.location.href = "dangnhap.html";
  }
};

// ─── Kiểm tra kết nối API khi khởi động ─────────────────────
// Nếu có token nhưng API không phản hồi → xóa token + thông báo
let _apiOnline = null; // null = chưa kiểm tra, true/false = kết quả

async function checkApiConnection() {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: Auth.getToken()
        ? { Authorization: `Bearer ${Auth.getToken()}` }
        : {},
      signal: AbortSignal.timeout(5000) // timeout 5 giây
    });

    _apiOnline = true;

    // Token hết hạn hoặc không hợp lệ (401) → đăng xuất
    if (res.status === 401) {
      Auth.removeToken();
      Auth.removeUser();
      updateNavigation();
    }
  } catch {
    _apiOnline = false;

    // Nếu đang có token nhưng API không phản hồi → xóa session
    if (Auth.isLoggedIn()) {
      Auth.removeToken();
      Auth.removeUser();
      updateNavigation();

      // Hiện cảnh báo nhỏ (toast) ở góc màn hình
      showOfflineWarning();
    }
  }
}

function showOfflineWarning() {
  // Không hiện cảnh báo trên trang đăng nhập/đăng ký
  const page = window.location.pathname;
  if (page.includes("dangnhap") || page.includes("dangky")) return;

  const toast = document.createElement("div");
  toast.id = "api-offline-toast";
  toast.innerHTML = `
    <i class="fa-solid fa-plug-circle-xmark"></i>
    <span>Không kết nối được server. Vui lòng chạy Backend API!</span>
    <button onclick="this.parentElement.remove()">✕</button>`;
  toast.style.cssText = `
    position:fixed;bottom:20px;right:20px;z-index:9999;
    background:#dc3545;color:white;padding:14px 18px;border-radius:8px;
    display:flex;align-items:center;gap:10px;box-shadow:0 4px 12px rgba(0,0,0,.2);
    font-size:14px;max-width:380px;animation:slideUp .3s ease;`;
  toast.querySelector("button").style.cssText =
    "background:none;border:none;color:white;cursor:pointer;font-size:16px;padding:0 4px";

  // Thêm keyframe animation nếu chưa có
  if (!document.getElementById("api-toast-style")) {
    const style = document.createElement("style");
    style.id = "api-toast-style";
    style.textContent = `@keyframes slideUp{from{transform:translateY(40px);opacity:0}to{transform:translateY(0);opacity:1}}`;
    document.head.appendChild(style);
  }

  document.body.appendChild(toast);
  // Tự xóa sau 8 giây
  setTimeout(() => toast?.remove(), 8000);
}

// ─── Fetch wrapper ───────────────────────────────────────────
async function apiFetch(endpoint, options = {}) {
  const token   = Auth.getToken();
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });

    if (res.status === 401) {
      Auth.removeToken();
      Auth.removeUser();
      const page = window.location.pathname;
      if (!page.includes("dangnhap") && !page.includes("dangky")) {
        window.location.href = "dangnhap.html";
      }
      return null;
    }

    let data = null;
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      data = await res.json().catch(() => null);
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null, networkError: true };
  }
}

// ════════════════════════════════════════════════════════════
// AUTH
// ════════════════════════════════════════════════════════════
const ApiAuth = {
  async register(fullName, email, phone, password) {
    return apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({ fullName, email, phone: phone || null, password })
    });
  },
  async login(email, password) {
    return apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });
  },
  async me() { return apiFetch("/auth/me"); },
  async forgotPassword(emailOrPhone, channel) {
    return apiFetch("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ emailOrPhone, channel })
    });
  },
  async resetPasswordWithCode(emailOrPhone, activationCode, newPassword) {
    return apiFetch("/auth/reset-password-with-code", {
      method: "POST",
      body: JSON.stringify({ emailOrPhone, activationCode, newPassword })
    });
  },
  async changePassword(newPassword, currentPassword) {
    return apiFetch("/auth/change-password", {
      method: "PUT",
      body: JSON.stringify({ newPassword, currentPassword: currentPassword || null })
    });
  }
};

// ════════════════════════════════════════════════════════════
// CATEGORIES
// ════════════════════════════════════════════════════════════
const ApiCategories = {
  async getAll() { return apiFetch("/categories"); }
};

// ════════════════════════════════════════════════════════════
// PRODUCTS
// ════════════════════════════════════════════════════════════
const ApiProducts = {
  async getAll(search = "", categoryId = null) {
    let qs = [];
    if (search)     qs.push(`search=${encodeURIComponent(search)}`);
    if (categoryId) qs.push(`categoryId=${categoryId}`);
    return apiFetch(`/products${qs.length ? "?" + qs.join("&") : ""}`);
  },
  async getById(id) { return apiFetch(`/products/${id}`); },
  async getReviews(productId) { return apiFetch(`/products/${productId}/reviews`); },
  async createReview(productId, rating, comment) {
    return apiFetch(`/products/${productId}/reviews`, {
      method: "POST",
      body: JSON.stringify({ rating, comment: comment || null })
    });
  },
  async create(payload) {
    return apiFetch("/products", { method: "POST", body: JSON.stringify(payload) });
  },
  async update(id, payload) {
    return apiFetch(`/products/${id}`, { method: "PUT", body: JSON.stringify(payload) });
  },
  async remove(id) { return apiFetch(`/products/${id}`, { method: "DELETE" }); }
};

// ════════════════════════════════════════════════════════════
// ORDERS
// ════════════════════════════════════════════════════════════
const ApiOrders = {
  async create(fullName, phone, address, paymentMethod, items, promotionCode) {
    return apiFetch("/orders", {
      method: "POST",
      body: JSON.stringify({ fullName, phone, address, paymentMethod, items, promotionCode: promotionCode || null })
    });
  },
  async getMy()         { return apiFetch("/orders/my"); },
  async cancel(orderId) {
    return apiFetch(`/orders/${orderId}/cancel`, { method: "POST" });
  }
};

// ════════════════════════════════════════════════════════════
// ADMIN
// ════════════════════════════════════════════════════════════
const ApiAdmin = {
  async getStats() {
    return apiFetch("/admin/stats");
  },
  async getOrders(status = "") {
    return apiFetch(`/admin/orders${status ? "?status=" + encodeURIComponent(status) : ""}`);
  },
  async updateOrderStatus(orderId, newStatus) {
    return apiFetch(`/admin/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ newStatus })
    });
  },
  async confirmPayment(orderId, isApproved, note) {
    return apiFetch(`/admin/orders/${orderId}/confirm-payment`, {
      method: "PATCH",
      body: JSON.stringify({ isApproved, note: note || null })
    });
  },
  async getUsers()         { return apiFetch("/admin/users"); },
  async getUserDetail(id) { return apiFetch(`/admin/users/${id}/detail`); },
  async deleteUser(id)     { return apiFetch(`/admin/users/${id}`, { method: "DELETE" }); },
  async getFeedbacks()     { return apiFetch("/admin/feedbacks"); },
  async updateFeedback(feedbackId, isResolved, adminNote) {
    return apiFetch(`/admin/feedbacks/${feedbackId}`, {
      method: "PATCH",
      body: JSON.stringify({ isResolved, adminNote: adminNote || null })
    });
  }
};

// ════════════════════════════════════════════════════════════
// PROMOTIONS
// ════════════════════════════════════════════════════════════
const ApiPromotions = {
  async validate(code, amount) {
    if (!code || amount == null) return { ok: false, data: { valid: false, discountAmount: 0 } };
    return apiFetch(`/promotions/validate?code=${encodeURIComponent(code)}&amount=${amount}`);
  },
  async getAll() {
    return apiFetch("/promotions");
  },
  async create(data) {
    return apiFetch("/promotions", { method: "POST", body: JSON.stringify(data) });
  }
};

// ════════════════════════════════════════════════════════════
// FEEDBACKS
// ════════════════════════════════════════════════════════════
const ApiFeedbacks = {
  async create(name, email, phone, message) {
    return apiFetch("/feedbacks", {
      method: "POST",
      body: JSON.stringify({ name, email, phone, message })
    });
  }
};

// ════════════════════════════════════════════════════════════
// Tiện ích dùng chung
// ════════════════════════════════════════════════════════════
function formatPrice(price) {
  return Number(price).toLocaleString("vi-VN") + " đ";
}

function getImageUrl(imageUrl) {
  if (!imageUrl) return "assets/images/icon nha xanh.png";
  if (imageUrl.startsWith("http") || imageUrl.startsWith("data:")) return imageUrl;
  return `assets/images/${imageUrl}`;
}

function getCartCount() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function updateCartBadge() {
  const count = getCartCount();
  document.querySelectorAll("#cart-badge").forEach(badge => {
    badge.textContent = count;
    badge.style.display = count > 0 ? "inline-block" : "none";
  });
}

function updateNavigation() {
  const user = Auth.getUser();
  document.querySelectorAll("#user-info").forEach(el => {
    if (user && Auth.isLoggedIn()) {
      el.innerHTML = `
        <a href="#" onclick="Auth.logout()">
          <i class="fa-solid fa-sign-out-alt"></i> Đăng xuất (${user.fullName})
        </a>`;
    } else {
      el.innerHTML = `
        <a href="dangnhap.html">
          <i class="fa-solid fa-sign-in-alt"></i> Đăng nhập
        </a>`;
    }
  });
  updateCartBadge();
}

// ─── Khởi tạo khi DOM sẵn sàng ──────────────────────────────
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

function init() {
  updateNavigation();
  // Kiểm tra kết nối API ngầm (không block UI)
  checkApiConnection();
}
