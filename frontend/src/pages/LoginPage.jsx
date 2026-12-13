import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckSquare, Eye, EyeOff, LoaderCircle, LogIn, ShieldCheck, Wallet } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { useAuth } from '../context/AuthContext';
import AuthShowcase from '../components/common/AuthShowcase';
import { getPostLoginPath } from '../utils/authRedirect';

export default function LoginPage() {
  const { user, login, loginWithGoogle } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const destination = getPostLoginPath(location.state?.from);
  const googleButtonRef = useRef(null);
  const googleCallbackRef = useRef(null);

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const handleGoogleCredential = async (response) => {
    if (!response.credential) {
      setError('Google sign-in did not return a credential. Please try again.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await loginWithGoogle(response.credential);
      navigate(destination);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (!err.response
            ? 'Cannot connect to LifeOS backend. Start it with backend/run-local.ps1 and verify your PostgreSQL setup.'
            : 'Unable to sign in with Google. Please try again.'),
      );
    } finally {
      setSubmitting(false);
    }
  };
  googleCallbackRef.current = handleGoogleCredential;

  useEffect(() => {
    if (!googleClientId || !googleButtonRef.current) return undefined;

    let active = true;
    const renderGoogleButton = () => {
      if (!active || !window.google?.accounts?.id || !googleButtonRef.current) return;

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response) => googleCallbackRef.current(response),
      });
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: Math.min(400, googleButtonRef.current.clientWidth),
      });
    };
    const handleScriptError = () => {
      if (active) setError('Google sign-in could not load. Check your internet connection and try again.');
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return () => {
        active = false;
      };
    }

    let script = document.getElementById('google-identity-services');
    if (!script) {
      script = document.createElement('script');
      script.id = 'google-identity-services';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
    }

    script.addEventListener('load', renderGoogleButton);
    script.addEventListener('error', handleScriptError);
    if (!script.isConnected) document.head.appendChild(script);

    return () => {
      active = false;
      script.removeEventListener('load', renderGoogleButton);
      script.removeEventListener('error', handleScriptError);
    };
  }, [googleClientId]);

  if (user) {
    return <Navigate to={destination} replace />;
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(destination);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (!err.response
            ? 'Cannot connect to LifeOS backend. Start it with backend/run-local.ps1 and verify your PostgreSQL setup.'
            : 'Unable to sign in. Please check your credentials.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="auth-page-shell login-page-shell">
        <AuthShowcase />
        <div className="auth-wrapper">
          <div className="card auth-card">
            <div className="auth-header">
              <span className="eyebrow auth-eyebrow">WELCOME BACK</span>
              <h1 className="auth-title">Good to see you.</h1>
              <p className="auth-subtitle">Sign in to pick up where you left off.</p>
            </div>

            {error && <div className="alert alert-error" role="alert">{error}</div>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group login-field">
                <label htmlFor="login-email" className="form-label">
                  Email address
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
              </div>

              <div className="form-group login-field">
                <label htmlFor="login-password" className="form-label">
                  Password
                </label>
                <div className="password-field">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="current-password"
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

              <button type="submit" className="btn btn-primary btn-block auth-submit-btn" disabled={submitting}>
                {submitting ? <LoaderCircle className="motion-spin" size={16} /> : <LogIn size={16} />}
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div className="auth-divider"><span>or continue with</span></div>
            {googleClientId ? (
              <div className="google-signin-button" ref={googleButtonRef} />
            ) : (
              <p className="google-signin-setup">
                Google sign-in isn’t configured yet. Run <code>npm run dev</code> from the project
                root and enter your Google Web client ID when prompted. Authorize
                {' '}<code>http://localhost:5173</code> in Google Cloud.
              </p>
            )}

            <div className="auth-footer">
              New to LifeOS? <Link to="/register" state={location.state}>Create an account</Link>
            </div>
          </div>
        </div>
      </div>
      <section className="login-info-section" aria-labelledby="login-info-title">
        <div className="container">
          <div className="login-info-heading">
            <span className="eyebrow">A LITTLE MORE ROOM FOR WHAT MATTERS</span>
            <h2 id="login-info-title">More than a to-do list.</h2>
            <p>LifeOS gives your plans, finances, and reflections a thoughtful place to live together.</p>
          </div>

          <div className="login-info-grid">
            <article className="login-info-card">
              <span className="login-info-icon planner"><CheckSquare size={18} /></span>
              <h3>Make the day feel manageable</h3>
              <p>Keep tasks, routines, and important dates in view without losing the little details.</p>
            </article>
            <article className="login-info-card">
              <span className="login-info-icon finance"><Wallet size={18} /></span>
              <h3>See where your money goes</h3>
              <p>Bring spending, budgets, income, and subscriptions together in your Finance space.</p>
            </article>
            <article className="login-info-card">
              <span className="login-info-icon diary"><BookOpen size={18} /></span>
              <h3>Keep a space for yourself</h3>
              <p>Save personal reflections in your diary and bring dated entries into your calendar.</p>
            </article>
          </div>

          <div className="login-info-bottom">
            <span><ShieldCheck size={17} /> Your workspace is tied to your signed-in account.</span>
            <Link to="/register" className="login-info-link">
              Create your workspace <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
