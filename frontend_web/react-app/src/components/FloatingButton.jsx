import { Link } from "react-router-dom";

export default function FloatingButton() {
  return (
    <Link to="/products" className="floating-btn">
      <i className="fa-solid fa-list"></i>
      <span>Xem tất cả</span>
    </Link>
  );
}
