import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

export default function RegisterPage() {
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    fullname: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.fullname || !formData.email || !formData.phone || !formData.password || !formData.confirm) {
      Swal.fire({
        icon: "warning",
        title: "Thiếu thông tin",
        text: "Vui lòng điền đầy đủ thông tin!",
        confirmButtonColor: "#28a745",
      });
      return;
    }

    if (formData.password !== formData.confirm) {
      Swal.fire({
        icon: "error",
        title: "Mật khẩu không khớp",
        text: "Mật khẩu xác nhận không trùng khớp!",
        confirmButtonColor: "#28a745",
      });
      return;
    }

    if (formData.password.length < 6) {
      Swal.fire({
        icon: "error",
        title: "Mật khẩu quá ngắn",
        text: "Mật khẩu phải có ít nhất 6 ký tự!",
        confirmButtonColor: "#28a745",
      });
      return;
    }

    setLoading(true);

    try {
      const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3001";
      
      const response = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: formData.fullname,
          email: formData.email,
          phone: formData.phone || null,
          password: formData.password,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        Swal.fire({
          icon: "success",
          title: "Đăng ký thành công!",
          text: "Vui lòng đăng nhập để tiếp tục.",
          confirmButtonColor: "#28a745",
        }).then(() => {
          navigate("/login");
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Đăng ký thất bại",
          text: result.message || result.data || "Email đã được sử dụng hoặc thông tin không hợp lệ!",
          confirmButtonColor: "#28a745",
        });
      }
    } catch (error) {
      console.error("Register error:", error);
      Swal.fire({
        icon: "error",
        title: "Lỗi",
        text: "Không thể kết nối đến server. Vui lòng thử lại!",
        confirmButtonColor: "#28a745",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <section className="auth-section">
        <div className="auth-box">
          <h2>Đăng ký tài khoản</h2>
          <form id="registerForm" onSubmit={handleSubmit}>
            <input
              type="text"
              id="fullname"
              placeholder="Họ và tên"
              value={formData.fullname}
              onChange={handleChange}
              required
            />
            <input
              type="email"
              id="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              required
            />
            <input
              type="tel"
              id="phone"
              placeholder="Số điện thoại"
              value={formData.phone}
              onChange={handleChange}
              required
            />
            <div className="password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                placeholder="Mật khẩu"
                value={formData.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="btn-toggle-password"
                onClick={() => setShowPassword(!showPassword)}
                data-for="password"
                aria-label="Hiện/ẩn mật khẩu"
                title="Hiện/ẩn mật khẩu"
              >
                <i className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"}`} aria-hidden="true"></i>
              </button>
            </div>
            <div className="password-wrap">
              <input
                type={showConfirm ? "text" : "password"}
                id="confirm"
                placeholder="Xác nhận mật khẩu"
                value={formData.confirm}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                className="btn-toggle-password"
                onClick={() => setShowConfirm(!showConfirm)}
                data-for="confirm"
                aria-label="Hiện/ẩn mật khẩu"
                title="Hiện/ẩn mật khẩu"
              >
                <i className={`fa-solid ${showConfirm ? "fa-eye-slash" : "fa-eye"}`} aria-hidden="true"></i>
              </button>
            </div>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? "Đang xử lý..." : "Đăng ký"}
            </button>
            <p className="switch">
              Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
            </p>
          </form>
        </div>
      </section>
    </>
  );
}
