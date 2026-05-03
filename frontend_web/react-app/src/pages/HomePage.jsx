import { Link } from "react-router-dom";

export default function HomePage() {
  return (
    <section className="container">
      <h1>Refactored React Frontend</h1>
      <p>Frontend has been migrated to React with clean architecture, API service layer, and Redux Toolkit.</p>
      <div className="row">
        <Link className="btn" to="/products">
          Xem san pham
        </Link>
        <Link className="btn-outline" to="/orders">
          Don hang cua toi
        </Link>
      </div>
    </section>
  );
}
