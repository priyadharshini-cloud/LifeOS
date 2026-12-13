import React from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';

export default function ModulePlaceholderPage({ title, phase, description }) {
  return (
    <DashboardLayout title={title}>
      <div className="card panel module-placeholder" style={{ maxWidth: '720px' }}>
        <span
          style={{
            display: 'inline-block',
            fontSize: '12px',
            fontWeight: 600,
            padding: '4px 10px',
            borderRadius: '999px',
            background: 'var(--brand-soft)',
            color: 'var(--brand-strong)',
            marginBottom: '12px',
          }}
        >
          Scheduled for {phase}
        </span>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', marginBottom: '8px' }}>
          {title}
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
          {description}
        </p>
        <Link to="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </DashboardLayout>
  );
}
