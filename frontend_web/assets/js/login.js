// login.js – Đăng nhập qua API thật
document.addEventListener("DOMContentLoaded", function () {
  if (Auth.isLoggedIn()) {
    window.location.href = Auth.isAdmin() ? "admin.html" : "index.html";
    return;
  }

  // Nút hiện/ẩn mật khẩu
  var passwordInput = document.getElementById("password");
  var toggleBtn = document.querySelector(".auth-box .btn-toggle-password");
  if (toggleBtn && passwordInput) {
    toggleBtn.addEventListener("click", function () {
      var icon = toggleBtn.querySelector("i");
      if (passwordInput.type === "password") {
        passwordInput.type = "text";
        if (icon) { icon.classList.remove("fa-eye"); icon.classList.add("fa-eye-slash"); }
      } else {
        passwordInput.type = "password";
        if (icon) { icon.classList.remove("fa-eye-slash"); icon.classList.add("fa-eye"); }
      }
    });
  }

  // Quên mật khẩu: hiện/ẩn form
  var linkForgot = document.getElementById("linkForgotPassword");
  var backToLogin = document.getElementById("backToLogin");
  var loginBox = document.querySelector(".auth-box:not(.forgot-box)");
  var forgotBox = document.getElementById("forgotPasswordBox");
  if (linkForgot && forgotBox && loginBox) {
    linkForgot.addEventListener("click", function (e) {
      e.preventDefault();
      loginBox.style.display = "none";
      forgotBox.style.display = "block";
      document.getElementById("forgotResult").style.display = "none";
    });
  }
  if (backToLogin && forgotBox && loginBox) {
    backToLogin.addEventListener("click", function (e) {
      e.preventDefault();
      forgotBox.style.display = "none";
      loginBox.style.display = "block";
    });
  }

  // Gửi form quên mật khẩu
  var forgotForm = document.getElementById("forgotForm");
  if (forgotForm) {
    forgotForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      var emailOrPhone = document.getElementById("forgotEmailOrPhone").value.trim();
      var channel = document.querySelector("input[name=channel]:checked");
      channel = channel ? channel.value : "email";
      var resultEl = document.getElementById("forgotResult");
      resultEl.style.display = "block";
      resultEl.className = "forgot-result";
      resultEl.innerHTML = "<span>Đang xử lý...</span>";

      var res = await ApiAuth.forgotPassword(emailOrPhone, channel);
      if (res && res.ok && res.data) {
        var msg = res.data.message || "Mã kích hoạt đã gửi. Vui lòng kiểm tra " + (channel === "email" ? "email" : "SMS") + " và dùng mã để đặt lại mật khẩu.";
        resultEl.className = "forgot-result success";
        resultEl.innerHTML = msg + ' <a href="datlaimatkhau.html">Đặt lại mật khẩu</a>';
      } else {
        resultEl.className = "forgot-result error";
        resultEl.textContent = (res && res.data && (res.data.message || res.data)) || "Có lỗi xảy ra. Thử lại sau.";
      }
    });
  }

  var form = document.getElementById("loginForm");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    var email = document.getElementById("email").value.trim();
    var password = document.getElementById("password").value;

    if (!email || !password) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Vui lòng điền đầy đủ thông tin!", confirmButtonColor: "#dc3545" });
      return;
    }

    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Đang đăng nhập...";

    try {
      var result = await ApiAuth.login(email, password);

      if (!result || !result.ok) {
        var msg = result && result.data ? (typeof result.data === "string" ? result.data : result.data.message || result.data) : "Email hoặc mật khẩu không đúng!";
        Swal.fire({ icon: "error", title: "Đăng nhập thất bại!", text: msg, confirmButtonColor: "#dc3545" });
        return;
      }

      var data = result.data;
      var token = data.token;
      var userId = data.userId;
      var fullName = data.fullName;
      var role = data.role;
      var requiresPasswordChange = data.requiresPasswordChange;

      Auth.setToken(token);
      Auth.setUser({ userId: userId, fullName: fullName, email: email.toLowerCase(), role: role });

      if (requiresPasswordChange) {
        Swal.fire({
          icon: "info",
          title: "Đổi mật khẩu",
          text: "Bạn đang dùng mật khẩu tạm. Vui lòng đặt mật khẩu mới.",
          confirmButtonColor: "#28a745"
        }).then(function () {
          window.location.href = "doimatkhau.html";
        });
        return;
      }

      Swal.fire({
        icon: "success",
        title: "Đăng nhập thành công!",
        text: "Xin chào " + fullName + "!",
        confirmButtonColor: "#28a745",
        timer: 1500,
        showConfirmButton: false
      }).then(function () {
        window.location.href = role === "admin" ? "admin.html" : "index.html";
      });

    } catch (err) {
      Swal.fire({ icon: "error", title: "Lỗi kết nối!", text: "Không thể kết nối đến server. Vui lòng thử lại.", confirmButtonColor: "#dc3545" });
    } finally {
      btn.disabled = false;
      btn.textContent = "Đăng nhập";
    }
  });
});
