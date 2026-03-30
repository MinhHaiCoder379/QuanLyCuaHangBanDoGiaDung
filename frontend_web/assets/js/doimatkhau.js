// doimatkhau.js – Đổi mật khẩu (bắt buộc sau khi đăng nhập bằng mật khẩu tạm)
document.addEventListener("DOMContentLoaded", async function () {
  if (!Auth.isLoggedIn()) {
    window.location.href = "dangnhap.html";
    return;
  }
  var meRes = await ApiAuth.me();
  if (meRes && meRes.ok && meRes.data && !meRes.data.requiresPasswordChange) {
    var user = Auth.getUser();
    window.location.href = user && user.role === "admin" ? "admin.html" : "index.html";
    return;
  }

  // Nút hiện/ẩn mật khẩu
  document.querySelectorAll("#changePasswordForm .btn-toggle-password").forEach(function (btn, idx) {
    var inputs = document.querySelectorAll("#changePasswordForm .password-wrap input");
    var input = inputs[idx];
    if (!input) return;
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
  });

  var form = document.getElementById("changePasswordForm");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    var newPassword = document.getElementById("newPassword").value;
    var confirmPassword = document.getElementById("confirmPassword").value;

    if (newPassword.length < 6) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Mật khẩu mới phải có ít nhất 6 ký tự!", confirmButtonColor: "#dc3545" });
      return;
    }
    if (newPassword !== confirmPassword) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Xác nhận mật khẩu không khớp!", confirmButtonColor: "#dc3545" });
      return;
    }

    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Đang xử lý...";

    try {
      var res = await ApiAuth.changePassword(newPassword, null);

      if (res && res.ok) {
        Swal.fire({
          icon: "success",
          title: "Đổi mật khẩu thành công!",
          text: "Bạn có thể sử dụng trang web như bình thường.",
          confirmButtonColor: "#28a745"
        }).then(function () {
          var user = Auth.getUser();
          window.location.href = user && user.role === "admin" ? "admin.html" : "index.html";
        });
      } else {
        var msg = res && res.data ? (res.data.message || (typeof res.data === "string" ? res.data : "")) : "Đổi mật khẩu thất bại.";
        Swal.fire({ icon: "error", title: "Lỗi!", text: msg, confirmButtonColor: "#dc3545" });
      }
    } catch (err) {
      Swal.fire({ icon: "error", title: "Lỗi kết nối!", text: "Không thể kết nối đến server.", confirmButtonColor: "#dc3545" });
    } finally {
      btn.disabled = false;
      btn.textContent = "Đổi mật khẩu";
    }
  });
});
