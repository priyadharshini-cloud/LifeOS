import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  CreditCard,
  LayoutDashboard,
  Search,
  Settings,
  Sparkles,
  Wallet,
} from 'lucide-react';
import Sidebar from '../components/common/Sidebar';
import Header from '../components/common/Header';
import FloatingAssistant from '../components/common/FloatingAssistant';

const QUICK_ROUTES = [
  { to: '/dashboard', label: 'Dashboard', hint: 'Daily overview', icon: LayoutDashboard },
  { to: '/planner', label: 'Daily Planner', hint: 'Tasks & routines', icon: CheckSquare },
  { to: '/finance', label: 'Finance', hint: 'Income, expenses & budgets', icon: Wallet },
  { to: '/finance/subscriptions', label: 'Subscriptions', hint: 'Recurring renewals', icon: CreditCard },
  { to: '/diary', label: 'Personal Diary', hint: 'Private journal', icon: BookOpen },
  { to: '/calendar', label: 'Calendar', hint: 'Schedule & renewals', icon: Calendar },
  { to: '/reports', label: 'Reports & Analytics', hint: 'Spending & trends', icon: BarChart3 },
  { to: '/assistant', label: 'AI Assistant', hint: 'Local private AI', icon: Sparkles },
  { to: '/settings', label: 'Profile & Settings', hint: 'Account & currency', icon: Settings },
];

export default function DashboardLayout({ title, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (event.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem('lifeos_theme', next);
  };

  const filteredRoutes = QUICK_ROUTES.filter((item) => {
    const q = query.trim().toLowerCase();
    return !q || item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q);
  });

  const handleSelectRoute = (to) => {
    setPaletteOpen(false);
    setQuery('');
    navigate(to);
  };

  return (
    <div className="dash-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dash-main">
        <Header
          title={title}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenPalette={() => setPaletteOpen(true)}
        />
        <div className="dash-content">{children}</div>
      </div>

      {paletteOpen && (
        <div
          className="cmd-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation"
          onClick={() => setPaletteOpen(false)}
        >
          <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="cmd-search-row">
              <Search size={16} />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredRoutes.length > 0) {
                    handleSelectRoute(filteredRoutes[0].to);
                  }
                }}
                placeholder="Jump to a LifeOS space…"
              />
              <kbd>Esc</kbd>
            </div>
            <div className="cmd-list">
              {filteredRoutes.length ? (
                filteredRoutes.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      type="button"
                      key={item.to}
                      className="cmd-item"
                      onClick={() => handleSelectRoute(item.to)}
                    >
                      <span className="cmd-item-icon"><Icon size={16} /></span>
                      <span className="cmd-item-copy">
                        <strong>{item.label}</strong>
                        <small>{item.hint}</small>
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="cmd-empty">No matching LifeOS pages.</div>
              )}
            </div>
          </div>
        </div>
      )}

      <FloatingAssistant />
    </div>
  );
}
