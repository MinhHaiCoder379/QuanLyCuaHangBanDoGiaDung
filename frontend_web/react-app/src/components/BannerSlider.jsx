import { useState, useEffect } from "react";
import { resolveProductImageUrl } from "../utils/imageUrl";

const BANNER_IMAGES = ["ảnh banner 1.jpg", "ảnh banner 2.jpg", "ảnh banner3.jpg"];
const SLIDE_DURATION = 5000;

export default function BannerSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);

  useEffect(() => {
    if (!isAutoPlay) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % BANNER_IMAGES.length);
    }, SLIDE_DURATION);

    return () => clearInterval(interval);
  }, [isAutoPlay]);

  const goToSlide = (index) => {
    setCurrentSlide(index);
    setIsAutoPlay(false);
    // Resume autoplay after 10 seconds
    setTimeout(() => setIsAutoPlay(true), 10000);
  };

  return (
    <section className="banner">
      <div
        className="banner-slider"
        onMouseEnter={() => setIsAutoPlay(false)}
        onMouseLeave={() => setIsAutoPlay(true)}
      >
        {BANNER_IMAGES.map((image, index) => (
          <div
            key={index}
            className={`banner-slide ${index === currentSlide ? "active" : ""}`}
          >
            <img
              src={resolveProductImageUrl(image)}
              alt={`Banner ${index + 1}`}
              onError={(e) => {
                e.target.src = resolveProductImageUrl("ảnh banner.png");
              }}
            />
            <div className="banner-overlay">
              <div className="banner-content">
                <h1>Đồ gia dụng cho mọi nhà</h1>
                <p>Mua sắm tiện nghi – Sống xanh cùng NhaXanh365</p>
                <a href="#product-list" className="btn">
                  Mua ngay
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Navigation dots */}
      <div className="banner-dots">
        {BANNER_IMAGES.map((_, index) => (
          <span
            key={index}
            className={`dot ${index === currentSlide ? "active" : ""}`}
            data-slide={index}
            onClick={() => goToSlide(index)}
          />
        ))}
      </div>
    </section>
  );
}
