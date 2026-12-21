import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Leaf, Menu, X } from "lucide-react";

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <nav className="navbar" aria-label="Main navigation">
      <Link to="/" className="logo" onClick={closeMenu}>
        <span className="logo-mark"><Leaf size={19} /></span>
        FoodBridge
      </Link>

      <button
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {menuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      <div
        id="primary-navigation"
        className={`navbar-links${menuOpen ? " is-open" : ""}`}
      >
        <Link to="/" onClick={closeMenu}>Home</Link>
        <a href="/#how-it-works" onClick={closeMenu}>How it works</a>
        <Link to="/feedback" onClick={closeMenu}>Feedback</Link>
        <Link to="/login" onClick={closeMenu}>Log in</Link>
        <Link to="/register" className="nav-cta" onClick={closeMenu}>
          Join the community <ArrowRight size={16} />
        </Link>
      </div>
    </nav>
  );
}
