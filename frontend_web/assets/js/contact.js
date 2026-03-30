// contact.js – Gửi liên hệ qua API thật
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contactForm");
  if (!form) return;

  // Nếu đã đăng nhập thì tự điền thông tin
  const user = Auth.getUser();
  if (user) {
    const nameInput  = document.getElementById("contact-name");
    const emailInput = document.getElementById("contact-email");
    if (nameInput  && user.fullName) nameInput.value  = user.fullName;
    if (emailInput && user.email)    emailInput.value = user.email;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name    = document.getElementById("contact-name").value.trim();
    const email   = document.getElementById("contact-email").value.trim();
    const phone   = document.getElementById("contact-phone")?.value.trim() || "";
    const message = document.getElementById("contact-message").value.trim();

    if (!name || !email || !message) {
      Swal.fire({ icon: "error", title: "Lỗi!", text: "Vui lòng điền đầy đủ thông tin!", confirmButtonColor: "#dc3545" });
      return;
    }

    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Đang gửi...";

    try {
      const res = await ApiFeedbacks.create(name, email, phone, message);

      if (res?.ok) {
        Swal.fire({
          icon: "success",
          title: "Gửi thành công!",
          text: "Cảm ơn bạn đã liên hệ. Chúng tôi sẽ phản hồi sớm nhất!",
          confirmButtonColor: "#28a745"
        }).then(() => form.reset());
      } else {
        Swal.fire({ icon: "error", title: "Lỗi!", text: "Không thể gửi tin nhắn. Vui lòng thử lại.", confirmButtonColor: "#dc3545" });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Lỗi kết nối!", text: "Không thể kết nối server.", confirmButtonColor: "#dc3545" });
    } finally {
      btn.disabled = false;
      btn.textContent = "Gửi liên hệ";
    }
  });
});
