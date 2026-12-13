import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandMark from '../components/common/BrandMark';

export default function PublicLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div>
      <header className="public-header">
        <div className="container public-nav">
          <Link to="/" className="brand-link">
            <span className="brand-badge">
              <BrandMark />
            </span>
            <span>
              <span className="brand-title">LifeOS</span>
              <span className="brand-subtitle">Personal Management System</span>
            </span>
          </Link>

          
          <nav className="public-nav-links" aria-label="Main navigation">
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/planner">Daily Planner</Link>
            <Link to="/assistant">AI Assistant</Link>
            <Link to="/#modules">Explore LifeOS</Link>
          </nav>

          <div className="nav-actions">
            <Link to="/login" className="btn btn-secondary">
              Login
            </Link>
            <Link to="/register" className="btn btn-primary">
              Get Started
            </Link>
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="container mobile-nav-panel" aria-label="Mobile navigation">
            <Link to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</Link>
            <Link to="/planner" onClick={() => setMenuOpen(false)}>Daily Planner</Link>
            <Link to="/assistant" onClick={() => setMenuOpen(false)}>AI Assistant</Link>
            <Link to="/#modules" onClick={() => setMenuOpen(false)}>Explore LifeOS</Link>
            <Link to="/login" className="btn btn-secondary" onClick={() => setMenuOpen(false)}>
              Login
            </Link>
            <Link to="/register" className="btn btn-primary" onClick={() => setMenuOpen(false)}>
              Get Started
            </Link>
          </nav>
        )}
      </header>

      <main>{children}</main>

      <footer className="public-footer">
        <div className="container">
          LifeOS <span>—</span> A calmer way to stay on top of life.
        </div>
      </footer>
    </div>
  );
}
