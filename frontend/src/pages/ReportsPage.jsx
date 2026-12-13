import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, CalendarDays, CheckCircle2, CreditCard, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { fetchReport } from '../services/reportsService';

const CHART_COLORS = ['#59456c', '#e3a06b', '#a990bd', '#718a80', '#cb7780', '#8297b4'];

function dateInputValue(date) {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 10);
}

function createDefaultRange() {
  const today = new Date();
  return {
    from: dateInputValue(new Date(today.getFullYear(), today.getMonth() - 5, 1)),
    to: dateInputValue(today),
  };
}

function formatMoney(value, currency) {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      maximumFractionDigits: 0,
    }).format(Number(value || 0));
  } catch {
    return `${currency || 'INR'} ${Number(value || 0).toFixed(0)}`;
  }
}

function formatMonth(value) {
  return new Date(`${value}-01T00:00:00`).toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
  });
}

function errorMessage(error) {
  return error.response?.data?.message || 'Could not load your report. Please try again.';
}

function MetricCard({ icon: Icon, label, value, tone }) {
  return (
    <article className="card panel report-metric">
      <span className={`report-metric-icon ${tone}`}><Icon size={18} /></span>
      <span className="report-metric-label">{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

export default function ReportsPage() {
  const { user } = useAuth();
  const [dateRange, setDateRange] = useState(createDefaultRange);
  const [appliedRange, setAppliedRange] = useState(createDefaultRange);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const currency = report?.currency || user?.currency || 'INR';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetchReport(appliedRange)
      .then((data) => {
        if (active) setReport(data);
      })
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedRange]);

  const updateDate = (key, value) => {
    setDateRange((current) => ({ ...current, [key]: value }));
  };

  const submitRange = (event) => {
    event.preventDefault();
    if (!dateRange.from || !dateRange.to) {
      setError('Choose both a start date and an end date.');
      return;
    }
    if (dateRange.from > dateRange.to) {
      setError('The start date must be on or before the end date.');
      return;
    }
    setAppliedRange({ ...dateRange });
  };

  const summary = report?.summary;
  const categories = report?.spendingByCategory || [];
  const trend = report?.monthlyTrend || [];
  const taskStats = report?.taskStats;
  const subscriptionStats = report?.subscriptionStats;

  return (
    <DashboardLayout title="Reports & Analytics">
      <main className="reports-page">
        <section className="reports-heading">
          <div>
            <span className="page-eyebrow">YOUR OVERVIEW</span>
            <h1>Reports &amp; Analytics</h1>
            <p>Understand your spending, income, subscriptions, and task progress.</p>
          </div>
          <form className="report-date-form" onSubmit={submitRange}>
            <label>
              <span>From</span>
              <input
                type="date"
                value={dateRange.from}
                onChange={(event) => updateDate('from', event.target.value)}
                aria-label="Report start date"
              />
            </label>
            <label>
              <span>To</span>
              <input
                type="date"
                value={dateRange.to}
                onChange={(event) => updateDate('to', event.target.value)}
                aria-label="Report end date"
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              <CalendarDays size={15} />
              {loading ? 'Updating…' : 'Update report'}
            </button>
          </form>
        </section>

        {error && <div className="report-message error" role="alert">{error}</div>}
        {loading && !report && <p className="report-message">Loading your report…</p>}

        {report && (
          <>
            <section className="report-metrics" aria-label="Financial summary">
              <MetricCard icon={TrendingUp} label="Income" value={formatMoney(summary.totalIncome, currency)} tone="income" />
              <MetricCard icon={TrendingDown} label="Expenses" value={formatMoney(summary.totalExpenses, currency)} tone="expenses" />
              <MetricCard icon={Wallet} label="Net balance" value={formatMoney(summary.net, currency)} tone="balance" />
              <MetricCard icon={CreditCard} label="Active subscriptions" value={subscriptionStats.activeCount} tone="subscriptions" />
            </section>

            <section className="report-panels">
              <article className="card panel report-panel report-trend-panel">
                <div className="report-panel-heading">
                  <div>
                    <span className="report-panel-kicker"><BarChart3 size={14} /> CASH FLOW</span>
                    <h2>Income vs. expenses</h2>
                  </div>
                  <span className="report-range-label">{report.from} – {report.to}</span>
                </div>
                {trend.length ? (
                  <div className="report-chart" role="img" aria-label="Monthly income and expense comparison chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trend} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke="var(--border-light)" strokeDasharray="4 5" vertical={false} />
                        <XAxis dataKey="month" tickFormatter={formatMonth} axisLine={false} tickLine={false} />
                        <YAxis width={72} tickFormatter={(value) => formatMoney(value, currency)} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(value, name) => [formatMoney(value, currency), name === 'income' ? 'Income' : 'Expenses']}
                          labelFormatter={formatMonth}
                        />
                        <Bar dataKey="income" name="Income" fill={CHART_COLORS[0]} radius={[5, 5, 0, 0]} />
                        <Bar dataKey="expenses" name="Expenses" fill={CHART_COLORS[1]} radius={[5, 5, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : <p className="report-empty">No cash-flow records in this period.</p>}
              </article>

              <article className="card panel report-panel">
                <div className="report-panel-heading">
                  <div>
                    <span className="report-panel-kicker"><TrendingDown size={14} /> SPENDING</span>
                    <h2>By category</h2>
                  </div>
                </div>
                {categories.length ? (
                  <>
                    <div className="report-chart report-pie-chart" role="img" aria-label="Expenses by category chart">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={categories} dataKey="total" nameKey="category" innerRadius="58%" outerRadius="82%" paddingAngle={3}>
                            {categories.map((item, index) => (
                              <Cell key={item.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value) => formatMoney(value, currency)} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="report-category-list">
                      {categories.map((item, index) => (
                        <li key={item.category}>
                          <span><i style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />{item.category}</span>
                          <strong>{formatMoney(item.total, currency)}</strong>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : <p className="report-empty">No categorized expenses in this period.</p>}
              </article>

              <article className="card panel report-panel">
                <div className="report-panel-heading">
                  <div>
                    <span className="report-panel-kicker"><CheckCircle2 size={14} /> TASKS</span>
                    <h2>Task progress</h2>
                  </div>
                  <strong className="report-percent">{taskStats.completionPercent}%</strong>
                </div>
                <div className="report-progress-track" aria-label={`${taskStats.completionPercent}% of tasks completed`}>
                  <span style={{ width: `${taskStats.completionPercent}%` }} />
                </div>
                {taskStats.total ? (
                  <div className="report-task-counts">
                    <div><strong>{taskStats.completed}</strong><span>Completed</span></div>
                    <div><strong>{taskStats.inProgress}</strong><span>In progress</span></div>
                    <div><strong>{taskStats.pending}</strong><span>Pending</span></div>
                  </div>
                ) : <p className="report-empty">No tasks due in this period.</p>}
              </article>

              <article className="card panel report-panel">
                <div className="report-panel-heading">
                  <div>
                    <span className="report-panel-kicker"><CreditCard size={14} /> RECURRING COSTS</span>
                    <h2>Subscriptions</h2>
                  </div>
                </div>
                <div className="report-subscription-totals">
                  <div><span>Monthly equivalent</span><strong>{formatMoney(subscriptionStats.monthlyEquivalent, currency)}</strong></div>
                  <div><span>Annualized cost</span><strong>{formatMoney(subscriptionStats.annualizedCost, currency)}</strong></div>
                </div>
                {subscriptionStats.byCycle.length ? (
                  <ul className="report-cycle-list">
                    {subscriptionStats.byCycle.map((cycle) => (
                      <li key={cycle.cycle}>
                        <span>{cycle.cycle === 'YEARLY' ? 'Yearly' : 'Monthly'} · {cycle.count}</span>
                        <strong>{formatMoney(cycle.totalPrice, currency)} <small>per {cycle.cycle === 'YEARLY' ? 'year' : 'month'}</small></strong>
                      </li>
                    ))}
                  </ul>
                ) : <p className="report-empty">No active subscriptions yet.</p>}
              </article>
            </section>
          </>
        )}
      </main>
    </DashboardLayout>
  );
}
