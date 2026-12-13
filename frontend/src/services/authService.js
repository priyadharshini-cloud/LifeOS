import api from './api';

export async function registerUser(payload) {
  const response = await api.post('/auth/register', payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await api.post('/auth/login', payload);
  return response.data;
}

export async function loginWithGoogle(credential) {
  const response = await api.post('/auth/google', { credential });
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}

export async function updateCurrentUser(profile) {
  const response = await api.put('/auth/me', profile);
  return response.data;
}

export async function changePassword(payload) {
  await api.put('/auth/password', payload);
}
