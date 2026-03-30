// orders.js – Lịch sử đơn hàng từ API (chỉ hiển thị đơn của tài khoản đang đăng nhập)
window.addEventListener("DOMContentLoaded", function () {
  loadOrders().catch(function (err) {
    console.error("loadOrders error:", err);
    var listEl = document.getElementById("orders-list");
    showOrderError(listEl, "Đã xảy ra lỗi khi tải đơn hàng. Vui lòng thử lại.");
  });
});

async function loadOrders() {
  if (!Auth.isLoggedIn()) {
    if (typeof Swal !== "undefined") {
      Swal.fire({ icon: "warning", title: "Vui lòng đăng nhập để xem đơn hàng!" }).then(() => { window.location.href = "dangnhap.html"; });
    } else {
      alert("Vui lòng đăng nhập để xem đơn hàng!");
      window.location.href = "dangnhap.html";
    }
    return;
  }

  const listEl = document.getElementById("orders-list");
  if (listEl) listEl.innerHTML = `
    <div style="text-align:center;padding:40px">
      <i class="fa-solid fa-spinner fa-spin" style="font-size:36px;color:#28a745"></i>
      <p style="margin-top:12px;color:#666">Đang tải đơn hàng...</p>
    </div>`;

  var res = await ApiOrders.getMy();

  if (!res) {
    showOrderError(listEl, "Không thể kết nối đến server. Vui lòng chạy Backend API.");
    return;
  }
  if (res.status === 401) {
    window.location.href = "dangnhap.html";
    return;
  }
  if (!res.ok) {
    var msg = res.status === 500
      ? (res.data && (typeof res.data === "string" ? res.data : res.data.message) || "Lỗi server (500). Vui lòng thử lại sau.")
      : (res.data && (res.data.message || (typeof res.data === "string" ? res.data : res.data.message)) || "Lỗi (" + res.status + "). Vui lòng thử lại.");
    showOrderError(listEl, msg);
    return;
  }

  var orders = Array.isArray(res.data) ? res.data : [];

  if (!orders.length) {
    if (listEl) listEl.innerHTML = `
      <div class="empty-orders">
        <p>Bạn chưa có đơn hàng nào!</p>
        <a href="index.html" class="btn">Mua sắm ngay</a>
      </div>`;
    return;
  }

  if (listEl) listEl.innerHTML = orders.map(function (order) { return renderOrderCard(order); }).join("");
}

function showOrderError(listEl, message) {
  if (!listEl) return;
  listEl.innerHTML = `
    <div class="order-error-box" style="text-align:center;padding:48px 24px;background:#fff8f8;border:1px solid #f5c6cb;border-radius:12px;margin:20px 0">
      <i class="fa-solid fa-triangle-exclamation" style="font-size:48px;color:#dc3545;display:block;margin-bottom:16px"></i>
      <p style="color:#721c24;font-weight:600;margin-bottom:8px">Không tải được đơn hàng</p>
      <p style="color:#333;margin-bottom:20px">${typeof message === "string" ? message : "Lỗi không xác định."}</p>
      <button type="button" onclick="loadOrders()" class="btn" style="background:#28a745;color:#fff;border:none;padding:10px 24px;border-radius:8px;cursor:pointer">
        <i class="fa-solid fa-rotate-right"></i> Thử lại
      </button>
    </div>`;
}

function renderOrderCard(order) {
  const statusClass = {
    "Đang xử lý":   "status-processing",
    "Đã xác nhận":  "status-confirmed",
    "Đang giao hàng":"status-shipping",
    "Đã giao hàng": "status-delivered",
    "Đã hủy":       "status-cancelled"
  }[order.status] || "status-processing";

  const canCancel = order.status === "Đang xử lý" &&
    order.processingEndTime &&
    new Date() < new Date(order.processingEndTime);

  const createdAt = new Date(order.createdAt).toLocaleString("vi-VN");

  return `
    <div class="order-card" data-order-id="${order.orderId}">
      <div class="order-header">
        <div>
          <h3>Mã đơn: ${order.orderCode}</h3>
          <p><i class="fa-solid fa-calendar"></i> ${createdAt}</p>
          <p><i class="fa-solid fa-user"></i> ${order.fullName}</p>
          <p><i class="fa-solid fa-phone"></i> ${order.phone}</p>
        </div>
        <div class="order-status">
          <span class="status-badge ${statusClass}">${order.status}</span>
          <p class="order-total">Tổng: ${formatPrice(order.totalAmount)}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
            <button type="button" onclick="printOrder(${order.orderId})" class="btn" style="padding:6px 12px;font-size:13px;"><i class="fa-solid fa-print"></i> In</button>
            <button type="button" onclick="exportOrderPdf(${order.orderId})" class="btn" style="padding:6px 12px;font-size:13px;background:#6c757d;"><i class="fa-solid fa-file-pdf"></i> Xuất PDF</button>
            ${canCancel ? `
            <button onclick="cancelOrder(${order.orderId})" class="btn-cancel-order">
              <i class="fa-solid fa-times-circle"></i> Hủy đơn hàng
            </button>` : ""}
          </div>
        </div>
      </div>
      <div class="order-items-detail">
        <h4>Sản phẩm:</h4>
        ${(order.items || []).map(item => `
          <div class="order-item-row">
            <img src="${getImageUrl(item.imageUrl)}" alt="${item.productName}"
                 onerror="this.src='assets/images/icon nha xanh.png'">
            <div>
              <p><strong>${item.productName}</strong></p>
              <p>${formatPrice(item.productPrice)} × ${item.quantity}</p>
            </div>
            <span>${formatPrice(item.productPrice * item.quantity)}</span>
          </div>`).join("")}
      </div>
      <div class="order-footer">
        <p><i class="fa-solid fa-location-dot"></i> <strong>Địa chỉ:</strong> ${order.address}</p>
        <p><i class="fa-solid fa-credit-card"></i> <strong>Thanh toán:</strong>
          ${order.paymentMethod === "cod" ? "Thanh toán khi nhận hàng" : "Chuyển khoản ngân hàng"}
        </p>
      </div>
    </div>`;
}

function getOrderById(orderId) {
  var cards = document.querySelectorAll(".order-card[data-order-id]");
  for (var i = 0; i < cards.length; i++) {
    if (parseInt(cards[i].getAttribute("data-order-id"), 10) === orderId) {
      return cards[i];
    }
  }
  return null;
}

function printOrder(orderId) {
  var card = getOrderById(orderId);
  if (!card) return;
  var win = window.open("", "_blank");
  win.document.write("<!DOCTYPE html><html><head><title>Don hang - NhaXanh365</title><meta charset=\"UTF-8\"><style>body{font-family:Arial,sans-serif;padding:20px;max-width:600px;margin:0 auto;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #ddd;padding:8px;text-align:left;} h2{color:#28a745;}</style></head><body><h2>NhaXanh365 - Don hang</h2>" + card.innerHTML.replace(/<img[^>]*>/g, "") + "</body></html>");
  win.document.close();
  win.focus();
  setTimeout(function () { win.print(); win.close(); }, 300);
}

function exportOrderPdf(orderId) {
  if (typeof html2pdf === "undefined") {
    alert("Tính năng xuất PDF cần tải thư viện. Vui lòng thử lại sau.");
    return;
  }
  var card = getOrderById(orderId);
  if (!card) return;
  var clone = card.cloneNode(true);
  clone.querySelectorAll("button").forEach(function (b) { b.remove(); });
  clone.style.background = "#fff";
  clone.style.padding = "20px";
  clone.style.maxWidth = "400px";
  var opt = { margin: 10, filename: "don-hang-NhaXanh365.pdf", image: { type: "jpeg", quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: "mm", format: "a4", orientation: "portrait" } };
  html2pdf().set(opt).from(clone).save();
}

async function cancelOrder(orderId) {
  const confirm = await Swal.fire({
    icon: "question",
    title: "Hủy đơn hàng?",
    text: "Bạn có chắc muốn hủy đơn hàng này?",
    showCancelButton: true,
    confirmButtonColor: "#dc3545",
    cancelButtonColor: "#95a5a6",
    confirmButtonText: "Hủy đơn",
    cancelButtonText: "Giữ lại"
  });

  if (!confirm.isConfirmed) return;

  const res = await ApiOrders.cancel(orderId);

  if (res?.ok) {
    Swal.fire({ icon: "success", title: "Đã hủy đơn hàng!", timer: 1500, showConfirmButton: false })
      .then(() => location.reload());
  } else {
    const msg = res?.data?.toString?.() || "Không thể hủy đơn hàng này.";
    Swal.fire({ icon: "error", title: "Lỗi!", text: msg, confirmButtonColor: "#dc3545" });
  }
}
