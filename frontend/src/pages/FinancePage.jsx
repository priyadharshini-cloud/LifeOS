import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CalendarClock, Plus, Repeat, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { fetchDashboardSummary } from '../services/dashboardService';
import {
  createExpense,
  createIncome,
  createSubscription,
  deleteExpense,
  deleteIncome,
  deleteSubscription,
  fetchBudgets,
  fetchSubscriptions,
  fetchTransactions,
  saveBudget,
  updateSubscriptionStatus,
} from '../services/workspaceService';

function localDate(date = new Date()) {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 10);
}

function nextMonthDate() {
  const now = new Date();
  return localDate(new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()));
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

function formatDate(value) {
  if (!value) return '';
  return new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function errorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

const CATEGORIES = ['Food', 'Transportation', 'Shopping', 'Education', 'Entertainment', 'Healthcare', 'Bills', 'Travel', 'Other'];
const TABS = [
  { to: '/finance', label: 'Overview', end: true },
  { to: '/finance/subscriptions', label: 'Subscriptions', end: true },
];

export default function FinancePage({ section = 'overview' }) {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [entryType, setEntryType] = useState('EXPENSE');
  const [entryFormOpen, setEntryFormOpen] = useState(false);
  const [subscriptionFormOpen, setSubscriptionFormOpen] = useState(false);
  const month = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  const [entryForm, setEntryForm] = useState({
    title: '',
    category: 'Food',
    amount: '',
    date: localDate(),
    notes: '',
  });
  const [budgetForm, setBudgetForm] = useState({ category: 'Food', limitAmount: '' });
  const [subscriptionForm, setSubscriptionForm] = useState({
    name: '',
    provider: '',
    category: 'Productivity',
    billingCycle: 'MONTHLY',
    price: '',
    startDate: localDate(),
    nextPaymentDate: nextMonthDate(),
    paymentMethod: '',
    notes: '',
  });
  const currency = user?.currency || 'INR';
  const isSubscriptions = section === 'subscriptions';

  const loadFinance = useCallback(async () => {
    const monthStart = `${month}-01`;
    const monthEnd = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0);
    const [summaryData, transactionData, subscriptionData, budgetData] = await Promise.all([
      fetchDashboardSummary(),
      fetchTransactions({ from: monthStart, to: localDate(monthEnd) }),
      fetchSubscriptions(),
      fetchBudgets(month),
    ]);
    setSummary(summaryData);
    setTransactions(transactionData.transactions);
    setSubscriptions(subscriptionData.subscriptions);
    setBudgets(budgetData.budgets);
  }, [month]);

  useEffect(() => {
    let active = true;
    loadFinance()
      .catch((requestError) => {
        if (active) setError(errorMessage(requestError, 'Could not load your finance workspace.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadFinance]);

  const handleEntrySubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (entryType === 'INCOME') {
        await createIncome({
          source: entryForm.title,
          amount: entryForm.amount,
          incomeDate: entryForm.date,
          description: entryForm.notes || null,
        });
      } else {
        await createExpense({
          title: entryForm.title,
          category: entryForm.category,
          amount: entryForm.amount,
          expenseDate: entryForm.date,
          notes: entryForm.notes || null,
        });
      }
      setEntryForm({ title: '', category: 'Food', amount: '', date: localDate(), notes: '' });
      setEntryFormOpen(false);
      setNotice(`${entryType === 'INCOME' ? 'Income' : 'Expense'} saved.`);
      await loadFinance();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not save this transaction.'));
    } finally {
      setSaving(false);
    }
  };

  const handleBudgetSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await saveBudget({ category: budgetForm.category, monthYear: month, limitAmount: budgetForm.limitAmount });
      setBudgetForm((current) => ({ ...current, limitAmount: '' }));
      setNotice('Budget saved.');
      await loadFinance();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not save this budget.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSubscriptionSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await createSubscription({
        ...subscriptionForm,
        price: subscriptionForm.price,
        nextPaymentDate: subscriptionForm.nextPaymentDate,
        paymentMethod: subscriptionForm.paymentMethod || null,
        notes: subscriptionForm.notes || null,
      });
      setSubscriptionForm({
        name: '',
        provider: '',
        category: 'Productivity',
        billingCycle: 'MONTHLY',
        price: '',
        startDate: localDate(),
        nextPaymentDate: nextMonthDate(),
        paymentMethod: '',
        notes: '',
      });
      setSubscriptionFormOpen(false);
      setNotice('Subscription added.');
      await loadFinance();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not save this subscription.'));
    } finally {
      setSaving(false);
    }
  };

  const removeTransaction = async (transaction) => {
    if (!window.confirm(`Delete “${transaction.title}”?`)) return;
    setError('');
    try {
      if (transaction.type === 'INCOME') await deleteIncome(transaction.id);
      else await deleteExpense(transaction.id);
      setNotice('Transaction deleted.');
      await loadFinance();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not delete this transaction.'));
    }
  };

  const changeSubscriptionStatus = async (subscription, status) => {
    setError('');
    try {
      await updateSubscriptionStatus(subscription.id, status);
      await loadFinance();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not update this subscription.'));
    }
  };

  const removeSubscription = async (subscription) => {
    if (!window.confirm(`Delete ${subscription.name} from your subscriptions?`)) return;
    setError('');
    try {
      await deleteSubscription(subscription.id);
      setNotice('Subscription deleted.');
      await loadFinance();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not delete this subscription.'));
    }
  };

  const handleBudgetLimitChange = (budget) => {
    setBudgetForm({ category: budget.category, limitAmount: String(budget.limit_amount) });
  };

  return (
    <DashboardLayout title={isSubscriptions ? 'Finance / Subscriptions' : 'Finance'}>
      <header className="workspace-heading">
        <div>
          <span className="eyebrow">YOUR MONEY, IN ONE PLACE</span>
          <h1 className="greeting-title">Finance</h1>
          <p>Everyday spending, budgets, income, and recurring plans—together.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => isSubscriptions ? setSubscriptionFormOpen((open) => !open) : setEntryFormOpen((open) => !open)}>
          <Plus size={16} /> {isSubscriptions ? 'Add subscription' : 'Add transaction'}
        </button>
      </header>

      <nav className="finance-tabs" aria-label="Finance sections">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end} className={({ isActive }) => `finance-tab ${isActive ? 'active' : ''}`}>
            {tab.label}
          </NavLink>
        ))}
      </nav>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      {loading ? (
        <div className="card panel finance-loading">Loading your finance workspace…</div>
      ) : (
        <>
          <section className="finance-metrics" aria-label="Monthly finance summary">
            <article className="card finance-metric">
              <span className="finance-metric-icon income"><TrendingUp size={17} /></span>
              <span className="finance-metric-label">Income this month</span>
              <strong>{formatMoney(summary?.monthlyIncome, currency)}</strong>
            </article>
            <article className="card finance-metric">
              <span className="finance-metric-icon expenses"><TrendingDown size={17} /></span>
              <span className="finance-metric-label">Spending this month</span>
              <strong>{formatMoney(summary?.monthlyExpenses, currency)}</strong>
            </article>
            <article className="card finance-metric">
              <span className="finance-metric-icon subscriptions"><Repeat size={17} /></span>
              <span className="finance-metric-label">Subscriptions / month</span>
              <strong>{formatMoney(summary?.monthlySubscriptions, currency)}</strong>
              <small>{summary?.activeSubscriptionsCount ?? 0} active plans</small>
            </article>
          </section>

          {isSubscriptions ? (
            <>
              {subscriptionFormOpen && (
                <form className="card panel workspace-form subscription-editor" onSubmit={handleSubscriptionSubmit}>
                  <div className="workspace-form-heading">
                    <Repeat size={19} />
                    <div><h2 className="panel-title">Add a recurring plan</h2><p className="workspace-subtitle">Track a real or sample plan and its next renewal.</p></div>
                  </div>
                  <label className="workspace-field"><span>Plan name</span><input className="form-input" required maxLength={120} value={subscriptionForm.name} onChange={(event) => setSubscriptionForm({ ...subscriptionForm, name: event.target.value })} placeholder="e.g. Music streaming" /></label>
                  <label className="workspace-field"><span>Provider</span><input className="form-input" required maxLength={120} value={subscriptionForm.provider} onChange={(event) => setSubscriptionForm({ ...subscriptionForm, provider: event.target.value })} placeholder="e.g. Provider name" /></label>
                  <label className="workspace-field"><span>Category</span><select className="form-input" value={subscriptionForm.category} onChange={(event) => setSubscriptionForm({ ...subscriptionForm, category: event.target.value })}><option>Productivity</option><option>AI tools</option><option>Entertainment</option><option>Music</option><option>Cloud storage</option><option>Other</option></select></label>
                  <label className="workspace-field"><span>Billing cycle</span><select className="form-input" value={subscriptionForm.billingCycle} onChange={(event) => setSubscriptionForm({ ...subscriptionForm, billingCycle: event.target.value })}><option value="MONTHLY">Monthly</option><option value="YEARLY">Yearly</option></select></label>
                  <label className="workspace-field"><span>Price</span><input className="form-input" type="number" min="0.01" step="0.01" required value={subscriptionForm.price} onChange={(event) => setSubscriptionForm({ ...subscriptionForm, price: event.target.value })} /></label>
                  <label className="workspace-field"><span>Start date</span><input className="form-input" type="date" required value={subscriptionForm.startDate} onChange={(event) => setSubscriptionForm({ ...subscriptionForm, startDate: event.target.value })} /></label>
                  <label className="workspace-field"><span>Next renewal</span><input className="form-input" type="date" required value={subscriptionForm.nextPaymentDate} onChange={(event) => setSubscriptionForm({ ...subscriptionForm, nextPaymentDate: event.target.value })} /></label>
                  <label className="workspace-field"><span>Payment method (optional)</span><input className="form-input" maxLength={80} value={subscriptionForm.paymentMethod} onChange={(event) => setSubscriptionForm({ ...subscriptionForm, paymentMethod: event.target.value })} placeholder="Card, UPI…" /></label>
                  <button type="submit" className="btn btn-primary workspace-submit" disabled={saving}>{saving ? 'Saving…' : 'Save subscription'}</button>
                </form>
              )}
              <section className="card panel finance-renewals">
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Your subscriptions</h2>
                    <p className="finance-section-subtitle">Plan names, prices, billing cycles, and renewal dates.</p>
                  </div>
                  <CalendarClock className="finance-section-icon" size={20} />
                </div>
                {subscriptions.length ? (
                  <div className="subscription-table">
                    <div className="subscription-table-head"><span>PLAN</span><span>BILLING</span><span>NEXT PAYMENT</span><span>PRICE</span><span>STATUS</span><span /></div>
                    {subscriptions.map((subscription) => (
                      <article className="subscription-table-row" key={subscription.id}>
                        <div className="subscription-plan"><strong>{subscription.name}</strong><small>{subscription.provider} · {subscription.category}</small></div>
                        <span className="renewal-cycle">{subscription.billing_cycle.toLowerCase()}</span>
                        <span className="renewal-date">{formatDate(subscription.next_payment_date)}</span>
                        <strong className="renewal-price">{formatMoney(subscription.price, currency)}</strong>
                        <select className="status-select" aria-label={`${subscription.name} status`} value={subscription.status} onChange={(event) => changeSubscriptionStatus(subscription, event.target.value)}>
                          <option value="ACTIVE">Active</option><option value="PAUSED">Paused</option><option value="CANCELLED">Cancelled</option>
                        </select>
                        <button type="button" className="icon-button danger-hover" onClick={() => removeSubscription(subscription)} aria-label={`Delete ${subscription.name}`}><Trash2 size={15} /></button>
                      </article>
                    ))}
                  </div>
                ) : <div className="workspace-empty">No plans yet. Add the services you want to keep an eye on.</div>}
              </section>
            </>
          ) : (
            <>
              {entryFormOpen && (
                <form className="card panel workspace-form transaction-editor" onSubmit={handleEntrySubmit}>
                  <div className="workspace-form-heading">
                    {entryType === 'INCOME' ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}
                    <div><h2 className="panel-title">Add a transaction</h2><p className="workspace-subtitle">Keep the record small and useful.</p></div>
                  </div>
                  <label className="workspace-field"><span>Type</span><select className="form-input" value={entryType} onChange={(event) => setEntryType(event.target.value)}><option value="EXPENSE">Expense</option><option value="INCOME">Income</option></select></label>
                  <label className="workspace-field"><span>{entryType === 'INCOME' ? 'Source' : 'What was it?'}</span><input className="form-input" required maxLength={150} value={entryForm.title} onChange={(event) => setEntryForm({ ...entryForm, title: event.target.value })} /></label>
                  {entryType === 'EXPENSE' && <label className="workspace-field"><span>Category</span><select className="form-input" value={entryForm.category} onChange={(event) => setEntryForm({ ...entryForm, category: event.target.value })}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>}
                  <label className="workspace-field"><span>Amount</span><input className="form-input" type="number" min="0.01" step="0.01" required value={entryForm.amount} onChange={(event) => setEntryForm({ ...entryForm, amount: event.target.value })} /></label>
                  <label className="workspace-field"><span>Date</span><input className="form-input" type="date" required value={entryForm.date} onChange={(event) => setEntryForm({ ...entryForm, date: event.target.value })} /></label>
                  <label className="workspace-field workspace-field-wide"><span>Note (optional)</span><input className="form-input" maxLength={2000} value={entryForm.notes} onChange={(event) => setEntryForm({ ...entryForm, notes: event.target.value })} /></label>
                  <button type="submit" className="btn btn-primary workspace-submit" disabled={saving}>{saving ? 'Saving…' : 'Save transaction'}</button>
                </form>
              )}
              <div className="finance-content-grid">
                <section className="card panel">
                  <div className="panel-header">
                    <div><h2 className="panel-title">This month's activity</h2><p className="workspace-subtitle">Income and spending, together.</p></div>
                  </div>
                  {transactions.length ? (
                    <div className="transaction-list">
                      {transactions.map((transaction) => (
                        <article className="transaction-row" key={`${transaction.type}-${transaction.id}`}>
                          <span className={`transaction-type-icon ${transaction.type.toLowerCase()}`}>{transaction.type === 'INCOME' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</span>
                          <span className="transaction-copy"><strong>{transaction.title}</strong><small>{formatDate(transaction.transaction_date)}{transaction.category ? ` · ${transaction.category}` : ''}</small></span>
                          <strong className={`transaction-amount ${transaction.type.toLowerCase()}`}>{transaction.type === 'INCOME' ? '+' : '−'}{formatMoney(transaction.amount, currency)}</strong>
                          <button type="button" className="icon-button danger-hover" onClick={() => removeTransaction(transaction)} aria-label={`Delete ${transaction.title}`}><Trash2 size={14} /></button>
                        </article>
                      ))}
                    </div>
                  ) : <div className="workspace-empty">No transactions recorded for this month. Add income or an expense to get started.</div>}
                </section>

                <aside className="finance-side-stack">
                  <section className="card panel budget-panel">
                    <div className="panel-header">
                      <div><h2 className="panel-title">Monthly budgets</h2><p className="workspace-subtitle">A gentle limit, not a judgment.</p></div>
                    </div>
                    {budgets.length ? budgets.map((budget) => {
                      const used = Math.min(100, Math.round((Number(budget.spent) / Number(budget.limit_amount)) * 100));
                      return (
                        <button type="button" className="budget-row" key={budget.id} onClick={() => handleBudgetLimitChange(budget)}>
                          <span><strong>{budget.category}</strong><small>{formatMoney(budget.spent, currency)} of {formatMoney(budget.limit_amount, currency)}</small></span>
                          <span className="budget-track"><i style={{ width: `${used}%` }} /></span>
                        </button>
                      );
                    }) : <p className="workspace-empty compact">No monthly limits yet.</p>}
                    <form className="budget-form" onSubmit={handleBudgetSubmit}>
                      <select className="form-input" aria-label="Budget category" value={budgetForm.category} onChange={(event) => setBudgetForm({ ...budgetForm, category: event.target.value })}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select>
                      <input className="form-input" aria-label="Monthly limit" type="number" min="0.01" step="0.01" required placeholder="Monthly limit" value={budgetForm.limitAmount} onChange={(event) => setBudgetForm({ ...budgetForm, limitAmount: event.target.value })} />
                      <button type="submit" className="btn btn-secondary" disabled={saving}>{saving ? 'Saving…' : 'Set limit'}</button>
                    </form>
                  </section>

                  <section className="card panel finance-subscription-preview">
                    <div className="panel-header">
                      <div><h2 className="panel-title">Recurring plans</h2><p className="workspace-subtitle">Subscriptions stay inside Finance.</p></div>
                      <Repeat size={18} className="workspace-heading-icon" />
                    </div>
                    {subscriptions.filter((item) => item.status === 'ACTIVE').slice(0, 3).map((subscription) => (
                      <div className="subscription-preview-row" key={subscription.id}>
                        <span><strong>{subscription.name}</strong><small>{formatDate(subscription.next_payment_date)}</small></span>
                        <strong>{formatMoney(subscription.price, currency)}</strong>
                      </div>
                    ))}
                    {!subscriptions.length && <p className="workspace-empty compact">No active subscriptions yet.</p>}
                    <Link to="/finance/subscriptions" className="finance-feature-link">Manage subscriptions <ArrowRight size={14} /></Link>
                  </section>
                </aside>
              </div>
            </>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
