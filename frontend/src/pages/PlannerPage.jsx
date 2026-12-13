import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Check, Circle, Clock3, Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import {
  createRoutine,
  createTask,
  deleteRoutine,
  deleteTask,
  fetchPlanner,
  updateRoutineCompletion,
  updateTaskStatus,
} from '../services/workspaceService';

function localDate(date = new Date()) {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 10);
}

const today = localDate();

function messageFrom(error, fallback) {
  return error.response?.data?.message || fallback;
}

function dateLabel(value) {
  if (!value) return '';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export default function PlannerPage() {
  const [planner, setPlanner] = useState({ tasks: [], routines: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    taskDate: today,
    taskTime: '',
    priority: 'MEDIUM',
    category: 'Personal',
  });
  const [routineForm, setRoutineForm] = useState({
    title: '',
    timeOfDay: 'MORNING',
    routineTime: '',
  });

  const loadPlanner = useCallback(async () => {
    const from = new Date();
    from.setDate(from.getDate() - 2);
    const to = new Date();
    to.setDate(to.getDate() + 14);
    const toDateString = (date) => {
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 10);
    };
    const data = await fetchPlanner({ from: toDateString(from), to: toDateString(to) });
    setPlanner(data);
  }, []);

  useEffect(() => {
    loadPlanner()
      .catch((requestError) => setError(messageFrom(requestError, 'Could not load your planner.')))
      .finally(() => setLoading(false));
  }, [loadPlanner]);

  const handleTaskSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await createTask({ ...taskForm, taskTime: taskForm.taskTime || null });
      setTaskForm((current) => ({ ...current, title: '', description: '', taskTime: '' }));
      await loadPlanner();
    } catch (requestError) {
      setError(messageFrom(requestError, 'Could not save this task.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRoutineSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await createRoutine({ ...routineForm, routineTime: routineForm.routineTime || null });
      setRoutineForm((current) => ({ ...current, title: '', routineTime: '' }));
      await loadPlanner();
    } catch (requestError) {
      setError(messageFrom(requestError, 'Could not save this routine.'));
    } finally {
      setSaving(false);
    }
  };

  const changeTaskStatus = async (task) => {
    setError('');
    try {
      await updateTaskStatus(task.id, task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED');
      await loadPlanner();
    } catch (requestError) {
      setError(messageFrom(requestError, 'Could not update the task.'));
    }
  };

  const changeRoutineStatus = async (routine) => {
    setError('');
    try {
      await updateRoutineCompletion(routine.id, !routine.is_completed_today);
      await loadPlanner();
    } catch (requestError) {
      setError(messageFrom(requestError, 'Could not update the routine.'));
    }
  };

  const removeTask = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    setError('');
    try {
      await deleteTask(id);
      await loadPlanner();
    } catch (requestError) {
      setError(messageFrom(requestError, 'Could not delete the task.'));
    }
  };

  const removeRoutine = async (id) => {
    if (!window.confirm('Delete this routine?')) return;
    setError('');
    try {
      await deleteRoutine(id);
      await loadPlanner();
    } catch (requestError) {
      setError(messageFrom(requestError, 'Could not delete the routine.'));
    }
  };

  const routinesByTime = ['MORNING', 'AFTERNOON', 'EVENING'].map((timeOfDay) => ({
    timeOfDay,
    items: planner.routines.filter((routine) => routine.time_of_day === timeOfDay),
  }));

  return (
    <DashboardLayout title="Daily Planner">
      <header className="workspace-heading">
        <div>
          <span className="eyebrow">MAKE ROOM FOR WHAT MATTERS</span>
          <h1 className="greeting-title">Daily Planner</h1>
          <p>Shape a realistic day with a few clear priorities and routines that fit.</p>
        </div>
      </header>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="workspace-two-column">
        <section className="card panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Tasks</h2>
              <p className="workspace-subtitle">A short view of what is done and what is next.</p>
            </div>
            <CalendarDays size={20} className="workspace-heading-icon" />
          </div>
          <form className="workspace-form" onSubmit={handleTaskSubmit}>
            <label className="workspace-field workspace-field-wide">
              <span>Task</span>
              <input
                className="form-input"
                required
                maxLength={150}
                placeholder="What would you like to get done?"
                value={taskForm.title}
                onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
              />
            </label>
            <label className="workspace-field">
              <span>Date</span>
              <input
                className="form-input"
                type="date"
                required
                value={taskForm.taskDate}
                onChange={(event) => setTaskForm({ ...taskForm, taskDate: event.target.value })}
              />
            </label>
            <label className="workspace-field">
              <span>Time</span>
              <input
                className="form-input"
                type="time"
                value={taskForm.taskTime}
                onChange={(event) => setTaskForm({ ...taskForm, taskTime: event.target.value })}
              />
            </label>
            <label className="workspace-field">
              <span>Priority</span>
              <select
                className="form-input"
                value={taskForm.priority}
                onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </label>
            <label className="workspace-field">
              <span>Category</span>
              <input
                className="form-input"
                maxLength={60}
                value={taskForm.category}
                onChange={(event) => setTaskForm({ ...taskForm, category: event.target.value })}
              />
            </label>
            <label className="workspace-field workspace-field-wide">
              <span>Note (optional)</span>
              <textarea
                className="form-input workspace-textarea"
                maxLength={2000}
                rows={2}
                value={taskForm.description}
                onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })}
              />
            </label>
            <button type="submit" className="btn btn-primary workspace-submit" disabled={saving}>
              <Plus size={16} /> {saving ? 'Saving…' : 'Add task'}
            </button>
          </form>

          <div className="workspace-list">
            {loading ? (
              <p className="workspace-empty">Loading your tasks…</p>
            ) : planner.tasks.length ? planner.tasks.map((task) => (
              <article className="workspace-row" key={task.id}>
                <button
                  type="button"
                  className={`workspace-check ${task.status === 'COMPLETED' ? 'checked' : ''}`}
                  onClick={() => changeTaskStatus(task)}
                  aria-label={task.status === 'COMPLETED' ? `Reopen ${task.title}` : `Complete ${task.title}`}
                >
                  {task.status === 'COMPLETED' ? <Check size={14} /> : <Circle size={14} />}
                </button>
                <div className="workspace-row-copy">
                  <strong className={task.status === 'COMPLETED' ? 'is-completed' : ''}>{task.title}</strong>
                  <span>{dateLabel(task.task_date)}{task.task_time ? ` · ${String(task.task_time).slice(0, 5)}` : ''} · {task.category}</span>
                </div>
                <span className={`priority-pill priority-${task.priority.toLowerCase()}`}>{task.priority.toLowerCase()}</span>
                <button type="button" className="icon-button danger-hover" onClick={() => removeTask(task.id)} aria-label={`Delete ${task.title}`}>
                  <Trash2 size={15} />
                </button>
              </article>
            )) : <p className="workspace-empty">Your task list is clear. Add one small next step above.</p>}
          </div>
        </section>

        <section className="card panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Routines</h2>
              <p className="workspace-subtitle">Gentle anchors for morning, afternoon, and evening.</p>
            </div>
            <Clock3 size={20} className="workspace-heading-icon" />
          </div>

          {routinesByTime.map((group) => (
            <div className="routine-group" key={group.timeOfDay}>
              <h3>{group.timeOfDay.toLowerCase()}</h3>
              {group.items.length ? group.items.map((routine) => (
                <article className="routine-row" key={routine.id}>
                  <button
                    type="button"
                    className={`workspace-check ${routine.is_completed_today ? 'checked' : ''}`}
                    onClick={() => changeRoutineStatus(routine)}
                    aria-label={`${routine.is_completed_today ? 'Unmark' : 'Mark'} ${routine.title}`}
                  >
                    {routine.is_completed_today ? <Check size={14} /> : <Circle size={14} />}
                  </button>
                  <span>{routine.title}</span>
                  <small>{routine.routine_time ? String(routine.routine_time).slice(0, 5) : ''}</small>
                  <button type="button" className="icon-button danger-hover" onClick={() => removeRoutine(routine.id)} aria-label={`Delete ${routine.title}`}>
                    <Trash2 size={14} />
                  </button>
                </article>
              )) : <p className="routine-empty">No routine added for this part of the day.</p>}
            </div>
          ))}

          <form className="workspace-form routine-form" onSubmit={handleRoutineSubmit}>
            <label className="workspace-field workspace-field-wide">
              <span>New routine</span>
              <input
                className="form-input"
                required
                maxLength={150}
                placeholder="A small habit you want to keep"
                value={routineForm.title}
                onChange={(event) => setRoutineForm({ ...routineForm, title: event.target.value })}
              />
            </label>
            <label className="workspace-field">
              <span>Part of day</span>
              <select
                className="form-input"
                value={routineForm.timeOfDay}
                onChange={(event) => setRoutineForm({ ...routineForm, timeOfDay: event.target.value })}
              >
                <option value="MORNING">Morning</option>
                <option value="AFTERNOON">Afternoon</option>
                <option value="EVENING">Evening</option>
              </select>
            </label>
            <label className="workspace-field">
              <span>Time (optional)</span>
              <input
                className="form-input"
                type="time"
                value={routineForm.routineTime}
                onChange={(event) => setRoutineForm({ ...routineForm, routineTime: event.target.value })}
              />
            </label>
            <button type="submit" className="btn btn-secondary workspace-submit" disabled={saving}>
              <Plus size={16} /> Add routine
            </button>
          </form>
        </section>
      </div>
    </DashboardLayout>
  );
}
