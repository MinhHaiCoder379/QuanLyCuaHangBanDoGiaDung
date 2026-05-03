import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link } from "react-router-dom";
import { addToCart } from "../features/cart/cartSlice";
import { fetchProductsThunk } from "../features/products/productsSlice";
import { resolveProductImageUrl, productImagePlaceholderUrl } from "../utils/imageUrl";

const CATEGORY_DATA = [
  { id: 1, name: "Nồi cơm điện", image: "noi com dien.webp" },
  { id: 2, name: "Quạt điện", image: "quat.webp" },
  { id: 3, name: "Máy lọc nước", image: "may-loc-nuoc-kangaroo-kg11a16.jpg" },
  { id: 4, name: "Máy hút bụi", image: "may hut bui.jpg" },
];

export default function HomeContent() {
  const dispatch = useDispatch();
  const { items: products, loading } = useSelector((state) => state.products);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredProducts, setFilteredProducts] = useState([]);

  // Fetch products on mount
  useEffect(() => {
    console.log("🚀 HomeContent: Fetching products...");
    dispatch(fetchProductsThunk({ page: 1, pageSize: 50 }))
      .then((result) => {
        console.log("✅ HomeContent: Products fetched successfully", result);
      })
      .catch((error) => {
        console.error("❌ HomeContent: Failed to fetch products", error);
      });
  }, [dispatch]);

  // Update filtered products when products or search term changes
  useEffect(() => {
    console.log("🔄 HomeContent: Products changed", products);
    console.log("🔄 Total products:", products.length);
    
    if (!searchTerm.trim()) {
      const first6 = products.slice(0, 6);
      console.log("📦 Showing first 6 products:", first6);
      setFilteredProducts(first6);
    } else {
      const term = searchTerm.toLowerCase();
      const filtered = products.filter((p) => {
        const name = (p.Name ?? p.name ?? "").toLowerCase();
        const desc = (p.Description ?? p.description ?? "").toLowerCase();
        return name.includes(term) || desc.includes(term);
      });
      console.log("🔍 Filtered products:", filtered);
      setFilteredProducts(filtered);
    }
  }, [products, searchTerm]);

  const handleSearch = () => {
    // Search handled automatically by useEffect
  };

  const handleCategoryClick = (categoryId) => {
    const filtered = products.filter((p) => (p.CategoryId ?? p.categoryId) === categoryId);
    setFilteredProducts(filtered);
    document.getElementById("product-list")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleAddToCart = (product) => {
    dispatch(
        addToCart({
        product: {
          productId: product.ProductId ?? product.productId,
          name: product.Name ?? product.name,
          price: Number(product.Price ?? product.price),
          imageUrl: product.ImageUrl ?? product.imageUrl ?? "",
        },
        quantity: 1,
      })
    );
  };

  return (
    <main>
      {/* DANH MỤC */}
      <section className="category">
        <h2>Danh mục sản phẩm</h2>
        <div className="category-list">
          {CATEGORY_DATA.map((cat) => (
            <div
              key={cat.id}
              className="category-item"
              onClick={() => handleCategoryClick(cat.id)}
            >
              <img
                src={resolveProductImageUrl(cat.image)}
                alt={cat.name}
                onError={(e) => {
                  e.target.src = productImagePlaceholderUrl();
                }}
              />
              <p>{cat.name}</p>
            </div>
          ))}
        </div>
      </section>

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
            <button className="btn-search" onClick={handleSearch}>
              Tìm kiếm
            </button>
          </div>
        </div>
      </section>

      {/* SẢN PHẨM */}
      <section className="products">
        <div className="products-header">
          {searchTerm && (
            <button className="btn-view-all" onClick={() => setSearchTerm("")}>
              <i className="fa-solid fa-list"></i> Xem Tất Cả
            </button>
          )}
          <h2 id="products-title">
            {searchTerm ? `Kết quả tìm kiếm: "${searchTerm}"` : "Sản phẩm nổi bật"}
          </h2>
        </div>

        <div className="product-list" id="product-list">
          {loading ? (
            <div style={{ width: "100%", textAlign: "center", padding: "40px" }}>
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
              
              console.log("🖼️ Rendering product:", { id, name, price, imageUrl, rawProduct: product });
              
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
                    <p className="price-tag">{Number(price).toLocaleString("vi-VN")} đ</p>
                    <Link to={`/product/${id}`} className="btn">
                      Xem chi tiết
                    </Link>
                  </div>
                </div>
              );
            })
          ) : (
            <div style={{ width: "100%", textAlign: "center", padding: "40px" }}>
              <i
                className="fa-solid fa-box-open"
                style={{ fontSize: "48px", color: "#ccc" }}
              ></i>
              <p style={{ marginTop: "12px", color: "#666", fontSize: "18px" }}>
                Không tìm thấy sản phẩm nào!
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
