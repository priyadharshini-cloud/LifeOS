import api from './api';

export async function fetchPlanner(params = {}) {
  const response = await api.get('/planner', { params });
  return response.data;
}

export async function createTask(task) {
  const response = await api.post('/planner/tasks', task);
  return response.data;
}

export function updateTaskStatus(id, status) {
  return api.patch(`/planner/tasks/${id}/status`, { status });
}

export function deleteTask(id) {
  return api.delete(`/planner/tasks/${id}`);
}

export async function createRoutine(routine) {
  const response = await api.post('/planner/routines', routine);
  return response.data;
}

export function updateRoutineCompletion(id, completed) {
  return api.patch(`/planner/routines/${id}/completion`, { completed });
}

export function deleteRoutine(id) {
  return api.delete(`/planner/routines/${id}`);
}

export async function fetchTransactions(params = {}) {
  const response = await api.get('/finance/transactions', { params });
  return response.data;
}

export async function createIncome(income) {
  const response = await api.post('/finance/income', income);
  return response.data;
}

export function deleteIncome(id) {
  return api.delete(`/finance/income/${id}`);
}

export async function createExpense(expense) {
  const response = await api.post('/finance/expenses', expense);
  return response.data;
}

export function deleteExpense(id) {
  return api.delete(`/finance/expenses/${id}`);
}

export async function fetchSubscriptions() {
  const response = await api.get('/finance/subscriptions');
  return response.data;
}

export async function createSubscription(subscription) {
  const response = await api.post('/finance/subscriptions', subscription);
  return response.data;
}

export function updateSubscriptionStatus(id, status) {
  return api.patch(`/finance/subscriptions/${id}/status`, { status });
}

export function deleteSubscription(id) {
  return api.delete(`/finance/subscriptions/${id}`);
}

export async function fetchBudgets(month) {
  const response = await api.get('/finance/budgets', { params: { month } });
  return response.data;
}

export async function saveBudget(budget) {
  const response = await api.put('/finance/budgets', budget);
  return response.data;
}

export async function fetchDiary(search) {
  const response = await api.get('/diary', { params: { search } });
  return response.data;
}

export async function createDiaryEntry(entry) {
  const response = await api.post('/diary', entry);
  return response.data;
}

export function deleteDiaryEntry(id) {
  return api.delete(`/diary/${id}`);
}

export async function fetchCalendar(params = {}) {
  const response = await api.get('/calendar', { params });
  return response.data;
}

export async function seedDemoData() {
  const response = await api.post('/demo/seed');
  return response.data;
}
