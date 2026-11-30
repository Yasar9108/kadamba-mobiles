import { useMemo, useState } from "react";
import TopBar from "./components/TopBar";
import Navbar from "./components/Navbar";
import HeroSlider from "./components/HeroSlider";
import "./App.css";

const WHATSAPP_NUMBER = "918565856522";

const categories = [
  { name: "All Products", icon: "🛍️" },
  { name: "Smartphones", icon: "📱" },
  { name: "iPhones", icon: "🍎" },
  { name: "Smartwatches", icon: "⌚" },
  { name: "Earbuds", icon: "🎧" },
  { name: "Headphones", icon: "🎵" },
  { name: "Chargers", icon: "🔌" },
  { name: "Accessories", icon: "✨" },
];

const products = [
  {
    id: 1,
    name: "iPhone 17 Pro",
    brand: "Apple",
    category: "iPhones",
    price: 134900,
    oldPrice: 144900,
    badge: "New Arrival",
    image: "/images/Copper iPhone-Style Duo Render-2.png",
  },
  {
    id: 2,
    name: "iPhone flip fold",
    brand: "Apple",
    category: "iPhones",
    price: 299900,
    oldPrice: 300000,
    badge: "New Arrival",
    image: "/images/Foldable iPhone Open and Closed.png",
  },
  {
    id: 3,
    name: "Samsung Galaxy S25 Ultra",
    brand: "Samsung",
    category: "Smartphones",
    price: 109999,
    oldPrice: 129999,
    badge: "Best Seller",
    image: "/images/Samsung Galaxy S25 Ultra Display Set.png",
  },
  {
    id: 4,
    name: "OnePlus 13",
    brand: "OnePlus",
    category: "Smartphones",
    price: 69999,
    oldPrice: 79999,
    badge: "Popular",
    image: "/images/oneplus.jpg",
  },
  {
    id: 5,
    name: "Premium Smartwatch",
    brand: "Smart Wear",
    category: "Smartwatches",
    price: 2999,
    oldPrice: 4999,
    badge: "Hot Deal",
    image: "/images/Premium Smartwatch AMOLED Display.png",
  },
  {
    id: 6,
    name: "Wireless Bluetooth Earbuds",
    brand: "Audio",
    category: "Earbuds",
    price: 1499,
    oldPrice: 2499,
    badge: "Trending",
    image: "/images/AirPods Pro in Open Charging Case.png",
  },
  {
    id: 7,
    name: "Premium Wireless Headphones",
    brand: "Audio",
    category: "Headphones",
    price: 2499,
    oldPrice: 3999,
    badge: "",
    image: "/images/Sony Wireless Headphones Isolated.png",
  },
  {
    id: 8,
    name: "Fast Charging Adapter",
    brand: "Accessories",
    category: "Chargers",
    price: 799,
    oldPrice: 1199,
    badge: "Best Value",
    image: "/images/OnePlus 100W SuperVOOC Charger Set.png",
  },
  {
    id: 9,
    name: "Premium Mobile Case",
    brand: "Accessories",
    category: "Accessories",
    price: 499,
    oldPrice: 799,
    badge: "",
    image: "/images/Luxury Black and Gold iPhone Case Duo.png",
  },
];

const formatPrice = (price) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);

function App() {
  const [activeCategory, setActiveCategory] = useState("All Products");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All Products" ||
        product.category === activeCategory;

      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.brand.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search]);

  const addToCart = (product) => {
    setCart((previous) => {
      const existing = previous.find((item) => item.id === product.id);

      if (existing) {
        return previous.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { ...product, quantity: 1 }];
    });
  };

  // Opens WhatsApp with the selected product and its price pre-filled.
  const buyNow = (product) => {
    const message = `Hello Kadamba Mobiles! 👋

I want to purchase this product:

📱 Product: ${product.name}
💰 Price: ${formatPrice(product.price)}

Please share the ordering and payment details.

Thank you!`;

    const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message
    )}`;

    window.open(whatsappURL, "_blank", "noopener,noreferrer");
  };

  const changeQuantity = (id, amount) => {
    setCart((previous) =>
      previous
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return (
    <>
      <TopBar />
      <Navbar />

      <main>
        <HeroSlider onSelectCategory={setActiveCategory} />

        <section className="trust-strip">
          <div>🛡️ Trusted Shopping</div>
          <div>💎 Quality Products</div>
          <div>🚚 Home Delivery</div>
          <div>🎧 Customer Support</div>
        </section>

        <section id="categories" className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EXPLORE OUR COLLECTION</span>
              <h2>Shop By Category</h2>
              <p>Find everything you need for your digital lifestyle.</p>
            </div>
          </div>

          <div className="category-grid">
            {categories.slice(1).map((category) => (
              <button
                className={`category-card ${
                  activeCategory === category.name ? "selected" : ""
                }`}
                key={category.name}
                onClick={() => {
                  setActiveCategory(category.name);
                  document
                    .getElementById("products")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <span className="category-icon">{category.icon}</span>
                <h3>{category.name}</h3>
                <span className="category-arrow">↗</span>
              </button>
            ))}
          </div>
        </section>

        <section id="products" className="section products-section">
          <div className="section-heading products-heading">
            <div>
              <span className="eyebrow">OUR COLLECTION</span>
              <h2>Discover Our Products</h2>
              <p>Explore the latest technology and accessories.</p>
            </div>

            <button
              className="cart-button"
              onClick={() => setShowCart(!showCart)}
              aria-expanded={showCart}
            >
              🛒 My Cart ({cartCount})
            </button>
          </div>

          <div className="product-toolbar">
            <input
              type="search"
              placeholder="Search mobiles, brands and accessories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search products"
            />

            <select
              value={activeCategory}
              onChange={(e) => setActiveCategory(e.target.value)}
              aria-label="Filter by category"
            >
              {categories.map((category) => (
                <option key={category.name} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {showCart && (
            <div className="cart-panel">
              <div className="cart-title">
                <h3>Your Shopping Cart</h3>
                <button
                  onClick={() => setShowCart(false)}
                  aria-label="Close cart"
                >
                  ✕
                </button>
              </div>

              {cart.length === 0 ? (
                <p>Your cart is empty. Start shopping!</p>
              ) : (
                <>
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <div>
                        <strong>{item.name}</strong>
                        <p>{formatPrice(item.price)}</p>
                      </div>

                      <div className="quantity-control">
                        <button
                          onClick={() => changeQuantity(item.id, -1)}
                          aria-label={`Decrease ${item.name} quantity`}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          onClick={() => changeQuantity(item.id, 1)}
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="cart-total">
                    <strong>Total: {formatPrice(cartTotal)}</strong>
                  </div>

                  <button
                    className="btn-primary checkout-button"
                    onClick={() => {
                      const orderLines = cart
                        .map(
                          (item) =>
                            `${item.name} x ${item.quantity} — ${formatPrice(
                              item.price * item.quantity
                            )}`
                        )
                        .join("\n");

                      const message = `Hello Kadamba Mobiles! 👋

I would like to order these products:

${orderLines}

Total: ${formatPrice(cartTotal)}

Please share the ordering and payment details.`;

                      const whatsappURL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                        message
                      )}`;

                      window.open(
                        whatsappURL,
                        "_blank",
                        "noopener,noreferrer"
                      );
                    }}
                  >
                    Order Cart on WhatsApp →
                  </button>
                </>
              )}
            </div>
          )}

          <div className="filter-buttons">
            {categories.map((category) => (
              <button
                key={category.name}
                className={
                  activeCategory === category.name ? "filter-active" : ""
                }
                onClick={() => setActiveCategory(category.name)}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  {product.badge && (
                    <span className="product-badge">{product.badge}</span>
                  )}
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                  />
                </div>

                <div className="product-info">
                  <span className="product-brand">{product.brand}</span>
                  <h3>{product.name}</h3>

                  <div className="product-price">
                    <strong>{formatPrice(product.price)}</strong>
                    <del>{formatPrice(product.oldPrice)}</del>
                  </div>

                  <div className="product-actions">
                    <button
                      className="add-cart"
                      onClick={() => addToCart(product)}
                    >
                      + Add to Cart
                    </button>

                    <button
                      className="buy-now"
                      onClick={() => buyNow(product)}
                    >
                      Buy Now ↗
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="no-products">
              <h3>No products found</h3>
              <p>Try searching for another product or category.</p>
            </div>
          )}
        </section>

        <section className="offer-banner">
          <div>
            <span className="eyebrow">SPECIAL COLLECTION</span>
            <h2>
              Upgrade Your
              <span> Digital Lifestyle.</span>
            </h2>
            <p>
              Explore smartphones and accessories that keep you connected.
            </p>
            <a href="#products" className="btn-primary">
              Shop Now →
            </a>
          </div>

          <div className="offer-image">
            <img
              src="/images/Mobile Accessories Collection.png"
              alt="Mobile accessories collection"
            />
          </div>
        </section>

        <section className="section why-section">
          <span className="eyebrow">WHY CHOOSE US</span>
          <h2>Why Shop With Kadamba?</h2>

          <div className="why-grid">
            <div>
              <span>🏆</span>
              <h3>Quality Products</h3>
              <p>Carefully selected products for your needs.</p>
            </div>
            <div>
              <span>💰</span>
              <h3>Great Prices</h3>
              <p>Shop your favourite gadgets at competitive prices.</p>
            </div>
            <div>
              <span>🚚</span>
              <h3>Home Delivery</h3>
              <p>Convenient delivery to your doorstep.</p>
            </div>
            <div>
              <span>💬</span>
              <h3>Customer Support</h3>
              <p>We're here to help you with your purchases.</p>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="footer">
        <div className="footer-main">
          <div>
            <h2 className="footer-logo">Kadamba Mobiles</h2>
            <p>
              Your destination for smartphones, gadgets and mobile
              accessories.
            </p>
          </div>

          <div>
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <a href="#categories">Categories</a>
            <a href="#products">Products</a>
            <a href="#contact">Contact Us</a>
          </div>

          <div>
            <h3>Customer Support</h3>
            <a href="#contact">Shipping Information</a>
            <a href="#contact">Return Policy</a>
            <a href="#contact">Privacy Policy</a>
            <a href="#contact">Terms & Conditions</a>
          </div>

          <div>
            <h3>Get In Touch</h3>
            <p>Need help? Contact our team.</p>
            <a
              className="footer-whatsapp"
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
            >
              💬 Chat on WhatsApp
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          © {new Date().getFullYear()} Kadamba Mobiles. All Rights Reserved.
        </div>
      </footer>
    </>
  );
}

export default App;
