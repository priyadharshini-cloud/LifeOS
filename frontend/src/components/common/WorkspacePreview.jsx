import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  CheckSquare,
  LayoutDashboard,
  Sparkles,
  Wallet,
} from 'lucide-react';
import BrandMark from './BrandMark';

const PREVIEW_PAGES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, route: '/dashboard' },
  { id: 'planner', label: 'Daily Planner', icon: CheckSquare, route: '/planner' },
  { id: 'finance', label: 'Finance', icon: Wallet, route: '/finance' },
  { id: 'diary', label: 'Personal Diary', icon: BookOpen, route: '/diary' },
  { id: 'calendar', label: 'Calendar', icon: Calendar, route: '/calendar' },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, route: '/reports' },
  { id: 'assistant', label: 'AI Assistant', icon: Sparkles, route: '/assistant' },
];

export default function WorkspacePreview() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const activeMeta = PREVIEW_PAGES.find((page) => page.id === activeTab) || PREVIEW_PAGES[0];

  return (
    <figure className="workspace-preview-frame">
      <div className="wp-shell" role="region" aria-label="Interactive LifeOS workspace preview">
        <aside className="wp-sidebar" aria-label="Preview navigation">
          <div className="wp-brand">
            <span className="wp-brand-badge">
              <BrandMark />
            </span>
            <div>
              <strong>LifeOS</strong>
              <small>Personal Suite</small>
            </div>
          </div>

          <nav className="wp-nav">
            {PREVIEW_PAGES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`wp-nav-item ${activeTab === item.id ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="wp-user-pill">
            <span className="wp-user-avatar">AS</span>
            <div>
              <strong>Aarav Sharma</strong>
              <small>Preview mode</small>
            </div>
          </div>
        </aside>

        <div className="wp-main">
          <div className="wp-topbar">
            <span>
              LifeOS / <strong>{activeMeta.label}</strong>
            </span>
            <span className="wp-preview-chip">Interactive preview</span>
          </div>

          <div className="wp-content">
            {activeTab === 'dashboard' && (
              <div className="wp-view">
                <div className="wp-view-head">
                  <div>
                    <small className="wp-eyebrow">TODAY, AT A GLANCE</small>
                    <h3>Good day, Aarav.</h3>
                  </div>
                  <button type="button" className="wp-btn-mini" onClick={() => setActiveTab('planner')}>
                    Plan my day
                  </button>
                </div>

                <div className="wp-kpi-row">
                  <div className="wp-kpi">
                    <span>Tasks for today</span>
                    <strong>3</strong>
                    <small>1 completed</small>
                  </div>
                  <div className="wp-kpi">
                    <span>Daily progress</span>
                    <strong>33%</strong>
                    <div className="wp-track"><span style={{ width: '33%' }} /></div>
                  </div>
                  <div className="wp-kpi">
                    <span>Monthly balance</span>
                    <strong>₹76,820</strong>
                    <small>Income less spending</small>
                  </div>
                </div>

                <div className="wp-split">
                  <div className="wp-panel">
                    <div className="wp-panel-head">
                      <strong>Today’s agenda</strong>
                      <button type="button" className="wp-link-btn" onClick={() => setActiveTab('planner')}>
                        Open planner <ArrowRight size={12} />
                      </button>
                    </div>
                    <div className="wp-list">
                      <div className="wp-list-row is-done">
                        <CheckCircle2 size={14} />
                        <span>Review weekly priorities</span>
                        <small>09:00</small>
                      </div>
                      <div className="wp-list-row">
                        <span className="wp-dot" />
                        <span>Prepare project summary</span>
                        <small>11:30</small>
                      </div>
                      <div className="wp-list-row">
                        <span className="wp-dot" />
                        <span>Log today’s expenses</span>
                        <small>16:00</small>
                      </div>
                    </div>
                  </div>

                  <div className="wp-panel">
                    <div className="wp-panel-head">
                      <strong>Choose a space</strong>
                    </div>
                    <div className="wp-space-list">
                      {PREVIEW_PAGES.filter((p) => p.id !== 'dashboard' && p.id !== 'reports').map((space) => {
                        const Icon = space.icon;
                        return (
                          <button
                            type="button"
                            key={space.id}
                            className="wp-space-btn"
                            onClick={() => setActiveTab(space.id)}
                          >
                            <Icon size={14} />
                            <span>{space.label}</span>
                            <ArrowRight size={13} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'planner' && (
              <div className="wp-view">
                <div className="wp-view-head">
                  <div>
                    <small className="wp-eyebrow">DAILY PLANNER</small>
                    <h3>Tasks &amp; Routines</h3>
                  </div>
                  <span className="wp-tag">3 active tasks</span>
                </div>
                <div className="wp-split">
                  <div className="wp-panel">
                    <div className="wp-panel-head"><strong>Today’s Tasks</strong></div>
                    <div className="wp-list">
                      <div className="wp-list-row is-done">
                        <CheckCircle2 size={14} />
                        <span>Morning desk reset &amp; priorities</span>
                        <span className="wp-pill done">COMPLETED</span>
                      </div>
                      <div className="wp-list-row">
                        <span className="wp-dot" />
                        <span>Send weekly staff update</span>
                        <span className="wp-pill high">HIGH</span>
                      </div>
                      <div className="wp-list-row">
                        <span className="wp-dot" />
                        <span>Review monthly grocery budget</span>
                        <span className="wp-pill med">MEDIUM</span>
                      </div>
                    </div>
                  </div>
                  <div className="wp-panel">
                    <div className="wp-panel-head"><strong>Daily Routines</strong></div>
                    <div className="wp-list">
                      <div className="wp-list-row is-done">
                        <CheckCircle2 size={14} />
                        <span>Morning walk &amp; hydration</span>
                        <small>07:00</small>
                      </div>
                      <div className="wp-list-row">
                        <span className="wp-dot" />
                        <span>Afternoon screen break</span>
                        <small>15:00</small>
                      </div>
                      <div className="wp-list-row">
                        <span className="wp-dot" />
                        <span>Evening reflection</span>
                        <small>21:00</small>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'finance' && (
              <div className="wp-view">
                <div className="wp-view-head">
                  <div>
                    <small className="wp-eyebrow">PERSONAL FINANCE</small>
                    <h3>Cash Flow &amp; Budgets</h3>
                  </div>
                  <span className="wp-tag">INR (₹)</span>
                </div>
                <div className="wp-kpi-row">
                  <div className="wp-kpi">
                    <span>Monthly income</span>
                    <strong>₹1,05,000</strong>
                    <small>Salary &amp; freelance</small>
                  </div>
                  <div className="wp-kpi">
                    <span>Monthly expenses</span>
                    <strong>₹28,180</strong>
                    <small>45% of budget</small>
                  </div>
                  <div className="wp-kpi">
                    <span>Active subscriptions</span>
                    <strong>3</strong>
                    <small>₹1,447 / month</small>
                  </div>
                </div>
                <div className="wp-panel">
                  <div className="wp-panel-head"><strong>Category Budgets</strong></div>
                  <div className="wp-budgets">
                    <div className="wp-budget-row">
                      <span>Food &amp; Groceries</span>
                      <div className="wp-track"><span style={{ width: '58%' }} /></div>
                      <small>₹5,800 / ₹10,000</small>
                    </div>
                    <div className="wp-budget-row">
                      <span>Transportation</span>
                      <div className="wp-track"><span style={{ width: '36%' }} /></div>
                      <small>₹1,800 / ₹5,000</small>
                    </div>
                    <div className="wp-budget-row">
                      <span>Bills &amp; Utilities</span>
                      <div className="wp-track"><span style={{ width: '74%' }} /></div>
                      <small>₹7,400 / ₹10,000</small>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'diary' && (
              <div className="wp-view">
                <div className="wp-view-head">
                  <div>
                    <small className="wp-eyebrow">PERSONAL DIARY</small>
                    <h3>Private Reflections</h3>
                  </div>
                  <span className="wp-tag">Account-private</span>
                </div>
                <div className="wp-diary-list">
                  <article className="wp-diary-card">
                    <div className="wp-diary-meta">
                      <strong>A calmer pace this week</strong>
                      <span className="wp-pill med">Mood: Calm</span>
                    </div>
                    <p>
                      Blocking 30 minutes in the morning before opening messages made the whole
                      afternoon feel much more intentional.
                    </p>
                    <small>Today · #routine #focus</small>
                  </article>
                  <article className="wp-diary-card">
                    <div className="wp-diary-meta">
                      <strong>Monthly finance check-in</strong>
                      <span className="wp-pill done">Mood: Grateful</span>
                    </div>
                    <p>
                      Cancelled two unused subscriptions and stayed comfortably under the dining
                      budget for the month.
                    </p>
                    <small>3 days ago · #finance #habits</small>
                  </article>
                </div>
              </div>
            )}

            {activeTab === 'calendar' && (
              <div className="wp-view">
                <div className="wp-view-head">
                  <div>
                    <small className="wp-eyebrow">CALENDAR</small>
                    <h3>Tasks, Diary &amp; Renewals</h3>
                  </div>
                  <span className="wp-tag">This Month</span>
                </div>
                <div className="wp-panel">
                  <div className="wp-cal-grid">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                      <div key={d} className="wp-cal-head">{d}</div>
                    ))}
                    {Array.from({ length: 14 }, (_, i) => i + 1).map((day) => (
                      <div key={day} className={`wp-cal-cell ${day === 13 ? 'is-today' : ''}`}>
                        <span>{day}</span>
                        {day === 13 && <small className="wp-cal-badge">2 tasks</small>}
                        {day === 10 && <small className="wp-cal-badge sub">Renewal</small>}
                        {day === 6 && <small className="wp-cal-badge diary">Diary</small>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'reports' && (
              <div className="wp-view">
                <div className="wp-view-head">
                  <div>
                    <small className="wp-eyebrow">REPORTS &amp; ANALYTICS</small>
                    <h3>Monthly Summary</h3>
                  </div>
                  <span className="wp-tag">Last 90 days</span>
                </div>
                <div className="wp-kpi-row">
                  <div className="wp-kpi">
                    <span>Savings rate</span>
                    <strong>73%</strong>
                    <small>Healthy surplus</small>
                  </div>
                  <div className="wp-kpi">
                    <span>Task completion</span>
                    <strong>84%</strong>
                    <small>21 of 25 tasks</small>
                  </div>
                  <div className="wp-kpi">
                    <span>Top category</span>
                    <strong>Bills</strong>
                    <small>26% of spending</small>
                  </div>
                </div>
                <div className="wp-panel">
                  <div className="wp-panel-head"><strong>Monthly Cash Flow</strong></div>
                  <div className="wp-bars">
                    <div className="wp-bar-col"><div className="wp-bar" style={{ height: '62%' }} /><small>Oct</small></div>
                    <div className="wp-bar-col"><div className="wp-bar" style={{ height: '78%' }} /><small>Nov</small></div>
                    <div className="wp-bar-col"><div className="wp-bar is-accent" style={{ height: '90%' }} /><small>Dec</small></div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'assistant' && (
              <div className="wp-view">
                <div className="wp-view-head">
                  <div>
                    <small className="wp-eyebrow">PRIVATE AI ASSISTANT</small>
                    <h3>Local LifeOS AI Buddy</h3>
                  </div>
                  <span className="wp-tag">Runs locally</span>
                </div>
                <div className="wp-chat-box">
                  <div className="wp-chat-msg user">
                    What should I focus on first today?
                  </div>
                  <div className="wp-chat-msg bot">
                    <Bot size={15} />
                    <div>
                      You have <strong>Send weekly staff update</strong> marked HIGH priority for
                      11:30. Knocking that out after your morning priorities leaves the afternoon
                      clear for your budget review.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <nav className="workspace-preview-actions" aria-label="Open LifeOS pages">
        <Link to={activeMeta.route} className="btn btn-primary">
          Open {activeMeta.label} <ArrowRight size={15} />
        </Link>
        <Link to="/register" className="btn btn-secondary">
          Create your account
        </Link>
      </nav>
      <figcaption>
        Click any item in the preview sidebar or cards above to explore each LifeOS space right here.
      </figcaption>
    </figure>
  );
}
