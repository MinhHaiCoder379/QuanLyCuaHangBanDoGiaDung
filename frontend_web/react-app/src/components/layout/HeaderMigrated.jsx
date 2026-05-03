import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "../../features/auth/authSlice";

export default function HeaderMigrated() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="header">
      <div className="container">
        <Link to="/" className="logo">
          <i className="fa-solid fa-leaf"></i>
          <span className="brand">NhaXanh365</span>
        </Link>
        <nav className="menu">
          <Link to="/">
            <i className="fa-solid fa-home"></i> Trang chủ
          </Link>
          <Link to="/about">
            <i className="fa-solid fa-info-circle"></i> Giới thiệu
          </Link>
          <Link to="/cart" className="cart-link">
            <i className="fa-solid fa-cart-shopping"></i> Giỏ hàng
            <span className="cart-badge" style={{ display: cartCount > 0 ? 'inline-flex' : 'none' }}>{cartCount}</span>
          </Link>
          <Link to="/orders">
            <i className="fa-solid fa-receipt"></i> Đơn hàng
          </Link>
          <Link to="/contact">
            <i className="fa-solid fa-phone"></i> Liên hệ
          </Link>
          {user ? (
            <span id="user-info">
              <Link to="#" onClick={(e) => { e.preventDefault(); dispatch(logout()); }}>
                <i className="fa-solid fa-sign-out-alt"></i> Đăng xuất ({user.fullName})
              </Link>
            </span>
          ) : (
            <span id="user-info">
              <Link to="/login">
                <i className="fa-solid fa-sign-in-alt"></i> Đăng nhập
              </Link>
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
