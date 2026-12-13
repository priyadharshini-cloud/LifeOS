import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandMark from './BrandMark';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/planner', label: 'Daily Planner', icon: CheckSquare },
  { to: '/finance', label: 'Finance', icon: Wallet },
  { to: '/diary', label: 'Personal Diary', icon: BookOpen },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/settings', label: 'Profile & Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <div className={`mobile-backdrop ${open ? 'open' : ''}`} onClick={onClose} />
      <aside className={`dash-sidebar ${open ? 'open' : ''}`}>
        <div>
          <div className="sidebar-brand">
            <div className="brand-link">
              <span className="brand-badge">
                <BrandMark />
              </span>
              <span>
                <span className="brand-title">LifeOS</span>
                <span className="brand-subtitle">Personal Suite</span>
              </span>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="Dashboard navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-meta-name">{user?.fullName || 'User'}</div>
              <div className="user-meta-email">{user?.email}</div>
            </div>
          </div>

          <button type="button" className="logout-btn" onClick={logout}>
            <LogOut size={16} />
            <span>Log out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
