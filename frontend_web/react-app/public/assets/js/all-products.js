// all-products.js – Trang tất cả sản phẩm với filter + search
let _allProducts   = [];
let _allCategories = [];
let _activeCatId   = null;

window.addEventListener("DOMContentLoaded", async () => {
  showLoading();

  const [prodRes, catRes] = await Promise.all([
    ApiProducts.getAll(),
    ApiCategories.getAll()
  ]);

  _allProducts   = prodRes?.ok   ? (prodRes.data   || []) : [];
  _allCategories = catRes?.ok    ? (catRes.data     || []) : [];

  buildCategoryFilters();
  filterAndRender();
});

// ── Loading ────────────────────────────────────────────────────
function showLoading() {
  const container = document.getElementById("product-list");
  const countEl   = document.getElementById("product-count");
  if (container) container.innerHTML = `
    <div style="width:100%;text-align:center;padding:60px">
      <i class="fa-solid fa-spinner fa-spin" style="font-size:40px;color:#28a745"></i>
      <p style="margin-top:12px;color:#666">Đang tải sản phẩm...</p>
    </div>`;
  if (countEl) countEl.textContent = "Đang tải...";
}

// ── Tạo nút filter danh mục ───────────────────────────────────
function buildCategoryFilters() {
  const filtersWrap = document.querySelector(".category-filters");
  if (!filtersWrap || !_allCategories.length) return;

  // Giữ lại nút "Tất cả"
  filtersWrap.innerHTML = `
    <button class="filter-btn active" data-category-id="">Tất cả</button>
    ${_allCategories.map(c =>
      `<button class="filter-btn" data-category-id="${c.categoryId}">${c.name}</button>`
    ).join("")}`;

  filtersWrap.querySelectorAll(".filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      filtersWrap.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      _activeCatId = btn.dataset.categoryId ? parseInt(btn.dataset.categoryId) : null;
      filterAndRender();
    });
  });
}

// ── Tìm kiếm ─────────────────────────────────────────────────
const searchBtn   = document.getElementById("search-btn");
const searchInput = document.getElementById("search-input");
searchBtn?.addEventListener("click", filterAndRender);
searchInput?.addEventListener("keypress", e => { if (e.key === "Enter") filterAndRender(); });
searchInput?.addEventListener("input", e => { if (!e.target.value) filterAndRender(); });

// ── Lọc + Render ──────────────────────────────────────────────
function filterAndRender() {
  const term = (searchInput?.value || "").toLowerCase().trim();
  let list = _allProducts;

  if (_activeCatId) {
    list = list.filter(p => p.categoryId === _activeCatId);
  }
  if (term) {
    list = list.filter(p =>
      p.name.toLowerCase().includes(term) ||
      (p.description && p.description.toLowerCase().includes(term))
    );
  }

  renderAllProducts(list);
}

function clearFilters() {
  if (searchInput) searchInput.value = "";
  _activeCatId = null;
  document.querySelectorAll(".filter-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.categoryId === "");
  });
  filterAndRender();
}

function renderAllProducts(list) {
  const container = document.getElementById("product-list");
  const countEl   = document.getElementById("product-count");

  if (countEl) countEl.textContent = `Tìm thấy ${list.length} sản phẩm`;
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div style="width:100%;text-align:center;padding:60px">
        <i class="fa-solid fa-box-open" style="font-size:64px;color:#ccc;margin-bottom:20px"></i>
        <p style="color:#666;font-size:18px">Không tìm thấy sản phẩm nào!</p>
        <button onclick="clearFilters()" class="btn" style="margin-top:15px">Xóa bộ lọc</button>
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
