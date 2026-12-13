import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, CheckSquare, Layers, Sparkles, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { fetchDashboardSummary } from '../services/dashboardService';
import { fetchPlanner, seedDemoData } from '../services/workspaceService';

function localDate(date = new Date()) {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 10);
}

function formatMoney(amount, currency) {
  const value = Number(amount || 0);
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(0)}`;
  }
}

function errorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

const FEATURES = [
  {
    to: '/planner',
    title: 'Daily Planner',
    text: 'Plan tasks and routines around your day.',
    icon: CheckSquare,
    tone: 'planner',
  },
  {
    to: '/finance',
    title: 'Finance',
    text: 'Track spending, budgets, and subscriptions.',
    icon: Wallet,
    tone: 'finance',
  },
  {
    to: '/diary',
    title: 'Personal Diary',
    text: 'Keep private notes and daily reflections.',
    icon: BookOpen,
    tone: 'diary',
  },
  {
    to: '/calendar',
    title: 'Calendar',
    text: 'See your plans and important dates together.',
    icon: CalendarDays,
    tone: 'calendar',
  },
  {
    to: '/assistant',
    title: 'Private AI Assistant',
    text: 'Get help with your day from your local AI model.',
    icon: Sparkles,
    tone: 'assistant',
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [planner, setPlanner] = useState({ tasks: [], routines: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [seeding, setSeeding] = useState(false);
  const today = localDate();

  const loadOverview = useCallback(async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const [summaryData, plannerData] = await Promise.all([
      fetchDashboardSummary(),
      fetchPlanner({ from: today, to: localDate(tomorrow) }),
    ]);
    setSummary(summaryData);
    setPlanner(plannerData);
  }, [today]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchDashboardSummary(),
      fetchPlanner({ from: today, to: localDate(new Date(Date.now() + 86400000)) }),
    ])
      .then(([summaryData, plannerData]) => {
        if (active) {
          setSummary(summaryData);
          setPlanner(plannerData);
        }
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError, 'Could not load your workspace.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [today]);

  const tasksToday = planner.tasks.filter((task) => task.task_date === today);
  const completedTasks = tasksToday.filter((task) => task.status === 'COMPLETED').length;
  const completion = tasksToday.length ? Math.round((completedTasks / tasksToday.length) * 100) : 0;
  const monthlyBalance = Number(summary?.monthlyIncome || 0) - Number(summary?.monthlyExpenses || 0);
  const hasWorkspaceData = Boolean(
    summary && (
      summary.pendingTasksCount
      || summary.todayTasksCount
      || Number(summary.monthlyIncome)
      || Number(summary.monthlyExpenses)
      || summary.activeSubscriptionsCount
      || summary.recentDiaryEntry
    )
  );
  const currency = user?.currency || 'INR';

  const handleSeed = async () => {
    setSeeding(true);
    setError('');
    setNotice('');
    try {
      const result = await seedDemoData();
      setNotice(result.message);
      await loadOverview();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not add sample records.'));
    } finally {
      setSeeding(false);
    }
  };

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <DashboardLayout title="Dashboard">
      <header className="greeting-row dashboard-welcome">
        <div>
          <div className="greeting-date">{todayLabel}</div>
          <h1 className="greeting-title">Good day, {user?.fullName?.split(' ')[0] || 'there'}.</h1>
          <p className="greeting-sub">A calm place to see what matters today.</p>
        </div>
        <Link to="/planner" className="btn btn-primary">
          <CheckSquare size={15} /> Plan my day
        </Link>
      </header>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      {!loading && (
        <section className="sample-data-banner">
          <div>
            <strong>{hasWorkspaceData ? 'Want a little more to explore?' : 'Want to see LifeOS with sample content?'}</strong>
            <p>
              {hasWorkspaceData
                ? 'Add a few realistic examples to your planner, finance, diary, and calendar. Your existing records stay unchanged.'
                : 'Add a small, editable preview across your planner, finance, subscriptions, diary, and calendar.'}
            </p>
          </div>
          <button type="button" className="btn btn-secondary" disabled={seeding} onClick={handleSeed}>
            <Layers size={15} /> {seeding ? 'Adding sample…' : hasWorkspaceData ? 'Add sample details' : 'Load sample workspace'}
          </button>
        </section>
      )}

      <section className="dashboard-stat-grid" aria-label="Today's overview">
        <article className="card dashboard-stat">
          <span className="dashboard-stat-icon brand"><CheckSquare size={17} /></span>
          <span className="dashboard-stat-label">Tasks for today</span>
          <strong>{loading ? '—' : tasksToday.length}</strong>
          <small>{completedTasks} completed</small>
        </article>
        <article className="card dashboard-stat">
          <span className="dashboard-stat-icon lavender"><CheckCircle2 size={17} /></span>
          <span className="dashboard-stat-label">Daily progress</span>
          <strong>{loading ? '—' : `${completion}%`}</strong>
          <div className="progress-track"><div className="progress-fill" style={{ width: `${completion}%` }} /></div>
        </article>
        <article className="card dashboard-stat">
          <span className="dashboard-stat-icon gold"><Wallet size={17} /></span>
          <span className="dashboard-stat-label">Monthly balance</span>
          <strong>{loading ? '—' : formatMoney(monthlyBalance, currency)}</strong>
          <small>Income less spending</small>
        </article>
      </section>

      <section className="dashboard-home-grid">
        <article className="card panel dashboard-today-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">A GENTLE START</span>
              <h2 className="panel-title">Today, at a glance</h2>
            </div>
            <Link to="/planner" className="panel-link">Open planner <ArrowRight size={14} /></Link>
          </div>
          {loading ? (
            <p className="workspace-empty">Loading today's plan…</p>
          ) : tasksToday.length ? (
            <div className="dashboard-agenda">
              {tasksToday.slice(0, 4).map((task) => (
                <div className="dashboard-agenda-row" key={task.id}>
                  <span className={`agenda-dot ${task.status === 'COMPLETED' ? 'done' : ''}`} />
                  <span className={task.status === 'COMPLETED' ? 'is-completed' : ''}>{task.title}</span>
                  <small>{task.task_time ? String(task.task_time).slice(0, 5) : 'Anytime'}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="workspace-empty">No tasks planned for today. Keep it open, or add one small step.</div>
          )}
        </article>

        <article className="card panel dashboard-spaces-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">YOUR WORKSPACE</span>
              <h2 className="panel-title">Choose a space</h2>
            </div>
          </div>
          <div className="dashboard-feature-list">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Link to={feature.to} className="dashboard-feature-link" key={feature.to}>
                  <span className={`dashboard-feature-icon ${feature.tone}`}><Icon size={17} /></span>
                  <span className="dashboard-feature-copy">
                    <strong>{feature.title}</strong>
                    <small>{feature.text}</small>
                  </span>
                  <ArrowRight size={15} className="dashboard-feature-arrow" />
                </Link>
              );
            })}
          </div>
        </article>
      </section>
    </DashboardLayout>
  );
}
