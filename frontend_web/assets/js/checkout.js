// checkout.js – Thanh toán qua API thật
window.addEventListener("DOMContentLoaded", () => {
  // Bắt buộc đăng nhập
  if (!Auth.isLoggedIn()) {
    alert("Vui lòng đăng nhập để thanh toán!");
    window.location.href = "dangnhap.html";
    return;
  }

  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  if (cart.length === 0) {
    alert("Giỏ hàng của bạn đang trống!");
    window.location.href = "giohang.html";
    return;
  }

  const user = Auth.getUser();

  // ── Tự điền tên người dùng ────────────────────────────────────
  const fullnameInput = document.getElementById("fullname");
  if (fullnameInput && user?.fullName) fullnameInput.value = user.fullName;

  // ── Hiển thị tóm tắt đơn hàng ───────────────────────────────
  const orderItemsDiv = document.getElementById("order-items");
  let total = 0;

  if (orderItemsDiv) {
    orderItemsDiv.innerHTML = cart.map(item => {
      const itemTotal = item.price * item.quantity;
      total += itemTotal;
      return `
        <div class="order-item">
          <img src="${getImageUrl(item.image)}" alt="${item.name}"
               onerror="this.src='assets/images/icon nha xanh.png'">
          <div>
            <p><strong>${item.name}</strong></p>
            <p>${formatPrice(item.price)} × ${item.quantity}</p>
          </div>
          <span>${formatPrice(itemTotal)}</span>
        </div>`;
    }).join("");
  }

  const totalEl = document.getElementById("order-total-price");
  const discountRow = document.getElementById("discount-row");
  const finalTotalEl = document.getElementById("final-total-price");
  let discountAmount = 0;
  let appliedPromoCode = "";

  function updateTotals() {
    const finalTotal = Math.max(0, total - discountAmount);
    if (totalEl) totalEl.textContent = formatPrice(total);
    if (discountRow) {
      discountRow.style.display = discountAmount > 0 ? "flex" : "none";
      const discountText = discountRow.querySelector(".discount-value");
      if (discountText) discountText.textContent = "- " + formatPrice(discountAmount);
    }
    if (finalTotalEl) finalTotalEl.textContent = formatPrice(finalTotal);
  }
  updateTotals();

  // ── Xử lý chuyển khoản QR ─────────────────────────────────────
  const paymentSelect    = document.getElementById("payment-method");
  const bankTransferInfo = document.getElementById("bank-transfer-info");
  const transferContent  = document.getElementById("transfer-content");
  const copyContentBtn   = document.getElementById("copy-content-btn");

  paymentSelect?.addEventListener("change", () => {
    if (paymentSelect.value === "bank") {
      bankTransferInfo.style.display = "block";
      const tempCode = "DH" + Date.now();
      const finalTotal = Math.max(0, total - discountAmount);
      if (transferContent) transferContent.textContent =
        `${tempCode} ${user?.fullName || ""} ${formatPrice(finalTotal)}`;
      bankTransferInfo.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      bankTransferInfo.style.display = "none";
    }
  });

  copyContentBtn?.addEventListener("click", () => {
    const content = transferContent?.textContent || "";
    navigator.clipboard.writeText(content).then(() => {
      const orig = copyContentBtn.innerHTML;
      copyContentBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã copy';
      setTimeout(() => { copyContentBtn.innerHTML = orig; }, 2000);
    });
  });

  // ── Mã giảm giá ──────────────────────────────────────────────
  const promoInput = document.getElementById("promo-code");
  const applyPromoBtn = document.getElementById("apply-promo-btn");
  applyPromoBtn?.addEventListener("click", async () => {
    const code = promoInput?.value?.trim();
    if (!code) {
      Swal.fire({ icon: "info", title: "Nhập mã", text: "Vui lòng nhập mã giảm giá.", confirmButtonColor: "#28a745" });
      return;
    }
    const res = await ApiPromotions.validate(code, total);
    if (!res?.data) return;
    const data = res.data;
    if (data.valid && data.discountAmount > 0) {
      discountAmount = data.discountAmount;
      appliedPromoCode = code;
      updateTotals();
      if (paymentSelect?.value === "bank" && transferContent) {
        const finalTotal = Math.max(0, total - discountAmount);
        transferContent.textContent = "DH" + Date.now() + " " + (user?.fullName || "") + " " + formatPrice(finalTotal);
      }
      Swal.fire({ icon: "success", title: "Áp dụng thành công!", text: "Giảm " + formatPrice(discountAmount), confirmButtonColor: "#28a745" });
    } else {
      Swal.fire({ icon: "warning", title: "Mã không hợp lệ", text: data.message || "Mã giảm giá không áp dụng được.", confirmButtonColor: "#dc3545" });
    }
  });

  // ── Submit đặt hàng ──────────────────────────────────────────
  document.getElementById("checkoutForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const fullName     = document.getElementById("fullname").value.trim();
    const phone        = document.getElementById("phone").value.trim();
    const address      = document.getElementById("address").value.trim();
    const paymentMethod = document.getElementById("payment-method").value;

    if (!fullName || !phone || !address || !paymentMethod) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Vui lòng điền đầy đủ thông tin!", confirmButtonColor: "#dc3545" });
      return;
    }

    // Map giỏ hàng → danh sách items API cần
    const items = cart.map(item => ({
      productId: item.id,
      quantity:  item.quantity
    }));

    const submitBtn = e.target.querySelector("button[type=submit]");
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang xử lý...";

    try {
      const result = await ApiOrders.create(fullName, phone, address, paymentMethod, items, appliedPromoCode || null);

      if (!result || !result.ok) {
        const msg = result?.data?.toString?.() || "Đặt hàng thất bại!";
        Swal.fire({ icon: "error", title: "Lỗi!", text: msg, confirmButtonColor: "#dc3545" });
        return;
      }

      // Thành công → xóa giỏ hàng
      localStorage.removeItem("cart");

      Swal.fire({
        icon: "success",
        title: "Đặt hàng thành công!",
        html: `Mã đơn hàng: <strong>${result.data.orderCode}</strong><br>Tổng tiền: <strong>${formatPrice(result.data.totalAmount)}</strong>`,
        confirmButtonColor: "#28a745"
      }).then(() => {
        window.location.href = "donhang.html";
      });

    } catch {
      Swal.fire({ icon: "error", title: "Lỗi kết nối!", text: "Không thể kết nối đến server.", confirmButtonColor: "#dc3545" });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Xác nhận đặt hàng";
    }
  });
});
