import React from 'react';
import { ArrowUpRight, Check, CircleCheck, Wallet } from 'lucide-react';

export default function AuthShowcase() {
  const today = new Date();

  return (
    <section className="auth-showcase" aria-label="LifeOS daily overview preview">
      <div className="showcase-orb showcase-orb-one" />
      <div className="showcase-orb showcase-orb-two" />
      <div className="showcase-copy">
        <span className="eyebrow">A LITTLE MORE CLARITY, EVERY DAY</span>
        <h2>
          Make space for
          <br />
          <em>what matters.</em>
        </h2>
        <p>Your day, your plans, your money — all in one calm place.</p>
      </div>

      <div className="showcase-cards">
        <article className="preview-card preview-tasks">
          <div className="preview-card-heading">
            <div>
              <strong>Today, at a glance</strong>
              <span>YOUR DAILY RHYTHM</span>
            </div>
            <span className="preview-date">{today.getDate()}</span>
          </div>
          <div className="preview-task is-complete">
            <span className="preview-check"><Check size={12} /></span>
            <span>Review weekly priorities</span>
            <small>9:00</small>
          </div>
          <div className="preview-task">
            <span className="preview-check"><CircleCheck size={12} /></span>
            <span>Plan a little downtime</span>
            <small>11:30</small>
          </div>
          <div className="preview-task">
            <span className="preview-check"><CircleCheck size={12} /></span>
            <span>Log today's expenses</span>
            <small>4:00</small>
          </div>
          <div className="preview-progress"><span /></div>
          <div className="preview-spaces" aria-label="Example dashboard sections">
            <span>Planner</span>
            <span>Finance</span>
            <span>Diary</span>
            <span>Calendar</span>
          </div>
        </article>

        <article className="preview-card preview-finance">
          <div className="preview-card-heading">
            <div>
              <strong>This month</strong>
              <span>A HEALTHIER OVERVIEW</span>
            </div>
            <span className="preview-wallet"><Wallet size={16} /></span>
          </div>
          <strong className="preview-amount">₹40,141</strong>
          <span className="preview-caption">Available after tracked expenses</span>
          <div className="preview-budget"><span /></div>
          <div className="preview-budget-label">
            <strong>Monthly balance</strong>
            <span>INR</span>
          </div>
        </article>

        <article className="preview-win">
          <span className="preview-win-icon"><CircleCheck size={19} /></span>
          <span>
            <small>A small win</small>
            <strong>3 tasks completed</strong>
          </span>
          <ArrowUpRight size={16} />
        </article>
      </div>

      <div className="showcase-footnote">
        <span className="showcase-status" />
        One calm dashboard. Four connected spaces.
      </div>
    </section>
  );
}
