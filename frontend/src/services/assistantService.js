import api from './api';


export const ASSISTANT_STORAGE_KEY = 'lifeos_assistant_messages';

export function loadAssistantMessages() {
  try {
    const saved = sessionStorage.getItem(ASSISTANT_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAssistantMessages(messages) {
  try {
    sessionStorage.setItem(
      ASSISTANT_STORAGE_KEY,
      JSON.stringify(messages.slice(-20))
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearAssistantMessages() {
  try {
    sessionStorage.removeItem(ASSISTANT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

// Call this whenever a user logs in or logs out.
export function resetAssistantPrivacy() {
  clearAssistantMessages();
}

export function getAssistantErrorMessage(error) {
  if (error.status === 401 || error.status === 403 || error.response?.status === 401 || error.response?.status === 403) {
    return 'Your sign-in may have expired. Please sign in again and retry your question.';
  }
  if (error.status === 503 || error.response?.status === 503) {
    return error.message || error.response?.data?.message || 'The AI service is temporarily unavailable. Please try again.';
  }
  if (error.name === 'AbortError' || error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
   return 'The AI assistant is taking longer than expected. Please try again.';
  }
  if (!error.response && !error.status && error.message && error.message !== 'Failed to fetch') {
    return error.message;
  }
  if (!error.response && !error.status) {
    return 'Could not reach the LifeOS server. Check that the app is running and try again.';
  }
  return error.response?.data?.message || error.message || 'The assistant could not answer. Please try again.';
}

export async function streamAssistantChat({ message, history, onToken, onStreamStart }) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
  const token = localStorage.getItem('lifeos_token');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);

  try {
    const streamResponse = await fetch(`${baseUrl}/assistant/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ message, history }),
      signal: controller.signal,
    });

    if (!streamResponse.ok) {
      let errMessage = 'The assistant could not answer. Please try again.';
      try {
        const errJson = await streamResponse.json();
        if (errJson?.message) errMessage = errJson.message;
      } catch {
        // ignore
      }
      const err = new Error(errMessage);
      err.status = streamResponse.status;
      throw err;
    }

    if (!streamResponse.body) {
      const fallback = await api.post('/assistant/chat', { message, history }, { timeout: 120000 });
      const reply = fallback.data?.reply;
      if (!reply || !String(reply).trim()) {
        throw new Error('Empty reply from assistant');
      }
      onStreamStart?.();
      onToken(reply, reply);
      return reply;
    }

    onStreamStart?.();
    const reader = streamResponse.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let currentEvent = 'message';
    let accumulated = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (line.startsWith('event:')) {
          currentEvent = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          const raw = line.slice(5).trim();
          if (!raw) continue;
          try {
            const payload = JSON.parse(raw);
            if (currentEvent === 'error') {
              throw new Error(payload.message || 'The local AI model could not answer.');
            }
            if (currentEvent === 'token' && payload.token) {
              accumulated += payload.token;
              onToken(payload.token, accumulated);
            }
          } catch (parseErr) {
            if (currentEvent === 'error') throw parseErr;
          }
        } else if (line === '') {
          currentEvent = 'message';
        }
      }
    }

    if (!accumulated.trim()) {
      throw new Error('The local AI model returned an empty reply.');
    }
    return accumulated;
  } finally {
    clearTimeout(timer);
  }
}
