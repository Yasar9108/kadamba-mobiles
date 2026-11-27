import "./Hero.css";

function Hero() {
  return (
    <section id="home" className="hero">
      <div className="hero-text">
        <h1 className="hero-brand">Kadamba.com</h1>
        <h2 className="hero-tagline">
          Everything for your celebration,
          <span> under one roof.</span>
        </h2>
        <p className="hero-list">
          Phones • Decorations • Cars for Rent • Sweets &amp; More
        </p>
        <a href="#services" className="hero-btn">
          Explore Our Services →
        </a>
      </div>
      <div className="hero-image" />
    </section>
  );
}

export default Hero;