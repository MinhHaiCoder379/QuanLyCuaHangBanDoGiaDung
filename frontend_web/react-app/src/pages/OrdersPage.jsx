import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { fetchOrdersThunk, cancelOrderThunk } from "../features/orders/ordersSlice";
import { resolveProductImageUrl, productImagePlaceholderUrl } from "../utils/imageUrl";
import Swal from "sweetalert2";

export default function OrdersPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: orders, loading, error } = useSelector((state) => state.orders);
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    if (!user) {
      Swal.fire({
        icon: "warning",
        title: "Vui lòng đăng nhập để xem đơn hàng!",
        confirmButtonColor: "#28a745",
      }).then(() => {
        navigate("/login");
      });
      return;
    }

    // Load orders
    dispatch(fetchOrdersThunk({ page: 1, pageSize: 50 }));
  }, [dispatch, user, navigate]);

  const formatPrice = (price) => {
    return Number(price).toLocaleString("vi-VN") + " đ";
  };

  const getStatusClass = (status) => {
    const statusMap = {
      "Đang xử lý": "status-processing",
      "Đã xác nhận": "status-confirmed",
      "Đang giao hàng": "status-shipping",
      "Đã giao hàng": "status-delivered",
      "Đã hủy": "status-cancelled",
    };
    return statusMap[status] || "status-processing";
  };

  const canCancelOrder = (order) => {
    return (
      order.status === "Đang xử lý" &&
      order.processingEndTime &&
      new Date() < new Date(order.processingEndTime)
    );
  };

  const handleCancelOrder = async (orderId) => {
    const confirm = await Swal.fire({
      icon: "question",
      title: "Hủy đơn hàng?",
      text: "Bạn có chắc muốn hủy đơn hàng này?",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#95a5a6",
      confirmButtonText: "Hủy đơn",
      cancelButtonText: "Giữ lại",
    });

    if (!confirm.isConfirmed) return;

    const result = await dispatch(cancelOrderThunk(orderId));

    if (result.type.endsWith("/fulfilled")) {
      Swal.fire({
        icon: "success",
        title: "Đã hủy đơn hàng!",
        timer: 1500,
        showConfirmButton: false,
      }).then(() => {
        dispatch(fetchOrdersThunk({ page: 1, pageSize: 50 }));
      });
    } else {
      Swal.fire({
        icon: "error",
        title: "Lỗi!",
        text: "Không thể hủy đơn hàng này.",
        confirmButtonColor: "#dc3545",
      });
    }
  };

  const handlePrintOrder = (orderId) => {
    const order = orders.find((o) => o.orderId === orderId);
    if (!order) return;

    const win = window.open("", "_blank");
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Đơn hàng - NhaXanh365</title>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            h2 { color: #28a745; }
          </style>
        </head>
        <body>
          <h2>NhaXanh365 - Đơn hàng</h2>
          <p><strong>Mã đơn:</strong> ${order.orderCode}</p>
          <p><strong>Tên:</strong> ${order.fullName}</p>
          <p><strong>SĐT:</strong> ${order.phone}</p>
          <p><strong>Địa chỉ:</strong> ${order.address}</p>
          <p><strong>Tổng tiền:</strong> ${formatPrice(order.totalAmount)}</p>
          <table>
            <thead>
              <tr><th>Sản phẩm</th><th>SL</th><th>Giá</th><th>Thành tiền</th></tr>
            </thead>
            <tbody>
              ${(order.items || [])
                .map(
                  (item) =>
                    `<tr>
                      <td>${item.productName}</td>
                      <td>${item.quantity}</td>
                      <td>${formatPrice(item.productPrice)}</td>
                      <td>${formatPrice(item.productPrice * item.quantity)}</td>
                    </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 300);
  };

  if (!user) {
    return null; // Will redirect in useEffect
  }

  if (loading) {
    return (
      <section className="orders-section">
        <div className="container">
          <h2>📦 Lịch sử đơn hàng</h2>
          <div style={{ textAlign: "center", padding: "40px" }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: "36px", color: "#28a745" }}></i>
            <p style={{ marginTop: "12px", color: "#666" }}>Đang tải đơn hàng...</p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="orders-section">
        <div className="container">
          <h2>📦 Lịch sử đơn hàng</h2>
          <div
            className="order-error-box"
            style={{
              textAlign: "center",
              padding: "48px 24px",
              background: "#fff8f8",
              border: "1px solid #f5c6cb",
              borderRadius: "12px",
              margin: "20px 0",
            }}
          >
            <i
              className="fa-solid fa-triangle-exclamation"
              style={{ fontSize: "48px", color: "#dc3545", display: "block", marginBottom: "16px" }}
            ></i>
            <p style={{ color: "#721c24", fontWeight: 600, marginBottom: "8px" }}>Không tải được đơn hàng</p>
            <p style={{ color: "#333", marginBottom: "20px" }}>{error}</p>
            <button
              type="button"
              onClick={() => dispatch(fetchOrdersThunk({ page: 1, pageSize: 50 }))}
              className="btn"
              style={{
                background: "#28a745",
                color: "#fff",
                border: "none",
                padding: "10px 24px",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              <i className="fa-solid fa-rotate-right"></i> Thử lại
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <section className="orders-section">
        <div className="container">
          <h2>📦 Lịch sử đơn hàng</h2>
          <div className="empty-orders">
            <p>Bạn chưa có đơn hàng nào!</p>
            <Link to="/" className="btn">
              Mua sắm ngay
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="orders-section">
      <div className="container">
        <h2>📦 Lịch sử đơn hàng</h2>
        <div id="orders-list">
          {orders.map((order) => {
            const createdAt = new Date(order.createdAt).toLocaleString("vi-VN");
            const statusClass = getStatusClass(order.status);
            const canCancel = canCancelOrder(order);

            return (
              <div key={order.orderId} className="order-card" data-order-id={order.orderId}>
                <div className="order-header">
                  <div>
                    <h3>Mã đơn: {order.orderCode}</h3>
                    <p>
                      <i className="fa-solid fa-calendar"></i> {createdAt}
                    </p>
                    <p>
                      <i className="fa-solid fa-user"></i> {order.fullName}
                    </p>
                    <p>
                      <i className="fa-solid fa-phone"></i> {order.phone}
                    </p>
                  </div>
                  <div className="order-status">
                    <span className={`status-badge ${statusClass}`}>{order.status}</span>
                    <p className="order-total">Tổng: {formatPrice(order.totalAmount)}</p>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px" }}>
                      <button
                        type="button"
                        onClick={() => handlePrintOrder(order.orderId)}
                        className="btn"
                        style={{ padding: "6px 12px", fontSize: "13px" }}
                      >
                        <i className="fa-solid fa-print"></i> In
                      </button>
                      {canCancel && (
                        <button
                          onClick={() => handleCancelOrder(order.orderId)}
                          className="btn-cancel-order"
                        >
                          <i className="fa-solid fa-times-circle"></i> Hủy đơn hàng
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="order-items-detail">
                  <h4>Sản phẩm:</h4>
                  {(order.items || []).map((item, idx) => (
                    <div key={idx} className="order-item-row">
                      <img
                        src={resolveProductImageUrl(item.imageUrl)}
                        alt={item.productName}
                        onError={(e) => {
                          e.target.src = productImagePlaceholderUrl();
                        }}
                      />
                      <div>
                        <p>
                          <strong>{item.productName}</strong>
                        </p>
                        <p>
                          {formatPrice(item.productPrice)} × {item.quantity}
                        </p>
                      </div>
                      <span>{formatPrice(item.productPrice * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="order-footer">
                  <p>
                    <i className="fa-solid fa-location-dot"></i> <strong>Địa chỉ:</strong> {order.address}
                  </p>
                  <p>
                    <i className="fa-solid fa-credit-card"></i> <strong>Thanh toán:</strong>{" "}
                    {order.paymentMethod === "cod"
                      ? "Thanh toán khi nhận hàng"
                      : "Chuyển khoản ngân hàng"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
