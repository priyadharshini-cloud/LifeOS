import axios from 'axios';

/**
 * Shared Axios instance configured for the Spring Boot REST API.
 * Local requests use Vite's /api proxy so the browser stays on localhost:5173.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Attach JWT Bearer token automatically when present (used from Phase 2 onward)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lifeos_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function checkBackendHealth() {
  const response = await api.get('/health');
  return response.data;
}

export default api;
