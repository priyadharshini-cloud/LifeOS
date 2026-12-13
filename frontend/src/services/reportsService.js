import api from './api';

export async function fetchReport(params) {
  const response = await api.get('/reports', { params });
  return response.data;
}
