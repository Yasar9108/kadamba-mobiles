
import React, { useState } from "react";
import "./Navbar.css";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <nav className="main-navbar">
      {/* BRAND LOGO */}
      <a href="#home" className="navbar-brand" onClick={closeMenu}>
        <div className="brand-icon">
             <img
    src="/images/kadamba-owner-logo.png"
    alt="Kadamba Owner"
  />
</div>

        <div className="brand-details">
          <h1 className="brand-name">
            Kadamba<span> Mobiles</span>
          </h1>

          <p className="brand-tag">
            SMARTPHONES • GADGETS • ACCESSORIES
          </p>
        </div>
      </a>

      {/* MOBILE MENU BUTTON */}
      <button
        className="menu-toggle"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
        aria-expanded={menuOpen}
      >
        {menuOpen ? "✕" : "☰"}
      </button>

      {/* NAVIGATION LINKS */}
      <div className={`navbar-links ${menuOpen ? "menu-open" : ""}`}>
        <a href="#home" onClick={closeMenu}>Home</a>

        <a href="#categories" onClick={closeMenu}>
          Categories
        </a>

        <a href="#products" onClick={closeMenu}>
          Shop Mobiles
        </a>

        <a href="#products" onClick={closeMenu}>
          Accessories
        </a>

        <a href="#contact" onClick={closeMenu}>
          Contact Us
        </a>

        <a
          href="https://wa.me/918565856522"
          target="_blank"
          rel="noreferrer"
          className="mobile-whatsapp"
          onClick={closeMenu}
        >
          WhatsApp Us
        </a>
      </div>

      {/* ORDER BUTTON */}
      <a href="#products" className="book-now-btn">
        🛒 Shop Now <span>→</span>
      </a>
    </nav>
  );
}

export default Navbar;
