import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LoaderCircle, UserPlus } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { useAuth } from '../context/AuthContext';
import AuthShowcase from '../components/common/AuthShowcase';
import { getPostLoginPath } from '../utils/authRedirect';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const destination = getPostLoginPath(location.state?.from);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    currency: 'INR',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={destination} replace />;
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.fullName.trim() || !form.email.trim() || !form.password) {
      setError('All required fields must be filled out.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        currency: form.currency,
        password: form.password,
      });
      navigate(destination);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (!err.response
            ? 'Cannot connect to LifeOS backend. Start it with backend/run-local.ps1 and verify your PostgreSQL setup.'
            : 'Registration failed. Please try again.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="auth-page-shell register-page-shell">
        <AuthShowcase />
        <div className="auth-wrapper">
          <div className="card auth-card">
            <div className="auth-header">
              <span className="eyebrow auth-eyebrow">YOUR SPACE STARTS HERE</span>
              <h1 className="auth-title">Create your account.</h1>
              <p className="auth-subtitle">
                Bring your plans, finances, and everyday moments together.
              </p>
            </div>

            {error && <div className="alert alert-error" role="alert">{error}</div>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="reg-name" className="form-label">
                  Full name
                </label>
                <input
                  id="reg-name"
                  name="fullName"
                  type="text"
                  className="form-input"
                  placeholder="Your name"
                  value={form.fullName}
                  onChange={handleChange}
                  autoComplete="name"
                />
              </div>

              <div className="form-group">
                <label htmlFor="reg-email" className="form-label">
                  Email address
                </label>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
              </div>

              <div className="form-group">
                <label htmlFor="reg-currency" className="form-label">
                  Preferred currency
                </label>
                <select
                  id="reg-currency"
                  name="currency"
                  className="form-input"
                  value={form.currency}
                  onChange={handleChange}
                >
                  <option value="INR">INR (₹) — Indian Rupee</option>
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="GBP">GBP (£) — British Pound</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="reg-password" className="form-label">
                  Password (min. 8 characters)
                </label>
                <div className="password-field">
                  <input
                    id="reg-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    placeholder="Create a strong password"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="reg-confirm" className="form-label">
                  Confirm password
                </label>
                <input
                  id="reg-confirm"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block auth-submit-btn" disabled={submitting}>
                {submitting ? <LoaderCircle className="motion-spin" size={16} /> : <UserPlus size={16} />}
                {submitting ? 'Creating Account...' : 'Create account'}
              </button>
            </form>

            <div className="auth-footer">
              Already have an account? <Link to="/login" state={location.state}>Sign in</Link>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
