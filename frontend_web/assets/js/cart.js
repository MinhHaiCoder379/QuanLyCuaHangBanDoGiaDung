let cart = JSON.parse(localStorage.getItem("cart")) || [];

function formatPrice(num) {
  return num.toLocaleString("vi-VN") + " đ";
}

function renderCart() {
  const tbody = document.getElementById("cartBody");
  const totalElement = document.getElementById("totalPrice");

  // Lấy lại cart từ localStorage để đảm bảo dữ liệu mới nhất
  cart = JSON.parse(localStorage.getItem("cart")) || [];
  
  tbody.innerHTML = "";
  let total = 0;

  cart.forEach((item, index) => {
    const thanhTien = item.price * item.quantity;
    total += thanhTien;

    const imagePath = item.image 
      ? (item.image.startsWith('data:image/') ? item.image : `assets/images/${item.image}`)
      : 'assets/images/icon nha xanh.png';
    tbody.innerHTML += `
      <tr>
        <td><img src="${imagePath}" alt="${item.name}" 
                 onerror="this.onerror=null; this.src='assets/images/icon nha xanh.png';"
                 style="background-color: #f0f0f0;"></td>
        <td>${item.name}</td>
        <td>${formatPrice(item.price)}</td>
        <td>
          <div class="qty-controls">
            <button type="button" class="qty-btn minus" onclick="updateQty(${index}, false)" data-index="${index}">-</button>
            <input type="number" min="1" value="${item.quantity}" class="qty" data-index="${index}" readonly>
            <button type="button" class="qty-btn plus" onclick="updateQty(${index}, true)" data-index="${index}">+</button>
          </div>
        </td>
        <td class="price-cell">${formatPrice(thanhTien)}</td>
        <td><button type="button" class="remove-btn" onclick="removeItem(${index})" data-index="${index}" title="Xóa"><i class="fa-solid fa-trash"></i></button></td>
      </tr>
    `;
  });

  // Cập nhật tổng tiền
  if (totalElement) {
    totalElement.textContent = formatPrice(total);
  }
  
  // Lưu cart đã cập nhật vào localStorage
  localStorage.setItem("cart", JSON.stringify(cart));
  
  // Cập nhật badge giỏ hàng nếu có
  if (typeof updateCartBadge === 'function') {
    updateCartBadge();
  }
}

// Hàm cập nhật số lượng - được gọi từ onclick
function updateQty(index, isIncrease) {
  // Lấy lại cart mới nhất từ localStorage
  cart = JSON.parse(localStorage.getItem("cart")) || [];
  
  if (index < 0 || index >= cart.length) {
    console.error("Invalid index:", index);
    return false;
  }
  
  if (isIncrease) {
    cart[index].quantity += 1;
  } else {
    if (cart[index].quantity > 1) {
      cart[index].quantity -= 1;
    } else {
      return false; // Không cho giảm xuống dưới 1
    }
  }
  
  // Lưu và render lại
  localStorage.setItem("cart", JSON.stringify(cart));
  renderCart();
  return true;
}

// Hàm xóa sản phẩm
function removeItem(index) {
  if (confirm("Bạn có chắc muốn xóa sản phẩm này?")) {
    cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart.splice(index, 1);
    localStorage.setItem("cart", JSON.stringify(cart));
    
    if (cart.length === 0) {
      document.getElementById("cartBody").innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 40px;">
            <p>Giỏ hàng của bạn đang trống!</p>
            <a href="index.html" class="btn" style="display: inline-block; margin-top: 15px;">Mua sắm ngay</a>
          </td>
        </tr>
      `;
      const cartTotalDiv = document.querySelector(".cart-total");
      if (cartTotalDiv) {
        cartTotalDiv.style.display = "none";
      }
    } else {
      renderCart();
    }
    
    // Cập nhật badge giỏ hàng
    if (typeof updateCartBadge === 'function') {
      updateCartBadge();
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  cart = JSON.parse(localStorage.getItem("cart")) || [];
  
  if (cart.length === 0) {
    document.getElementById("cartBody").innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 40px;">
          <p>Giỏ hàng của bạn đang trống!</p>
          <a href="index.html" class="btn" style="display: inline-block; margin-top: 15px;">Mua sắm ngay</a>
        </td>
      </tr>
    `;
    const cartTotalDiv = document.querySelector(".cart-total");
    if (cartTotalDiv) {
      cartTotalDiv.style.display = "none";
    }
  } else {
    const cartTotalDiv = document.querySelector(".cart-total");
    if (cartTotalDiv) {
      cartTotalDiv.style.display = "block";
    }
    renderCart();
  }

  // Các hàm updateQty và removeItem đã được định nghĩa ở trên và gọi trực tiếp từ onclick

  // Thanh toán
  const checkoutBtn = document.querySelector(".checkout");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      const loggedUser = JSON.parse(localStorage.getItem("loggedUser"));
      if (!loggedUser) {
        alert("Vui lòng đăng nhập để thanh toán!");
        window.location.href = "dangnhap.html";
        return;
      }
      
      if (cart.length === 0) {
        alert("Giỏ hàng của bạn đang trống!");
        return;
      }
      
      window.location.href = "thanhtoan.html";
    });
  }
});
