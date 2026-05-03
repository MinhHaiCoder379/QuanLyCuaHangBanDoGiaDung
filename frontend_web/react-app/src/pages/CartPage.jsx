import { useSelector, useDispatch } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { removeFromCart, updateQuantity, clearCart } from "../features/cart/cartSlice";
import { resolveProductImageUrl, productImagePlaceholderUrl } from "../utils/imageUrl";
import Swal from "sweetalert2";

export default function CartPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const cartItems = useSelector((state) => state.cart.items);
  const user = useSelector((state) => state.auth.user);

  const formatPrice = (price) => {
    return Number(price).toLocaleString("vi-VN") + " đ";
  };

  const handleUpdateQty = (productId, currentQty, isIncrease) => {
    const newQty = isIncrease ? currentQty + 1 : currentQty - 1;
    if (newQty >= 1) {
      dispatch(updateQuantity({ productId, quantity: newQty }));
    }
  };

  const handleRemoveItem = (productId, productName) => {
    Swal.fire({
      title: "Xác nhận xóa",
      text: `Bạn có chắc muốn xóa "${productName}" khỏi giỏ hàng?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#28a745",
      cancelButtonColor: "#dc3545",
      confirmButtonText: "Xóa",
      cancelButtonText: "Hủy",
    }).then((result) => {
      if (result.isConfirmed) {
        dispatch(removeFromCart(productId));
        Swal.fire({
          icon: "success",
          title: "Đã xóa!",
          text: "Sản phẩm đã được xóa khỏi giỏ hàng.",
          confirmButtonColor: "#28a745",
          timer: 1500,
        });
      }
    });
  };

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + Number(item.price) * Number(item.quantity), 0);
  };

  const handleCheckout = () => {
    if (!user) {
      Swal.fire({
        icon: "warning",
        title: "Chưa đăng nhập",
        text: "Vui lòng đăng nhập để thanh toán!",
        confirmButtonColor: "#28a745",
      }).then(() => {
        navigate("/login");
      });
      return;
    }

    if (cartItems.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "Giỏ hàng trống",
        text: "Giỏ hàng của bạn đang trống!",
        confirmButtonColor: "#28a745",
      });
      return;
    }

    // TODO: Navigate to checkout page
    navigate("/checkout");
  };

  return (
    <section className="cart-section">
      <div className="container">
        <h2>🛒 Giỏ hàng của bạn</h2>
        <table className="cart-table" id="cartTable">
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>Tên sản phẩm</th>
              <th>Giá</th>
              <th>Số lượng</th>
              <th>Thành tiền</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="cartBody">
            {cartItems.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: "center", padding: "40px" }}>
                  <p>Giỏ hàng của bạn đang trống!</p>
                  <Link to="/" className="btn" style={{ display: "inline-block", marginTop: "15px" }}>
                    Mua sắm ngay
                  </Link>
                </td>
              </tr>
            ) : (
              cartItems.map((item) => {
                const thanhTien = Number(item.price) * Number(item.quantity);
                return (
                  <tr key={item.productId}>
                    <td>
                      <img
                        src={resolveProductImageUrl(item.imageUrl)}
                        alt={item.name}
                        onError={(e) => {
                          e.target.src = productImagePlaceholderUrl();
                        }}
                        style={{ backgroundColor: "#f0f0f0" }}
                      />
                    </td>
                    <td>{item.name}</td>
                    <td>{formatPrice(item.price)}</td>
                    <td>
                      <div className="qty-controls">
                        <button
                          type="button"
                          className="qty-btn minus"
                          onClick={() => handleUpdateQty(item.productId, item.quantity, false)}
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          className="qty"
                          readOnly
                        />
                        <button
                          type="button"
                          className="qty-btn plus"
                          onClick={() => handleUpdateQty(item.productId, item.quantity, true)}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="price-cell">{formatPrice(thanhTien)}</td>
                    <td>
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => handleRemoveItem(item.productId, item.name)}
                        title="Xóa"
                      >
                        <i className="fa-solid fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {cartItems.length > 0 && (
          <div className="cart-total">
            <h3>
              Tổng cộng: <span id="totalPrice">{formatPrice(calculateTotal())}</span>
            </h3>
            <button className="btn checkout" onClick={handleCheckout}>
              Thanh toán
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
