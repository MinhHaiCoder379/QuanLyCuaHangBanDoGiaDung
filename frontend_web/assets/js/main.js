// main.js – Trang chủ: banner, danh mục, sản phẩm nổi bật
window.addEventListener("DOMContentLoaded", async () => {
  const container  = document.getElementById("product-list");
  const titleEl    = document.getElementById("products-title");
  const viewAllBtn = document.getElementById("view-all-btn");

  let allProducts  = [];
  let allCategories = [];

  // ── Hiển thị loading ──────────────────────────────────────────
  if (container) container.innerHTML = `
    <div style="width:100%;text-align:center;padding:40px">
      <i class="fa-solid fa-spinner fa-spin" style="font-size:40px;color:#28a745"></i>
      <p style="margin-top:12px;color:#666">Đang tải sản phẩm...</p>
    </div>`;

  // ── Tải dữ liệu ──────────────────────────────────────────────
  const [prodRes, catRes] = await Promise.all([
    ApiProducts.getAll(),
    ApiCategories.getAll()
  ]);

  if (prodRes?.ok) allProducts   = prodRes.data   || [];
  if (catRes?.ok)  allCategories = catRes.data     || [];

  // ── Render danh mục (4 mục đầu) ──────────────────────────────
  const categoryList = document.querySelector(".category-list");
  if (categoryList && allCategories.length) {
    const top4 = allCategories.slice(0, 4);
    const icons = {
      "Nồi cơm điện": "assets/images/noi com dien.webp",
      "Quạt điện":    "assets/images/quat.webp",
      "Máy lọc nước": "assets/images/may-loc-nuoc-kangaroo-kg11a16.jpg",
      "Máy hút bụi":  "assets/images/may hut bui.jpg",
    };

    categoryList.innerHTML = top4.map(cat => {
      const img = icons[cat.name] || "assets/images/icon nha xanh.png";
      return `
        <div class="category-item" data-category-id="${cat.categoryId}">
          <img src="${img}" alt="${cat.name}" onerror="this.src='assets/images/icon nha xanh.png'">
          <p>${cat.name}</p>
        </div>`;
    }).join("");

    // Click danh mục → lọc sản phẩm
    categoryList.querySelectorAll(".category-item").forEach(item => {
      item.addEventListener("click", () => {
        const catId   = parseInt(item.dataset.categoryId);
        const catName = item.querySelector("p").textContent;
        const filtered = allProducts.filter(p => p.categoryId === catId);
        renderProducts(filtered);
        if (titleEl) titleEl.textContent = catName;
        if (viewAllBtn) viewAllBtn.style.display = "inline-block";
        document.getElementById("product-list").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  // ── Render tất cả sản phẩm ───────────────────────────────────
  renderProducts(allProducts);

  // ── Nút Xem Tất Cả ───────────────────────────────────────────
  if (viewAllBtn) {
    viewAllBtn.addEventListener("click", () => {
      renderProducts(allProducts);
      if (titleEl) titleEl.textContent = "Sản phẩm nổi bật";
      viewAllBtn.style.display = "none";
    });
  }

  // ── Tìm kiếm ─────────────────────────────────────────────────
  const searchInput = document.getElementById("search-input");
  const searchBtn   = document.getElementById("search-btn");

  function doSearch() {
    const term = (searchInput?.value || "").toLowerCase().trim();
    if (!term) { renderProducts(allProducts); return; }
    const filtered = allProducts.filter(p =>
      p.name.toLowerCase().includes(term) ||
      (p.description && p.description.toLowerCase().includes(term))
    );
    renderProducts(filtered);
    document.getElementById("product-list")?.scrollIntoView({ behavior: "smooth" });
  }

  searchBtn?.addEventListener("click", doSearch);
  searchInput?.addEventListener("keypress", e => { if (e.key === "Enter") doSearch(); });
  searchInput?.addEventListener("input", e => { if (!e.target.value) renderProducts(allProducts); });
});

// ─── Render danh sách sản phẩm ────────────────────────────────
function renderProducts(list) {
  const container = document.getElementById("product-list");
  if (!container) return;
  
  if (!list || list.length === 0) {
    container.innerHTML = `
      <div style="width:100%;text-align:center;padding:40px">
        <i class="fa-solid fa-box-open" style="font-size:48px;color:#ccc"></i>
        <p style="margin-top:12px;color:#666;font-size:18px">Không tìm thấy sản phẩm nào!</p>
      </div>`;
    return;
  }
  
  container.innerHTML = list.map(p => `
      <div class="product-card">
      <img src="${getImageUrl(p.imageUrl)}" alt="${p.name}" loading="lazy"
           onerror="this.src='assets/images/icon nha xanh.png'">
        <div class="info">
          <h4>${p.name}</h4>
          <p class="price-tag">${formatPrice(p.price)}</p>
        <a href="chitiet.html?id=${p.productId}" class="btn">Xem chi tiết</a>
      </div>
    </div>`).join("");
}
