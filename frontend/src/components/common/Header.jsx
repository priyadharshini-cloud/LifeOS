import React from 'react';
import { Menu, Moon, Search, Sun } from 'lucide-react';

export default function Header({ title, onToggleSidebar, theme, onToggleTheme, onOpenPalette }) {
  return (
    <header className="dash-topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="sidebar-toggle-btn"
          aria-label="Open menu"
          onClick={onToggleSidebar}
        >
          <Menu size={18} />
        </button>
        <div className="topbar-crumb">
          LifeOS / <strong>{title}</strong>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="topbar-cmd-btn"
          onClick={onOpenPalette}
          aria-label="Quick jump (Ctrl+K)"
        >
          <Search size={14} />
          <span>Quick jump</span>
          <kbd>Ctrl K</kbd>
        </button>
        <button
          type="button"
          className="topbar-icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
