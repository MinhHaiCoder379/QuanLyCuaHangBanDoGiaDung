// datlaimatkhau.js – Đặt lại mật khẩu bằng mã kích hoạt (sau khi quên mật khẩu)
document.addEventListener("DOMContentLoaded", function () {
  var form = document.getElementById("resetPasswordForm");
  if (!form) return;

  // Hiện/ẩn mật khẩu
  function setupToggle(container) {
    var input = container && container.querySelector("input");
    var btn = container && container.querySelector(".btn-toggle-password");
    if (!btn || !input) return;
    btn.addEventListener("click", function () {
      var icon = btn.querySelector("i");
      if (input.type === "password") {
        input.type = "text";
        if (icon) { icon.classList.remove("fa-eye"); icon.classList.add("fa-eye-slash"); }
      } else {
        input.type = "password";
        if (icon) { icon.classList.remove("fa-eye-slash"); icon.classList.add("fa-eye"); }
      }
    });
  }
  document.querySelectorAll(".auth-box .password-wrap").forEach(setupToggle);

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var emailOrPhone = document.getElementById("resetEmailOrPhone").value.trim();
    var activationCode = document.getElementById("activationCode").value.trim();
    var newPassword = document.getElementById("resetNewPassword").value;
    var confirmPassword = document.getElementById("resetConfirmPassword").value;

    if (!emailOrPhone || !activationCode || !newPassword) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Vui lòng điền đầy đủ thông tin.", confirmButtonColor: "#dc3545" });
      return;
    }
    if (newPassword.length < 6) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Mật khẩu mới phải có ít nhất 6 ký tự.", confirmButtonColor: "#dc3545" });
      return;
    }
    if (newPassword !== confirmPassword) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Xác nhận mật khẩu không khớp.", confirmButtonColor: "#dc3545" });
      return;
    }

    var resultEl = document.getElementById("resetResult");
    resultEl.style.display = "none";
    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Đang xử lý...";

    try {
      var res = await ApiAuth.resetPasswordWithCode(emailOrPhone, activationCode, newPassword);
      if (res && res.ok && res.data) {
        Swal.fire({
          icon: "success",
          title: "Thành công!",
          text: res.data.message || "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.",
          confirmButtonColor: "#28a745"
        }).then(function () {
          window.location.href = "dangnhap.html";
        });
      } else {
        var msg = (res && res.data && (res.data.message || res.data)) || "Có lỗi xảy ra. Vui lòng thử lại.";
        Swal.fire({ icon: "error", title: "Lỗi!", text: msg, confirmButtonColor: "#dc3545" });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Lỗi kết nối!", text: "Không thể kết nối đến server. Vui lòng thử lại.", confirmButtonColor: "#dc3545" });
    } finally {
      btn.disabled = false;
      btn.textContent = "Đặt lại mật khẩu";
    }
  });
});
