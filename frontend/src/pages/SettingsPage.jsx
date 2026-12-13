import React, { useEffect, useState } from 'react';
import { KeyRound, UserRound, Wallet } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { changePassword } from '../services/authService';

function errorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    currency: user?.currency || 'INR',
  });
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [profileBusy, setProfileBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    setProfile({
      fullName: user?.fullName || '',
      currency: user?.currency || 'INR',
    });
  }, [user]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileBusy(true);
    setProfileError('');
    setProfileSuccess('');
    try {
      await updateProfile(profile);
      setProfileSuccess('Your profile settings have been saved.');
    } catch (requestError) {
      setProfileError(errorMessage(requestError, 'Could not save your profile settings.'));
    } finally {
      setProfileBusy(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    if (password.newPassword !== password.confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }

    setPasswordBusy(true);
    try {
      await changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordSuccess('Your password has been updated.');
    } catch (requestError) {
      setPasswordError(errorMessage(requestError, 'Could not update your password.'));
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <DashboardLayout title="Profile & Settings">
      <main className="settings-page">
        <section className="settings-heading">
          <span className="page-eyebrow">ACCOUNT PREFERENCES</span>
          <h1>Profile &amp; Settings</h1>
          <p>Update your personal details, currency, and account security.</p>
        </section>

        <div className="settings-panels">
          <section className="card panel settings-panel">
            <div className="settings-panel-heading">
              <span className="settings-icon"><UserRound size={18} /></span>
              <div>
                <h2>Profile details</h2>
                <p>Choose how your account appears across LifeOS.</p>
              </div>
            </div>
            <form className="settings-form" onSubmit={saveProfile}>
              <label>
                Full name
                <input
                  type="text"
                  name="fullName"
                  value={profile.fullName}
                  onChange={(event) => setProfile((current) => ({ ...current, fullName: event.target.value }))}
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </label>
              <label>
                Email address
                <input type="email" value={user?.email || ''} readOnly aria-describedby="email-help" />
                <small id="email-help">Your email is your sign-in identity and cannot be changed here.</small>
              </label>
              <label>
                <span className="settings-label-icon"><Wallet size={14} /> Preferred currency</span>
                <select
                  value={profile.currency}
                  onChange={(event) => setProfile((current) => ({ ...current, currency: event.target.value }))}
                >
                  <option value="INR">Indian Rupee (INR)</option>
                  <option value="USD">US Dollar (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                  <option value="GBP">British Pound (GBP)</option>
                </select>
                <small>Used when displaying finance totals and reports.</small>
              </label>
              {profileError && <p className="settings-feedback error" role="alert">{profileError}</p>}
              {profileSuccess && <p className="settings-feedback success" role="status">{profileSuccess}</p>}
              <button className="btn btn-primary" type="submit" disabled={profileBusy}>
                {profileBusy ? 'Saving…' : 'Save profile'}
              </button>
            </form>
          </section>

          <section className="card panel settings-panel">
            <div className="settings-panel-heading">
              <span className="settings-icon security"><KeyRound size={18} /></span>
              <div>
                <h2>Password &amp; security</h2>
                <p>Change the password used to sign in with your email.</p>
              </div>
            </div>
            <form className="settings-form" onSubmit={savePassword}>
              <label>
                Current password
                <input
                  type="password"
                  value={password.currentPassword}
                  onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))}
                  autoComplete="current-password"
                  required
                />
              </label>
              <label>
                New password
                <input
                  type="password"
                  value={password.newPassword}
                  onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))}
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />
                <small>Use at least 8 characters.</small>
              </label>
              <label>
                Confirm new password
                <input
                  type="password"
                  value={password.confirmPassword}
                  onChange={(event) => setPassword((current) => ({ ...current, confirmPassword: event.target.value }))}
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />
              </label>
              <p className="settings-security-note">
                If you created your account with Google and have not set an app password, manage your password through Google.
              </p>
              {passwordError && <p className="settings-feedback error" role="alert">{passwordError}</p>}
              {passwordSuccess && <p className="settings-feedback success" role="status">{passwordSuccess}</p>}
              <button className="btn btn-primary" type="submit" disabled={passwordBusy}>
                {passwordBusy ? 'Updating…' : 'Change password'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </DashboardLayout>
  );
}
