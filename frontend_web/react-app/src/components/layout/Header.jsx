import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../features/auth/authSlice";

export default function Header() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);
  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <header className="header">
      <div className="container row">
        <Link className="brand" to="/">
          NhaXanh365
        </Link>
        <nav className="row nav">
          <Link to="/products">San pham</Link>
          <Link to="/cart">Gio hang ({cartCount})</Link>
          <Link to="/orders">Don hang</Link>
          {user ? (
            <>
              <span className="user">Xin chao, {user.fullName}</span>
              <button type="button" className="btn-outline" onClick={() => dispatch(logout())}>
                Dang xuat
              </button>
            </>
          ) : (
            <Link to="/login">Dang nhap</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
