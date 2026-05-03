// detail.js – Chi tiết sản phẩm
window.addEventListener("DOMContentLoaded", async () => {
  const params    = new URLSearchParams(window.location.search);
  const productId = params.get("id");

  if (!productId) {
    alert("Không tìm thấy sản phẩm!");
    window.location.href = "index.html";
    return;
  }

  // ── Tải sản phẩm từ API ───────────────────────────────────────
  const res = await ApiProducts.getById(productId);

  if (!res || !res.ok || !res.data) {
    alert("Sản phẩm không tồn tại hoặc đã ngừng kinh doanh!");
    window.location.href = "index.html";
    return;
  }

  const product = res.data;

  // ── Hiển thị thông tin ────────────────────────────────────────
  const imgEl   = document.getElementById("product-image");
  const nameEl  = document.getElementById("product-name");
  const priceEl = document.getElementById("product-price");
  const descEl  = document.getElementById("product-desc");

  if (imgEl) {
    imgEl.src = getImageUrl(product.imageUrl);
    imgEl.onerror = () => { imgEl.src = "assets/images/icon nha xanh.png"; };
  }
  if (nameEl)  nameEl.textContent  = product.name;
  if (priceEl) {
    priceEl.textContent = formatPrice(product.price);
    priceEl.setAttribute("data-price", product.price);
  }
  if (descEl)  descEl.textContent  = product.description || "Sản phẩm chất lượng cao.";

  document.title = `${product.name} - NhaXanh365`;

  // ── Sản phẩm tương tự (cùng danh mục, trừ SP hiện tại) ───────
  const allRes = await ApiProducts.getAll("", product.categoryId);
  if (allRes?.ok && allRes.data) {
    const related = allRes.data
      .filter(p => p.productId !== product.productId)
      .slice(0, 4);

    const relatedContainer = document.getElementById("related-list");
    if (relatedContainer) {
      relatedContainer.innerHTML = related.length ? related.map(p => `
        <div class="product-card">
          <img src="${getImageUrl(p.imageUrl)}" alt="${p.name}" loading="lazy"
               onerror="this.src='assets/images/icon nha xanh.png'">
          <div class="info">
            <h4>${p.name}</h4>
            <p>${formatPrice(p.price)}</p>
            <a href="chitiet.html?id=${p.productId}" class="btn">Xem chi tiết</a>
          </div>
        </div>`).join("") :
        `<p style="text-align:center;color:#666;padding:20px">Không có sản phẩm tương tự.</p>`;
    }
  }

  // ── Thêm vào giỏ hàng ─────────────────────────────────────────
  document.querySelector(".add-cart")?.addEventListener("click", () => {
    addToCart(product);
    Swal.fire({
      icon: "success",
      title: "Đã thêm vào giỏ hàng!",
      text: `${product.name} đã được thêm thành công.`,
      confirmButtonColor: "#28a745",
      showCancelButton: true,
      confirmButtonText: "Xem giỏ hàng",
      cancelButtonText: "Tiếp tục mua"
    }).then(result => {
      if (result.isConfirmed) window.location.href = "giohang.html";
    });
  });

  // ── Mua ngay ─────────────────────────────────────────────────
  document.querySelector(".buy-now")?.addEventListener("click", () => {
    addToCart(product);
    window.location.href = "giohang.html";
  });

  // ── Đánh giá & bình luận ─────────────────────────────────────
  loadReviews(productId);
  renderReviewForm(productId);
});

function starsHtml(rating) {
  let s = "";
  for (var i = 1; i <= 5; i++) {
    s += i <= rating ? '<i class="fa-solid fa-star" style="color:#ffc107"></i>' : '<i class="fa-regular fa-star" style="color:#ddd"></i>';
  }
  return s;
}

async function loadReviews(productId) {
  const res = await ApiProducts.getReviews(productId);
  const summaryEl = document.getElementById("reviews-summary");
  const listEl = document.getElementById("reviews-list");
  if (!summaryEl || !listEl) return;
  if (!res?.ok || !res.data) {
    listEl.innerHTML = "<p style='color:#666'>Chưa có đánh giá.</p>";
    return;
  }
  const data = res.data;
  const reviews = data.reviews || [];
  summaryEl.innerHTML = `
    <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
      <span style="font-size:28px;font-weight:bold;">${data.averageRating || 0}</span>
      <span>${starsHtml(Math.round(data.averageRating || 0))}</span>
      <span style="color:#666">${data.totalCount || 0} đánh giá</span>
    </div>`;
  if (reviews.length === 0) {
    listEl.innerHTML = "<p style='color:#666'>Chưa có đánh giá. Hãy là người đầu tiên đánh giá!</p>";
  } else {
    listEl.innerHTML = reviews.map(r => `
      <div class="review-item" style="padding:12px 0;border-bottom:1px solid #eee;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
          <strong>${escapeHtml(r.userName || "Khách")}</strong>
          <span>${starsHtml(r.rating)}</span>
          <span style="color:#999;font-size:13px;">${new Date(r.createdAt).toLocaleDateString("vi-VN")}</span>
        </div>
        ${r.comment ? `<p style="margin:0;color:#333;">${escapeHtml(r.comment)}</p>` : ""}
      </div>`).join("");
  }
}

function escapeHtml(s) {
  if (!s) return "";
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function renderReviewForm(productId) {
  const box = document.getElementById("review-form-box");
  if (!box) return;
  if (!Auth.isLoggedIn()) {
    box.innerHTML = "<p style='color:#666'>Vui lòng <a href='dangnhap.html'>đăng nhập</a> để đánh giá sản phẩm.</p>";
    return;
  }
  box.innerHTML = `
    <h4 style="margin-top:0;">Viết đánh giá</h4>
    <div style="margin-bottom:12px;">
      <label>Chọn số sao:</label>
      <span id="star-choices" style="margin-left:8px;cursor:pointer;"></span>
    </div>
    <textarea id="review-comment" placeholder="Nhận xét (tùy chọn)" rows="3" style="width:100%;padding:10px;border-radius:8px;margin-bottom:12px;"></textarea>
    <button type="button" id="submit-review-btn" class="btn"><i class="fa-solid fa-paper-plane"></i> Gửi đánh giá</button>`;
  var chosenRating = 5;
  var starEl = document.getElementById("star-choices");
  for (var i = 1; i <= 5; i++) {
    var span = document.createElement("span");
    span.innerHTML = i <= chosenRating ? '<i class="fa-solid fa-star" style="color:#ffc107"></i>' : '<i class="fa-regular fa-star" style="color:#ddd"></i>';
    span.dataset.rating = i;
    span.addEventListener("click", function () {
      chosenRating = parseInt(this.dataset.rating, 10);
      starEl.querySelectorAll("span").forEach((s, idx) => {
        s.innerHTML = (idx + 1) <= chosenRating ? '<i class="fa-solid fa-star" style="color:#ffc107"></i>' : '<i class="fa-regular fa-star" style="color:#ddd"></i>';
      });
    });
    starEl.appendChild(span);
  }
  document.getElementById("submit-review-btn").addEventListener("click", async function () {
    var btn = this;
    btn.disabled = true;
    var comment = document.getElementById("review-comment").value.trim();
    var res = await ApiProducts.createReview(productId, chosenRating, comment || null);
    btn.disabled = false;
    if (res?.ok) {
      if (typeof Swal !== "undefined") Swal.fire({ icon: "success", title: "Đã gửi đánh giá!", confirmButtonColor: "#28a745" });
      loadReviews(productId);
      document.getElementById("review-comment").value = "";
    } else {
      var msg = res?.data?.message || res?.data || "Không gửi được.";
      if (typeof Swal !== "undefined") Swal.fire({ icon: "error", title: "Lỗi", text: msg, confirmButtonColor: "#dc3545" });
    }
  });
}

function addToCart(product) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  const idx = cart.findIndex(item => item.id === product.productId);
  if (idx > -1) {
    cart[idx].quantity += 1;
  } else {
    cart.push({
      id:       product.productId,
      name:     product.name,
      price:    product.price,
      quantity: 1,
      image:    product.imageUrl
    });
  }
  localStorage.setItem("cart", JSON.stringify(cart));
  if (typeof updateCartBadge === "function") updateCartBadge();
}
