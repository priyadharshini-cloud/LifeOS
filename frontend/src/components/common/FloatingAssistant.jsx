import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LoaderCircle, Send, Trash2, X } from 'lucide-react';
import {
  clearAssistantMessages,
  getAssistantErrorMessage,
  loadAssistantMessages,
  saveAssistantMessages,
  streamAssistantChat,
} from '../../services/assistantService';

const BUDDY_STARTERS = [
  'What should I prioritize today?',
  'Summarize my upcoming tasks & renewals.',
  'How is my monthly budget looking?',
];

function LifeOsBuddyIcon({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lifeosBuddyGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#59456c" />
          <stop offset="100%" stopColor="#3b304c" />
        </linearGradient>
      </defs>
      <path
        d="M24 5C14.6 5 8 11.8 8 21.5C8 29.8 12.2 35.5 18.2 37.8L24 43L29.8 37.8C35.8 35.5 40 29.8 40 21.5C40 11.8 33.4 5 24 5Z"
        fill="url(#lifeosBuddyGrad)"
      />
      <path
        d="M11 21C11 13.8 16.5 8.5 24 8.5C31.5 8.5 37 13.8 37 21"
        stroke="#e3a06b"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <rect x="6" y="18" width="5" height="9" rx="2.5" fill="#e3a06b" />
      <rect x="37" y="18" width="5" height="9" rx="2.5" fill="#e3a06b" />
      <circle cx="19" cy="22" r="2.6" fill="#fffdfa" />
      <circle cx="29" cy="22" r="2.6" fill="#fffdfa" />
      <circle cx="19.7" cy="21.4" r="0.9" fill="#3b304c" />
      <circle cx="29.7" cy="21.4" r="0.9" fill="#3b304c" />
      <path
        d="M20.5 27.5C21.6 29 23 29.6 24 29.6C25 29.6 26.4 29 27.5 27.5"
        stroke="#f8eadb"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function FloatingAssistant() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadAssistantMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      setMessages(loadAssistantMessages());
    }
  }, [open]);

  useEffect(() => {
    saveAssistantMessages(messages);
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, loading, open]);

  if (location.pathname === '/assistant') {
    return null;
  }

  function handleClear() {
    if (loading) return;
    setMessages([]);
    setError('');
    clearAssistantMessages();
  }

  async function handleSend(event, prompt = input) {
    event?.preventDefault();
    const text = prompt.trim();
    if (!text || loading) return;

    const history = messages
      .filter((item) => item.text && item.text.trim())
      .slice(-4)
      .map((item) => ({
        role: item.role,
        content: item.text.trim().slice(0, 500),
      }));

    setError('');
    setInput('');
    setMessages((current) => [...current, { role: 'user', text }]);
    setLoading(true);
    setStreaming(false);

    try {
      await streamAssistantChat({
        message: text,
        history,
        onStreamStart: () => {
          setStreaming(true);
          setMessages((current) => [...current, { role: 'assistant', text: '' }]);
        },
        onToken: (_token, accumulated) => {
          setMessages((current) => {
            const next = [...current];
            const lastIdx = next.length - 1;
            if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
              next[lastIdx] = { ...next[lastIdx], text: accumulated };
            }
            return next;
          });
        },
      });
    } catch (requestError) {
      setMessages((current) => {
        const last = current[current.length - 1];
        return last?.role === 'assistant' && !last.text ? current.slice(0, -1) : current;
      });
      setError(getAssistantErrorMessage(requestError));
    } finally {
      setStreaming(false);
      setLoading(false);
    }
  }

  return (
    <div className="floating-assistant-root">
      {open && (
        <section className="floating-assistant-panel" aria-label="LifeOS AI Buddy">
          <header className="floating-assistant-header">
            <div className="floating-assistant-identity">
              <span className="floating-assistant-avatar">
                <LifeOsBuddyIcon size={30} />
              </span>
              <div>
                <strong>LifeOS AI Buddy</strong>
                <small>Private Local Assistant</small>
              </div>
            </div>
            <div className="floating-assistant-controls">
              <button
                type="button"
                className="floating-assistant-icon-btn"
                onClick={handleClear}
                disabled={loading || messages.length === 0}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <Trash2 size={15} />
              </button>
              <button
                type="button"
                className="floating-assistant-icon-btn"
                onClick={() => setOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="floating-assistant-body" aria-live="polite">
            {messages.length === 0 ? (
              <div className="floating-assistant-welcome">
                <div className="floating-assistant-hero-icon">
                  <LifeOsBuddyIcon size={46} />
                </div>
                <h3>How can I help?</h3>
                <p>Ask anything about your day, finances, or plans.</p>
                <div className="floating-assistant-starters">
                  {BUDDY_STARTERS.map((question) => (
                    <button
                      type="button"
                      key={question}
                      className="floating-assistant-starter"
                      disabled={loading}
                      onClick={() => handleSend(null, question)}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="floating-assistant-messages">
                {messages.map((item, idx) => {
                  const isStreamingThis = streaming && idx === messages.length - 1 && item.role === 'assistant';
                  return (
                    <div key={`${item.role}-${idx}`} className={`floating-msg ${item.role}`}>
                      {item.role === 'assistant' && (
                        <span className="floating-msg-avatar">
                          <LifeOsBuddyIcon size={22} />
                        </span>
                      )}
                      <div className="floating-msg-bubble">
                        {item.text}
                        {isStreamingThis && <span className="assistant-stream-cursor" aria-hidden="true" />}
                      </div>
                    </div>
                  );
                })}
                {loading && !streaming && (
                  <div className="floating-msg-thinking">
                    <LoaderCircle className="motion-spin" size={14} />
                    <span>Thinking locally…</span>
                  </div>
                )}
                <div ref={endRef} />
              </div>
            )}
          </div>

          {error && <div className="floating-assistant-error" role="alert">{error}</div>}

          <form className="floating-assistant-composer" onSubmit={handleSend}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about LifeOS…"
              maxLength={2000}
              disabled={loading}
            />
            <button
              type="submit"
              className="floating-assistant-send"
              disabled={loading || !input.trim()}
              aria-label="Send message"
            >
              {loading ? <LoaderCircle className="motion-spin" size={16} /> : <Send size={15} />}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`floating-assistant-launcher ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close LifeOS AI Buddy' : 'Open LifeOS AI Buddy'}
        title="LifeOS AI Buddy"
      >
        <LifeOsBuddyIcon size={34} />
        <span className="floating-assistant-badge">AI Buddy</span>
      </button>
    </div>
  );
}
