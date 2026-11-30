import { useCallback, useEffect, useRef, useState } from "react";
import "./HeroSlider.css";

const slides = [
  {
    tag: "✦ WELCOME TO KADAMBA MOBILES",
    title: "Technology Meets",
    highlight: "Great Deals.",
    text: "Discover the latest smartphones, smart gadgets and premium accessories at amazing prices.",
    image: "/images/Foldable iPhone Open and Closed.png",
    price: null,
    cta: { label: "Explore Products →", href: "#products" },
    theme: "theme-blue",
  },
  {
    tag: "🍎 NEW ARRIVAL",
    title: "iPhone 17 Pro",
    highlight: "Pro. Beyond.",
    text: "Titanium design, next-gen camera system and blazing performance.",
    image: "/images/Copper iPhone-Style Duo Render-2.png",
    price: "Starting ₹1,34,900",
    cta: { label: "Shop iPhone →", href: "#products", category: "iPhones" },
    theme: "theme-dark",
  },
  {
    tag: "🔥 BEST SELLER",
    title: "Galaxy S25 Ultra",
    highlight: "Epic in every way.",
    text: "Massive display, 200MP camera and Galaxy AI built right in.",
    image: "/images/Samsung Galaxy S25 Ultra Product Set.png",
    price: "Now ₹1,09,999",
    cta: { label: "Shop Samsung →", href: "#products", category: "Smartphones" },
    theme: "theme-purple",
  },
  {
    tag: "⚡ POPULAR",
    title: "OnePlus 13",
    highlight: "Never Settle.",
    text: "Flagship speed, ultra-fast charging and a flagship-grade camera.",
    image: "/images/oneplus.jpg",
    price: "Just ₹69,999",
    cta: { label: "Shop OnePlus →", href: "#products", category: "Smartphones" },
    theme: "theme-red",
  },
];

const INTERVAL = 5500;

export default function HeroSlider({ onSelectCategory }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef(null);

  const go = useCallback(
    (next) => setIndex((next + slides.length) % slides.length),
    []
  );

  useEffect(() => {
    if (paused) return undefined;
    const timer = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(timer);
  }, [index, paused, go]);

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") go(index - 1);
    if (e.key === "ArrowRight") go(index + 1);
  };

  const onTouchStart = (e) => {
    touchStart.current = e.touches[0].clientX;
    setPaused(true);
  };

  const onTouchEnd = (e) => {
    if (touchStart.current !== null) {
      const diff = e.changedTouches[0].clientX - touchStart.current;
      if (Math.abs(diff) > 50) go(diff < 0 ? index + 1 : index - 1);
    }
    touchStart.current = null;
    setPaused(false);
  };

  const handleCta = (cta) => {
    if (cta.category && onSelectCategory) onSelectCategory(cta.category);
  };

  return (
    <section
      className="hero-slider"
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Featured phones"
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {slides.map((slide, i) => (
        <div
          key={slide.title}
          className={`hs-slide ${slide.theme} ${i === index ? "active" : ""}`}
          aria-hidden={i !== index}
        >
          <div className="hs-glow" />

          <div className="hs-content">
            <span className="hs-tag">{slide.tag}</span>
            <h1>
              {slide.title}
              <span> {slide.highlight}</span>
            </h1>
            <p>{slide.text}</p>

            {slide.price && <div className="hs-price">{slide.price}</div>}

            <div className="hs-buttons">
              <a
                href={slide.cta.href}
                className="hs-btn-primary"
                onClick={() => handleCta(slide.cta)}
              >
                {slide.cta.label}
              </a>
              <a href="#categories" className="hs-btn-outline">
                Shop Categories
              </a>
            </div>

            <div className="hs-features">
              <span>✓ Quality Products</span>
              <span>✓ Best Deals</span>
              <span>✓ Customer Support</span>
            </div>
          </div>

          <div className="hs-image">
            <img
              src={slide.image}
              alt={slide.title}
              loading={i === 0 ? "eager" : "lazy"}
            />
          </div>
        </div>
      ))}

      <button
        className="hs-arrow hs-prev"
        onClick={() => go(index - 1)}
        aria-label="Previous slide"
      >
        ‹
      </button>
      <button
        className="hs-arrow hs-next"
        onClick={() => go(index + 1)}
        aria-label="Next slide"
      >
        ›
      </button>

      <div className="hs-dots">
        {slides.map((slide, i) => (
          <button
            key={slide.title}
            className={`hs-dot ${i === index ? "active" : ""}`}
            onClick={() => go(i)}
            aria-label={`Go to slide ${i + 1}`}
          >
            <span
              className="hs-dot-fill"
              style={
                i === index
                  ? {
                      animationDuration: `${INTERVAL}ms`,
                      animationPlayState: paused ? "paused" : "running",
                    }
                  : undefined
              }
            />
          </button>
        ))}
      </div>

      <div className="hs-counter">
        {String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
      </div>
    </section>
  );
}