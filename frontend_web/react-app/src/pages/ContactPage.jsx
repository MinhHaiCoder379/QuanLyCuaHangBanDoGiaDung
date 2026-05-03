import { useState } from "react";
import Swal from "sweetalert2";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const handleChange = (e) => {
    const { id, value } = e.target;
    const fieldName = id.replace("contact-", "");
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate
    if (!formData.name || !formData.email || !formData.message) {
      Swal.fire({
        icon: "warning",
        title: "Thiếu thông tin",
        text: "Vui lòng điền đầy đủ thông tin!",
        confirmButtonColor: "#28a745",
      });
      return;
    }

    // TODO: Call API to submit feedback
    // For now, just show success message
    try {
      // Simulating API call - Replace with actual API call
      // await apiFeedbacks.create(formData.name, formData.email, formData.phone, formData.message);

      Swal.fire({
        icon: "success",
        title: "Gửi thành công!",
        text: "Cảm ơn bạn đã gửi phản hồi. Chúng tôi sẽ liên hệ với bạn sớm nhất!",
        confirmButtonColor: "#28a745",
      });

      // Reset form
      setFormData({
        name: "",
        email: "",
        phone: "",
        message: "",
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Lỗi",
        text: "Có lỗi xảy ra. Vui lòng thử lại sau!",
        confirmButtonColor: "#28a745",
      });
    }
  };

  return (
    <section className="contact-section">
      <div className="container">
        <h2>Liên hệ với chúng tôi</h2>
        <div className="contact-content">
          <h3 style={{ color: "#28a745", marginBottom: "20px" }}>Gửi phản hồi</h3>
          <form id="contactForm" className="contact-form" onSubmit={handleSubmit}>
            <input
              type="text"
              id="contact-name"
              placeholder="Họ và tên"
              value={formData.name}
              onChange={handleChange}
              required
            />
            <input
              type="email"
              id="contact-email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              required
            />
            <input
              type="tel"
              id="contact-phone"
              placeholder="Số điện thoại"
              value={formData.phone}
              onChange={handleChange}
            />
            <textarea
              id="contact-message"
              placeholder="Nội dung phản hồi"
              rows="5"
              value={formData.message}
              onChange={handleChange}
              required
            />
            <button type="submit" className="btn">
              Gửi phản hồi
            </button>
          </form>

          <div className="contact-info">
            <h3 style={{ color: "#28a745", marginBottom: "20px" }}>Thông tin liên hệ</h3>
            <p>
              <i className="fa-solid fa-phone"></i> <strong>Hotline:</strong> 1900 1234 5678
            </p>
            <p>
              <i className="fa-solid fa-envelope"></i> <strong>Email:</strong> support@nhaxanh365.vn
            </p>
            <p>
              <i className="fa-solid fa-location-dot"></i> <strong>Địa chỉ:</strong> , Quận XYZ, TP.Hồ Chí
              Minh
            </p>
            <p>
              <i className="fa-solid fa-clock"></i> <strong>Giờ làm việc:</strong> 8:00 - 22:00 (Thứ 2 -
              Chủ nhật)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
