import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import WorkspacePreview from '../components/common/WorkspacePreview';

const MODULES = [
  {
    icon: CheckSquare,
    title: 'Daily Planner & Routines',
    description: 'Organize morning, afternoon, and evening routines.',
  },
  {
    icon: Wallet,
    title: 'Personal Finance',
    description: 'Track income, spending, budgets, and recurring subscriptions.',
  },
  {
    icon: BookOpen,
    title: 'Private Digital Diary',
    description: 'Distraction-free personal journal.',
  },
  {
    icon: Sparkles,
    title: 'Private AI Assistant',
    description: 'Get help with your day from an AI model running locally on your computer.',
  },
];

export default function LandingPage() {
  return (
    <PublicLayout>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="hero-pill">
              <ShieldCheck size={14} />
              A PERSONAL SPACE FOR YOUR EVERYDAY
            </span>

            <h1 className="hero-heading">
              Make space for <em>what matters.</em>
            </h1>

            <p className="hero-description">
              Your day, your plans, your money — thoughtfully brought together in one calm place.
            </p>

            <div className="hero-cta-row">
              <Link to="/register" className="btn btn-primary">
                Start your LifeOS <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="btn btn-secondary">
                Sign in
              </Link>
            </div>
            <div className="hero-trust-note">
              <span><ShieldCheck size={15} /> Private by design</span>
              <span className="trust-divider" />
              <span>Made for a more intentional day</span>
            </div>
          </div>

          <div className="home-preview" aria-label="Preview of the LifeOS daily overview">
            <div className="home-preview-orb" />
            <article className="home-preview-card home-preview-agenda">
              <div className="home-card-heading">
                <span>
                  <strong>Today, at a glance</strong>
                  <small>YOUR DAILY OVERVIEW</small>
                </span>
                <Calendar size={17} />
              </div>
              <div className="home-agenda-item is-done">
                <i><CheckSquare size={13} /></i>
                <span>Review weekly priorities</span>
                <small>9:00</small>
              </div>
              <div className="home-agenda-item">
                <i><span /></i>
                <span>Plan a little downtime</span>
                <small>11:30</small>
              </div>
              <div className="home-agenda-item">
                <i><span /></i>
                <span>Log today's expenses</span>
                <small>4:00</small>
              </div>
              <div className="home-agenda-progress"><span /></div>
            </article>

            <article className="home-preview-card home-preview-budget">
              <div className="home-budget-icon"><Wallet size={16} /></div>
              <span className="home-budget-label">MONTHLY SPENDING</span>
              <strong>₹22,359</strong>
              <div className="home-budget-track"><span /></div>
              <span className="home-budget-foot">On track <small>45% of budget</small></span>
            </article>

            <div className="home-preview-note">
              <span><Sparkles size={16} /></span>
              <div><small>A small win</small><strong>3 tasks completed</strong></div>
            </div>
            <div className="home-preview-caption">A calmer way to stay on top of life.</div>
          </div>
        </div>
      </section>

      <section id="modules" className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow section-eyebrow">A PLACE FOR ALL YOUR MOVING PARTS</span>
            <h2 className="section-title">A little more clarity, every day.</h2>
            <p className="section-sub">
              Your plans, finances, diary, and private AI assistant brought together in one workspace.
            </p>
          </div>

          <div className="modules-grid">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <article key={mod.title} className="card module-card">
                  <div className="module-icon">
                    <Icon size={20} />
                  </div>
                  <h3>{mod.title}</h3>
                  <p>{mod.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="workspace-preview" className="section-block workspace-preview-section">
        <div className="container">
          <div className="section-header workspace-preview-heading">
            <span className="eyebrow section-eyebrow">A LOOK INSIDE LIFEOS</span>
            <h2 className="section-title">Your whole day, in one calm view.</h2>
            <p className="section-sub">
              Explore the dashboard right here — click any section in the preview sidebar or cards to switch views.
            </p>
          </div>
          <WorkspacePreview />
        </div>
      </section>

      <section id="architecture" className="section-block" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="card architecture-card">
            <div>
              <span className="eyebrow architecture-eyebrow">
                <Calendar size={14} /> BUILT WITH CARE
              </span>
              <h3>Private, personal, and made to feel like yours.</h3>
              <p>
                Your LifeOS workspace brings your routines and reflections together while keeping
                your personal information protected.
              </p>
            </div>
            <Link to="/register" className="btn btn-primary">
              Create your account <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}