import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Bot, Check, Copy, LoaderCircle, RotateCcw, Sparkles } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import {
  clearAssistantMessages,
  getAssistantErrorMessage,
  loadAssistantMessages,
  saveAssistantMessages,
  streamAssistantChat,
} from '../services/assistantService';

const STARTER_QUESTIONS = [
  'Help me choose a priority for today.',
  'What upcoming tasks and appointments should I prepare for?',
  'Give me a gentle weekly routine using my planner.',
];

function renderInlineFormatting(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx} className="assistant-inline-code">{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function FormattedReply({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="assistant-formatted">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="assistant-spacer" />;
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={index} className="assistant-bullet">
              <span>•</span>
              <span>{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={index}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export default function AssistantPage() {
  const [messages, setMessages] = useState(loadAssistantMessages);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [error, setError] = useState('');
  const endOfMessagesRef = useRef(null);

  useEffect(() => {
    saveAssistantMessages(messages);
  }, [messages]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  async function handleCopy(text, index) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex((prev) => (prev === index ? null : prev)), 1800);
    } catch {
      // Ignore clipboard errors
    }
  }

  function handleNewChat() {
    if (loading) return;
    setMessages([]);
    setError('');
    clearAssistantMessages();
  }

  async function sendMessage(event, prompt = message) {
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
    setMessage('');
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
    <DashboardLayout title="Private AI">
      <main className="assistant-page">
        <section className="assistant-heading">
          <div>
            <span className="page-eyebrow">YOUR PRIVATE SPACE</span>
            <h1>LifeOS Assistant</h1>
            <p>Think through your day with help from a fast local model running on this computer.</p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary assistant-new-chat"
              onClick={handleNewChat}
              disabled={loading}
            >
              <RotateCcw size={14} /> New chat
            </button>
          )}
        </section>

        <section className="card panel assistant-chat" aria-label="LifeOS local AI assistant">
          <div className="assistant-privacy-note">
            <span className="assistant-status-dot" />
            <span><strong>Local model (streaming)</strong> · Your question and selected LifeOS context stay on this computer.</span>
          </div>

          <div className="assistant-messages" aria-live="polite">
            {messages.length === 0 && (
              <div className="assistant-welcome">
                <span className="assistant-welcome-icon"><Sparkles size={20} /></span>
                <h2>What would you like help with?</h2>
                <p>Ask about your planner, routines, recent finances, diary, or upcoming LifeOS events.</p>
                <div className="assistant-starters">
                  {STARTER_QUESTIONS.map((question) => (
                    <button
                      type="button"
                      className="assistant-starter"
                      key={question}
                      disabled={loading}
                      onClick={() => sendMessage(null, question)}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((item, index) => {
              const isLastStreaming = streaming && index === messages.length - 1 && item.role === 'assistant';
              return (
                <article className={`assistant-message ${item.role}`} key={`${item.role}-${index}`}>
                  {item.role === 'assistant' && (
                    <span className="assistant-message-avatar"><Bot size={15} /></span>
                  )}
                  <div className="assistant-message-body">
                    <div className="assistant-message-head">
                      <strong>{item.role === 'user' ? 'You' : 'LifeOS Assistant'}</strong>
                      {item.role === 'assistant' && item.text && !isLastStreaming && (
                        <button
                          type="button"
                          className="assistant-copy-btn"
                          onClick={() => handleCopy(item.text, index)}
                          aria-label="Copy reply"
                        >
                          {copiedIndex === index ? <Check size={13} /> : <Copy size={13} />}
                          <span>{copiedIndex === index ? 'Copied' : 'Copy'}</span>
                        </button>
                      )}
                    </div>
                    {item.role === 'assistant' ? (
                      <FormattedReply text={item.text} />
                    ) : (
                      <p>{item.text}</p>
                    )}
                    {isLastStreaming && <span className="assistant-stream-cursor" aria-hidden="true" />}
                  </div>
                </article>
              );
            })}

            {loading && !streaming && (
              <div className="assistant-thinking" role="status">
                <LoaderCircle className="motion-spin" size={16} />
                Thinking locally…
              </div>
            )}
            <div ref={endOfMessagesRef} />
          </div>

          {error && <p className="assistant-error" role="alert">{error}</p>}

          <form className="assistant-composer" onSubmit={sendMessage}>
            <label className="sr-only" htmlFor="assistant-message">Message LifeOS Assistant</label>
            <textarea
              id="assistant-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Ask a question about your day…"
              maxLength={2000}
              rows={2}
              required
              disabled={loading}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage(event);
                }
              }}
            />
            <button className="btn btn-primary assistant-send" type="submit" disabled={loading || !message.trim()}>
              {loading ? <LoaderCircle className="motion-spin" size={16} /> : <ArrowUp size={17} />}
              <span className="sr-only">Send message</span>
            </button>
          </form>
          <p className="assistant-disclaimer">
            The assistant can make mistakes. Health responses are general information, not medical advice.
            It cannot edit your LifeOS data.
          </p>
        </section>
      </main>
    </DashboardLayout>
  );
}
