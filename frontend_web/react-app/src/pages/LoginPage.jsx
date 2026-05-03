import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { loginThunk } from "../features/auth/authSlice";
import Swal from "sweetalert2";

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading } = useSelector((state) => state.auth);
  
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotData, setForgotData] = useState({
    emailOrPhone: "",
    channel: "email",
  });

  // If already logged in, redirect to home
  if (user) return <Navigate to="/" replace />;

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email || !formData.password) {
      Swal.fire({
        icon: "warning",
        title: "Thiếu thông tin",
        text: "Vui lòng nhập đầy đủ thông tin!",
        confirmButtonColor: "#28a745",
      });
      return;
    }

    try {
      const result = await dispatch(loginThunk(formData));
      
      if (result.type.endsWith("/fulfilled")) {
        Swal.fire({
          icon: "success",
          title: "Đăng nhập thành công!",
          timer: 1500,
          showConfirmButton: false,
        }).then(() => {
          navigate("/");
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Đăng nhập thất bại",
          text: result.error?.message || "Email hoặc mật khẩu không đúng!",
          confirmButtonColor: "#28a745",
        });
      }
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Lỗi",
        text: "Có lỗi xảy ra. Vui lòng thử lại!",
        confirmButtonColor: "#28a745",
      });
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();

    if (!forgotData.emailOrPhone) {
      Swal.fire({
        icon: "warning",
        title: "Thiếu thông tin",
        text: "Vui lòng nhập email hoặc số điện thoại!",
        confirmButtonColor: "#28a745",
      });
      return;
    }

    // TODO: Implement forgot password API call
    Swal.fire({
      icon: "info",
      title: "Thông báo",
      text: "Tính năng này đang được phát triển!",
      confirmButtonColor: "#28a745",
    });
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <>
      <section className="auth-section">
        {!showForgotPassword ? (
          <div className="auth-box">
            <h2>Đăng nhập</h2>
            <form id="loginForm" onSubmit={handleSubmit}>
              <input
                type="email"
                id="email"
                placeholder="Email"
                value={formData.email}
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
                  onClick={togglePasswordVisibility}
                  aria-label="Hiện/ẩn mật khẩu"
                  title="Hiện/ẩn mật khẩu"
                >
                  <i className={`fa-solid ${showPassword ? "fa-eye-slash" : "fa-eye"}`} aria-hidden="true"></i>
                </button>
              </div>
              <p className="forgot-link">
                <Link to="#" id="linkForgotPassword" onClick={(e) => { e.preventDefault(); setShowForgotPassword(true); }}>
                  Quên mật khẩu?
                </Link>
              </p>
              <button type="submit" className="btn" disabled={loading}>
                {loading ? "Đang xử lý..." : "Đăng nhập"}
              </button>
              <p className="switch">
                Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
              </p>
            </form>
          </div>
        ) : (
          <div className="auth-box forgot-box">
            <h2>Quên mật khẩu</h2>
            <p className="forgot-desc">
              Nhập email hoặc số điện thoại đã đăng ký. Chúng tôi sẽ gửi mã kích hoạt qua Email hoặc SMS để bạn đặt
              lại mật khẩu.
            </p>
            <form id="forgotForm" onSubmit={handleForgotSubmit}>
              <input
                type="text"
                id="forgotEmailOrPhone"
                placeholder="Email hoặc số điện thoại"
                value={forgotData.emailOrPhone}
                onChange={(e) => setForgotData((prev) => ({ ...prev, emailOrPhone: e.target.value }))}
                required
              />
              <div className="channel-choices">
                <label>
                  <input
                    type="radio"
                    name="channel"
                    value="email"
                    checked={forgotData.channel === "email"}
                    onChange={(e) => setForgotData((prev) => ({ ...prev, channel: e.target.value }))}
                  />{" "}
                  Gửi qua Email
                </label>
                <label>
                  <input
                    type="radio"
                    name="channel"
                    value="sms"
                    checked={forgotData.channel === "sms"}
                    onChange={(e) => setForgotData((prev) => ({ ...prev, channel: e.target.value }))}
                  />{" "}
                  Gửi qua SMS
                </label>
              </div>
              <button type="submit" className="btn">
                Gửi mã kích hoạt
              </button>
              <p className="switch">
                <Link to="#" id="backToLogin" onClick={(e) => { e.preventDefault(); setShowForgotPassword(false); }}>
                  Quay lại đăng nhập
                </Link>
              </p>
            </form>
          </div>
        )}
      </section>
    </>
  );
}
