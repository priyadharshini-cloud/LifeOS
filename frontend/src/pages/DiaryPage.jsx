import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Plus, Search, Trash2 } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { createDiaryEntry, deleteDiaryEntry, fetchDiary } from '../services/workspaceService';

function localDate(date = new Date()) {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 10);
}

function formatEntryDate(value) {
  if (!value) return '';
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function errorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

export default function DiaryPage() {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    entryDate: localDate(),
    title: '',
    content: '',
    mood: 'Calm',
    tags: '',
  });

  const loadEntries = useCallback(async (query = search) => {
    const data = await fetchDiary(query);
    setEntries(data.entries);
  }, [search]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetchDiary(search)
        .then((data) => {
          if (active) {
            setEntries(data.entries);
            setError('');
          }
        })
        .catch((requestError) => {
          if (active) setError(errorMessage(requestError, 'Could not load your diary.'));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, search ? 200 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await createDiaryEntry({ ...form, mood: form.mood || null, tags: form.tags || null });
      setForm({ entryDate: localDate(), title: '', content: '', mood: 'Calm', tags: '' });
      setFormOpen(false);
      await loadEntries();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not save your diary entry.'));
    } finally {
      setSaving(false);
    }
  };

  const removeEntry = async (entry) => {
    if (!window.confirm(`Delete “${entry.title}”?`)) return;
    setError('');
    try {
      await deleteDiaryEntry(entry.id);
      await loadEntries();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Could not delete this diary entry.'));
    }
  };

  return (
    <DashboardLayout title="Personal Diary">
      <header className="workspace-heading">
        <div>
          <span className="eyebrow">A PRIVATE PLACE TO PAUSE</span>
          <h1 className="greeting-title">Personal Diary</h1>
          <p>Keep your reflections close, searchable, and just for you.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setFormOpen((open) => !open)}>
          <Plus size={16} /> {formOpen ? 'Close editor' : 'Write an entry'}
        </button>
      </header>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {formOpen && (
        <form className="card panel workspace-form diary-editor" onSubmit={handleSubmit}>
          <div className="workspace-form-heading">
            <BookOpen size={19} />
            <div>
              <h2 className="panel-title">A moment worth remembering</h2>
              <p className="workspace-subtitle">Your entry is private to your account.</p>
            </div>
          </div>
          <label className="workspace-field">
            <span>Date</span>
            <input className="form-input" type="date" required value={form.entryDate} onChange={(event) => setForm({ ...form, entryDate: event.target.value })} />
          </label>
          <label className="workspace-field">
            <span>Mood</span>
            <select className="form-input" value={form.mood} onChange={(event) => setForm({ ...form, mood: event.target.value })}>
              <option>Calm</option>
              <option>Focused</option>
              <option>Grateful</option>
              <option>Hopeful</option>
              <option>Tired</option>
              <option>Unsettled</option>
            </select>
          </label>
          <label className="workspace-field workspace-field-wide">
            <span>Title</span>
            <input className="form-input" required maxLength={180} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Give this entry a title" />
          </label>
          <label className="workspace-field workspace-field-wide">
            <span>Your thoughts</span>
            <textarea className="form-input workspace-textarea diary-content-input" required maxLength={10000} rows={5} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} placeholder="Write freely. This space is yours." />
          </label>
          <label className="workspace-field workspace-field-wide">
            <span>Tags (optional)</span>
            <input className="form-input" maxLength={255} value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} placeholder="work, family, small wins" />
          </label>
          <button type="submit" className="btn btn-primary workspace-submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save entry'}
          </button>
        </form>
      )}

      <section className="card panel diary-entries-panel">
        <div className="panel-header diary-list-header">
          <div>
            <h2 className="panel-title">Your entries</h2>
            <p className="workspace-subtitle">{entries.length} {entries.length === 1 ? 'reflection' : 'reflections'} in your diary</p>
          </div>
          <label className="diary-search">
            <Search size={16} />
            <input aria-label="Search diary entries" placeholder="Search entries" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
        </div>
        {loading ? (
          <p className="workspace-empty">Opening your diary…</p>
        ) : entries.length ? (
          <div className="diary-entry-list">
            {entries.map((entry) => (
              <article className="diary-entry-card" key={entry.id}>
                <div className="diary-entry-topline">
                  <time>{formatEntryDate(entry.entry_date)}</time>
                  {entry.mood && <span className="mood-pill">{entry.mood}</span>}
                </div>
                <div className="diary-entry-title-row">
                  <h3>{entry.title}</h3>
                  <button type="button" className="icon-button danger-hover" onClick={() => removeEntry(entry)} aria-label={`Delete ${entry.title}`}>
                    <Trash2 size={15} />
                  </button>
                </div>
                <p className="diary-entry-content">{entry.content}</p>
                {entry.tags && <div className="diary-tags">{entry.tags.split(',').map((tag) => <span key={tag.trim()}>{tag.trim()}</span>)}</div>}
              </article>
            ))}
          </div>
        ) : (
          <div className="workspace-empty">No entries found. Start with one honest sentence about today.</div>
        )}
      </section>
    </DashboardLayout>
  );
}
