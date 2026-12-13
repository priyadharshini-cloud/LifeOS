import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { fetchCalendar } from '../services/workspaceService';

function localDate(date) {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 10);
}

function formatTime(value) {
  if (!value) return '';
  return new Date(`1970-01-01T${String(value).slice(0, 8)}`).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function eventDateLabel(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

const EVENT_LABELS = {
  TASK: 'Task',
  ROUTINE: 'Routine',
  DIARY: 'Diary',
  SUBSCRIPTION: 'Renewal',
};

export default function CalendarPage() {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(localDate(new Date()));
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const range = useMemo(() => ({
    from: localDate(new Date(month.getFullYear(), month.getMonth(), 1)),
    to: localDate(new Date(month.getFullYear(), month.getMonth() + 1, 0)),
  }), [month]);

  useEffect(() => {
    let active = true;
    fetchCalendar(range)
      .then((data) => {
        if (active) setEvents(data.events);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load your calendar.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const leadingDays = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const dayCells = [
    ...Array.from({ length: leadingDays }, (_, index) => ({ key: `blank-${index}`, blank: true })),
    ...Array.from({ length: daysInMonth }, (_, index) => {
      const date = localDate(new Date(month.getFullYear(), month.getMonth(), index + 1));
      return { key: date, date, day: index + 1 };
    }),
  ];
  const eventDates = new Set(events.map((event) => String(event.event_date).slice(0, 10)));
  const selectedEvents = events.filter((event) => String(event.event_date).slice(0, 10) === selectedDate);
  const monthLabel = month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const changeMonth = (offset) => {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setLoading(true);
    setError('');
    setMonth(nextMonth);
    setSelectedDate(localDate(nextMonth));
  };

  return (
    <DashboardLayout title="Calendar">
      <header className="workspace-heading">
        <div>
          <span className="eyebrow">YOUR TIME, IN VIEW</span>
          <h1 className="greeting-title">Calendar</h1>
          <p>Tasks, routines, diary dates, and subscription renewals in one place.</p>
        </div>
        <CalendarDays size={23} className="workspace-heading-icon" />
      </header>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="calendar-layout">
        <section className="card panel calendar-month-panel">
          <div className="calendar-toolbar">
            <div>
              <span className="eyebrow">YOUR MONTH</span>
              <h2>{monthLabel}</h2>
            </div>
            <div className="calendar-month-buttons">
              <button type="button" className="icon-button" aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></button>
              <button type="button" className="icon-button" aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={18} /></button>
            </div>
          </div>
          <div className="calendar-grid calendar-weekdays">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="calendar-grid calendar-days">
            {dayCells.map((cell) => cell.blank ? (
              <span className="calendar-day blank" key={cell.key} />
            ) : (
              <button
                type="button"
                key={cell.key}
                className={`calendar-day ${selectedDate === cell.date ? 'selected' : ''} ${localDate(new Date()) === cell.date ? 'today' : ''}`}
                onClick={() => setSelectedDate(cell.date)}
                aria-label={`${cell.date}${eventDates.has(cell.date) ? ', has events' : ''}`}
              >
                <span>{cell.day}</span>
                {eventDates.has(cell.date) && <i />}
              </button>
            ))}
          </div>
          <div className="calendar-legend">
            <span><i className="legend-task" /> Planner</span>
            <span><i className="legend-routine" /> Routine</span>
            <span><i className="legend-renewal" /> Renewal</span>
          </div>
        </section>

        <section className="card panel calendar-agenda-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">YOUR AGENDA</span>
              <h2 className="panel-title">{eventDateLabel(selectedDate)}</h2>
            </div>
          </div>
          {loading ? (
            <p className="workspace-empty">Gathering your plans…</p>
          ) : selectedEvents.length ? (
            <div className="calendar-event-list">
              {selectedEvents.map((event) => (
                <article className={`calendar-event event-${event.type.toLowerCase()}`} key={`${event.type}-${event.id}`}>
                  <span className="calendar-event-time">{formatTime(event.event_time) || 'All day'}</span>
                  <span className="calendar-event-copy">
                    <strong>{event.title}</strong>
                    <small>{EVENT_LABELS[event.type] || event.type}{event.details ? ` · ${String(event.details).toLowerCase()}` : ''}</small>
                  </span>
                </article>
              ))}
            </div>
          ) : (
            <div className="workspace-empty">Nothing on the calendar for this day. Leave a little room for yourself.</div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
