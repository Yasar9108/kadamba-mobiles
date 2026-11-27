import React, { useEffect, useState } from "react";
import "./TopBar.css";

const announcements = [
  "📱 Latest smartphones & premium accessories",
  "🚚 Convenient home delivery to your doorstep",
  "💬 Questions? Chat with us on WhatsApp",
  "✨ New arrivals added regularly",
];

const socials = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/kadambasomu/",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: "Facebook",
    href: "https://facebook.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.7V21h2.8z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "https://youtube.com",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" />
      </svg>
    ),
  },
];

function TopBar() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(() => {
    try {
      return sessionStorage.getItem("topbar-closed") !== "1";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!visible) return undefined;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % announcements.length),
      3800
    );
    return () => clearInterval(timer);
  }, [visible]);

  const close = () => {
    setVisible(false);
    try {
      sessionStorage.setItem("topbar-closed", "1");
    } catch {
      /* storage unavailable, ignore */
    }
  };

  if (!visible) return null;

  return (
    <div className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          <a href="mailto:hello@kadamba.com" className="topbar-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            hello@kadamba.com
          </a>
        </div>

        <div className="topbar-center" aria-live="polite">
          {announcements.map((text, i) => (
            <span
              key={text}
              className={`topbar-message ${i === index ? "active" : ""}`}
              aria-hidden={i !== index}
            >
              {text}
            </span>
          ))}
        </div>

        <div className="topbar-right">
          <span className="follow-text">Follow Us</span>

          <div className="topbar-socials">
            {socials.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.name}
                title={s.name}
                className="topbar-social"
              >
                {s.icon}
              </a>
            ))}
          </div>

          <a
            href="https://wa.me/918565856522"
            target="_blank"
            rel="noreferrer"
            className="topbar-whatsapp"
          >
            💬 WhatsApp
          </a>
        </div>

        <button className="topbar-close" onClick={close} aria-label="Close top bar">
          ✕
        </button>
      </div>
    </div>
  );
}

export default TopBar;