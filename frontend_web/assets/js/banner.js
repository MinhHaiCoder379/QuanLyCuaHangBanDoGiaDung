// Banner Slider - Tự động chuyển ảnh với hiệu ứng mượt mà

let currentSlide = 0;
let slideInterval = null;
const slideDuration = 5000; // 5 giây mỗi slide (tốc độ chậm)

// Danh sách các file banner (có thể mở rộng)
const bannerImages = [
  'ảnh banner 1.jpg',
  'ảnh banner 2.jpg',
  'ảnh banner3.jpg'
];

function initBannerSlider() {
  const bannerSlider = document.getElementById('banner-slider');
  const bannerDots = document.querySelector('.banner-dots');
  
  if (!bannerSlider) return;
  
  // Tự động tạo slides và dots nếu chưa có
  if (bannerSlider.querySelectorAll('.banner-slide').length === 0) {
    bannerSlider.innerHTML = '';
    bannerDots.innerHTML = '';
    
    bannerImages.forEach((image, index) => {
      // Tạo slide
      const slide = document.createElement('div');
      slide.className = `banner-slide ${index === 0 ? 'active' : ''}`;
      slide.innerHTML = `
        <img src="assets/images/${image}" alt="Banner ${index + 1}" 
             onerror="this.src='assets/images/ảnh banner.png';">
        <div class="banner-overlay">
          <div class="banner-content">
            <h1>Đồ gia dụng cho mọi nhà</h1>
            <p>Mua sắm tiện nghi – Sống xanh cùng NhaXanh365</p>
            <a href="#product-list" class="btn">Mua ngay</a>
          </div>
        </div>
      `;
      bannerSlider.appendChild(slide);
      
      // Tạo dot
      const dot = document.createElement('span');
      dot.className = `dot ${index === 0 ? 'active' : ''}`;
      dot.setAttribute('data-slide', index);
      bannerDots.appendChild(dot);
    });
  }
  
  const slides = document.querySelectorAll('.banner-slide');
  const dots = document.querySelectorAll('.banner-dots .dot');
  
  if (slides.length === 0) return;
  
  // Hàm chuyển slide
  function goToSlide(index) {
    // Xóa active từ tất cả slides và dots
    slides.forEach(slide => slide.classList.remove('active'));
    dots.forEach(dot => dot.classList.remove('active'));
    
    // Thêm active cho slide và dot được chọn
    if (slides[index]) {
      slides[index].classList.add('active');
    }
    if (dots[index]) {
      dots[index].classList.add('active');
    }
    
    currentSlide = index;
  }
  
  // Hàm chuyển slide tiếp theo
  function nextSlide() {
    const next = (currentSlide + 1) % slides.length;
    goToSlide(next);
  }
  
  // Bắt đầu auto-play
  function startAutoPlay() {
    slideInterval = setInterval(nextSlide, slideDuration);
  }
  
  // Dừng auto-play
  function stopAutoPlay() {
    if (slideInterval) {
      clearInterval(slideInterval);
      slideInterval = null;
    }
  }
  
  // Event listener cho dots
  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
      goToSlide(index);
      // Restart auto-play sau khi click
      stopAutoPlay();
      startAutoPlay();
    });
  });
  
  // Pause khi hover vào banner
  if (bannerSlider) {
    bannerSlider.addEventListener('mouseenter', () => {
      stopAutoPlay();
    });
    
    // Resume khi rời chuột
    bannerSlider.addEventListener('mouseleave', () => {
      startAutoPlay();
    });
  }
  
  // Khởi tạo slide đầu tiên
  goToSlide(0);
  
  // Bắt đầu auto-play
  startAutoPlay();
  
  // Cleanup khi trang bị ẩn (tab không active)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAutoPlay();
    } else {
      startAutoPlay();
    }
  });
}

// Khởi tạo khi DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBannerSlider);
} else {
  initBannerSlider();
}

