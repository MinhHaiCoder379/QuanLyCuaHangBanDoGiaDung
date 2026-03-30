// register.js – Đăng ký qua API thật
document.addEventListener("DOMContentLoaded", function () {
  if (Auth.isLoggedIn()) {
    window.location.href = "index.html";
    return;
  }

  // Nút hiện/ẩn mật khẩu (trang đăng ký)
  document.querySelectorAll(".btn-toggle-password[data-for]").forEach(function (btn) {
    var id = btn.getAttribute("data-for");
    var input = document.getElementById(id);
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

  var form = document.getElementById("registerForm");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    var fullName = document.getElementById("fullname").value.trim();
    var email    = document.getElementById("email").value.trim();
    var phone    = document.getElementById("phone").value.trim();
    var password = document.getElementById("password").value;
    var confirm  = document.getElementById("confirm").value;

    if (!fullName || !email || !password || !confirm) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Vui lòng điền đầy đủ thông tin!", confirmButtonColor: "#dc3545" });
      return;
    }
    if (!phone) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Vui lòng nhập số điện thoại!", confirmButtonColor: "#dc3545" });
      return;
    }
    if (password.length < 6) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Mật khẩu phải có ít nhất 6 ký tự!", confirmButtonColor: "#dc3545" });
      return;
    }
    if (password !== confirm) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Mật khẩu xác nhận không khớp!", confirmButtonColor: "#dc3545" });
      return;
    }

    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Đang đăng ký...";

    try {
      var result = await ApiAuth.register(fullName, email, phone, password);

      if (!result || !result.ok) {
        var msg = result && result.status === 409
          ? "Email này đã được đăng ký!"
          : (result && result.data ? (typeof result.data === "string" ? result.data : result.data.message || result.data) : "Đăng ký thất bại!");
        Swal.fire({ icon: "error", title: "Lỗi!", text: msg, confirmButtonColor: "#dc3545" });
        return;
      }

      Swal.fire({
        icon: "success",
        title: "Đăng ký thành công!",
        text: "Vui lòng đăng nhập để tiếp tục.",
        confirmButtonColor: "#28a745"
      }).then(function () {
        window.location.href = "dangnhap.html";
      });

    } catch (err) {
      Swal.fire({ icon: "error", title: "Lỗi kết nối!", text: "Không thể kết nối đến server. Vui lòng thử lại.", confirmButtonColor: "#dc3545" });
    } finally {
      btn.disabled = false;
      btn.textContent = "Đăng ký";
    }
  });
});
