import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { resolveProductImageUrl, productImagePlaceholderUrl } from "../utils/imageUrl";

const CATEGORY_FILTERS = [
  { id: null, name: "Tất cả" },
  { id: 1, name: "Nồi cơm điện" },
  { id: 2, name: "Quạt điện" },
  { id: 3, name: "Máy lọc nước" },
  { id: 4, name: "Máy hút bụi" },
];

export default function ProductsPage() {
  const [allProducts, setAllProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategoryId, setActiveCategoryId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDropdown, setShowDropdown] = useState(false);

  // Load products from API
  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
        
        console.log("🚀 ProductsPage: Fetching from", `${API_BASE}/api/products`);
        
        const response = await fetch(`${API_BASE}/api/products`, {
          headers: {
            "Content-Type": "application/json",
          },
        });
        
        console.log("📡 ProductsPage: Response status:", response.status);
        
        if (response.ok) {
          const result = await response.json();
          console.log("📦 ProductsPage: Raw result:", result);
          
          // Handle different response formats (API: { data: { items, pagination } })
          let products = [];

          if (result?.data?.items && Array.isArray(result.data.items)) {
            products = result.data.items;
            console.log("✅ Extracted from result.data.items");
          } else if (result?.data?.data && Array.isArray(result.data.data)) {
            products = result.data.data;
            console.log("✅ Extracted from result.data.data");
          } else if (Array.isArray(result?.data)) {
            products = result.data;
            console.log("✅ Extracted from result.data (array)");
          } else if (Array.isArray(result)) {
            products = result;
            console.log("✅ Extracted from result (array)");
          } else {
            products = [];
            console.log("⚠️ Could not extract products, unknown format");
          }
          
          console.log("🎯 ProductsPage: Final products array:", products);
          console.log("🎯 Product count:", products.length);
          
          setAllProducts(Array.isArray(products) ? products : []);
        } else {
          console.error("❌ ProductsPage: Response not OK:", response.status);
          setAllProducts([]);
        }
      } catch (error) {
        console.error("❌ ProductsPage: Failed to load products:", error);
        setAllProducts([]);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  // Filter products when search or category changes
  useEffect(() => {
    let filtered = allProducts;

    // Filter by category (backend uses CategoryId)
    if (activeCategoryId !== null) {
      filtered = filtered.filter((p) => {
        const cid = p.CategoryId ?? p.categoryId;
        return cid === activeCategoryId;
      });
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((p) => {
        const name = (p.Name ?? p.name ?? "").toLowerCase();
        const desc = (p.Description ?? p.description ?? "").toLowerCase();
        return name.includes(term) || desc.includes(term);
      });
    }

    setFilteredProducts(filtered);
  }, [allProducts, activeCategoryId, searchTerm]);

  const handleSearch = () => {
    // Search is handled by useEffect
  };

  const handleCategoryClick = (categoryId) => {
    setActiveCategoryId(categoryId);
    setShowDropdown(false);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setActiveCategoryId(null);
  };

  const formatPrice = (price) => {
    return Number(price).toLocaleString("vi-VN") + " đ";
  };

  return (
    <>
      {/* TÌM KIẾM */}
      <section className="search-section">
        <div className="container">
          <div className="search-box">
            <i className="fa-solid fa-search"></i>
            <input
              type="text"
              id="search-input"
              placeholder="Tìm kiếm sản phẩm..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
            />
            <button id="search-btn" className="btn-search" onClick={handleSearch}>
              Tìm kiếm
            </button>
          </div>

          {/* FILTER BY CATEGORY */}
          <div className="category-filters">
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat.id || "all"}
                className={`filter-btn ${activeCategoryId === cat.id ? "active" : ""}`}
                onClick={() => handleCategoryClick(cat.id)}
              >
                {cat.name}
              </button>
            ))}
            <div className="filter-btn-wrapper">
              <button
                className={`filter-btn-more ${showDropdown ? "active" : ""}`}
                id="more-categories-btn"
                title="Xem thêm danh mục"
                onClick={() => setShowDropdown(!showDropdown)}
              >
                <i className="fa-solid fa-chevron-down"></i>
              </button>
              {showDropdown && (
                <div className="category-dropdown show" id="category-dropdown">
                  <div className="dropdown-content">
                    <button className="dropdown-item" onClick={() => handleCategoryClick(5)}>
                      <i className="fa-solid fa-snowflake"></i> Tủ Lạnh
                    </button>
                    <button className="dropdown-item" onClick={() => handleCategoryClick(6)}>
                      <i className="fa-solid fa-tshirt"></i> Máy Giặt
                    </button>
                    <button className="dropdown-item" onClick={() => handleCategoryClick(7)}>
                      <i className="fa-solid fa-wind"></i> Điều Hòa
                    </button>
                    <button className="dropdown-item" onClick={() => handleCategoryClick(8)}>
                      <i className="fa-solid fa-tv"></i> TiVi
                    </button>
                    <button className="dropdown-item" onClick={() => handleCategoryClick(9)}>
                      <i className="fa-solid fa-blender"></i> Máy Xay Sinh Tố
                    </button>
                    <button className="dropdown-item" onClick={() => handleCategoryClick(10)}>
                      <i className="fa-solid fa-fire-burner"></i> Bếp Từ
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* TẤT CẢ SẢN PHẨM */}
      <section className="products">
        <div className="products-header">
          <h2>Tất cả sản phẩm</h2>
          <p id="product-count" className="product-count">
            {loading ? "Đang tải..." : `Tìm thấy ${filteredProducts.length} sản phẩm`}
          </p>
        </div>
        <div className="product-list" id="product-list">
          {loading ? (
            <div style={{ width: "100%", textAlign: "center", padding: "60px" }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: "40px", color: "#28a745" }}></i>
              <p style={{ marginTop: "12px", color: "#666" }}>Đang tải sản phẩm...</p>
            </div>
          ) : filteredProducts.length > 0 ? (
            filteredProducts.map((product) => {
              // Backend returns PascalCase: ProductId, Name, Price, ImageUrl
              const id = product.ProductId || product.productId || product.id;
              const name = product.Name || product.name || "Sản phẩm";
              const price = product.Price || product.price || 0;
              const imageUrl = product.ImageUrl || product.imageUrl || product.image || "";
              
              return (
                <div key={id} className="product-card">
                  <img
                    src={resolveProductImageUrl(imageUrl)}
                    alt={name}
                    loading="lazy"
                    onError={(e) => {
                      e.target.src = productImagePlaceholderUrl();
                    }}
                  />
                  <div className="info">
                    <h4>{name}</h4>
                    <p className="price-tag">{formatPrice(price)}</p>
                    <Link to={`/product/${id}`} className="btn">
                      Xem chi tiết
                    </Link>
                  </div>
                </div>
              );
            })
          ) : (
            <div style={{ width: "100%", textAlign: "center", padding: "60px" }}>
              <i
                className="fa-solid fa-box-open"
                style={{ fontSize: "64px", color: "#ccc", marginBottom: "20px" }}
              ></i>
              <p style={{ color: "#666", fontSize: "18px" }}>Không tìm thấy sản phẩm nào!</p>
              <button onClick={clearFilters} className="btn" style={{ marginTop: "15px" }}>
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
