/* eslint-disable @typescript-eslint/no-explicit-any */
import { api } from './api';

type J = any;
const qs = (o: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const authApi = {
  login: (identifier: string, password: string) => api.post<J>('/auth/login', { identifier, password }),
  studentLogin: (userId: string, pin: string) => api.post<J>('/auth/student-login', { userId, pin }),
  me: () => api.get<J>('/auth/me'),
  forgot: (identifier: string) => api.post<J>('/auth/forgot-password', { identifier }),
};

export const studentApi = {
  dashboard: () => api.get<J>('/student/dashboard'),
  tasks: () => api.get<J>('/student/tasks'),
  startTask: (id: string) => api.post<J>(`/student/tasks/${id}/start`),
  completeTask: (id: string, body: { actualMinutes?: number; submissionText?: string }) => api.post<J>(`/student/tasks/${id}/complete`, body),
  toggleItem: (batchId: string, index: number) => api.post<J>(`/student/batches/${batchId}/items/${index}/toggle`),
  todos: () => api.get<J>('/student/todos'),
  addTodo: (b: J) => api.post<J>('/student/todos', b),
  updateTodo: (id: string, b: J) => api.put<J>(`/student/todos/${id}`, b),
  deleteTodo: (id: string) => api.del<J>(`/student/todos/${id}`),
  focus: () => api.get<J>('/student/focus'),
  addFocus: (minutes: number, label: string) => api.post<J>('/student/focus', { minutes, label }),
  mood: () => api.get<J>('/student/mood'),
  addMood: (mood: string, note: string) => api.post<J>('/student/mood', { mood, note }),
  deleteMood: (id: string) => api.del<J>(`/student/mood/${id}`),
  favourites: () => api.get<J>('/student/favourites'),
  addFavourite: (kind: string, text: string, source = '') => api.post<J>('/student/favourites', { kind, text, source }),
  deleteFavourite: (id: string) => api.del<J>(`/student/favourites/${id}`),
  activityResults: () => api.get<J>('/student/activity-results'),
  addActivityResult: (activity: string, score: number, max: number) => api.post<J>('/student/activity-results', { activity, score, max }),
  progress: () => api.get<J>('/student/progress'),
  reflection: () => api.get<J>('/student/reflection'),
};

export const teacherApi = {
  overview: () => api.get<J>('/teacher/overview'),
  classes: () => api.get<J>('/teacher/classes'),
  student: (id: string) => api.get<J>(`/teacher/students/${id}`),
  assignments: () => api.get<J>('/teacher/assignments'),
  createAssignment: (b: J) => api.post<J>('/teacher/assignments', b),
  updateAssignment: (id: string, b: J) => api.put<J>(`/teacher/assignments/${id}`, b),
  deleteAssignment: (id: string) => api.del<J>(`/teacher/assignments/${id}`),
  reviews: () => api.get<J>('/teacher/reviews'),
  review: (id: string, feedback: string) => api.post<J>(`/teacher/tasks/${id}/review`, { feedback }),
  progress: () => api.get<J>('/teacher/progress'),
  calendar: () => api.get<J>('/teacher/calendar'),
  announce: (b: J) => api.post<J>('/teacher/announcements', b),
};

export const parentApi = {
  children: () => api.get<J>('/parent/children'),
  child: (id: string) => api.get<J>(`/parent/children/${id}`),
  planner: (childId: string) => api.get<J>(`/parent/planner${qs({ childId })}`),
  createBatch: (b: J) => api.post<J>('/parent/batches', b),
  releaseBatch: (id: string) => api.post<J>(`/parent/batches/${id}/release`),
  deleteBatch: (id: string) => api.del<J>(`/parent/batches/${id}`),
  calendar: (childId: string) => api.get<J>(`/parent/calendar${qs({ childId })}`),
};

export const adminApi = {
  overview: () => api.get<J>('/admin/overview'),
  users: (f: { q?: string; role?: string }) => api.get<J>(`/admin/users${qs(f)}`),
  createUser: (b: J) => api.post<J>('/admin/users', b),
  updateUser: (id: string, b: J) => api.put<J>(`/admin/users/${id}`, b),
  resetPin: (id: string) => api.post<J>(`/admin/users/${id}/reset-pin`),
  resetPassword: (id: string, password: string) => api.post<J>(`/admin/users/${id}/reset-password`, { password }),
  classes: () => api.get<J>('/admin/classes'),
  createClass: (b: J) => api.post<J>('/admin/classes', b),
  updateClass: (id: string, b: J) => api.put<J>(`/admin/classes/${id}`, b),
  reports: (from?: string, to?: string) => api.get<J>(`/admin/reports${qs({ from, to })}`),
  announce: (b: J) => api.post<J>('/admin/announcements', b),
  announcements: () => api.get<J>('/admin/announcements'),
  audit: () => api.get<J>('/admin/audit'),
  system: () => api.get<J>('/admin/system'),
};

export const commonApi = {
  contacts: () => api.get<J>('/messages/contacts'),
  conversations: () => api.get<J>('/messages/conversations'),
  thread: (userId: string) => api.get<J>(`/messages/with/${userId}`),
  send: (toId: string, body: string) => api.post<J>('/messages', { toId, body }),
  notifications: () => api.get<J>('/notifications'),
  readAll: () => api.post<J>('/notifications/read-all'),
  readOne: (id: string) => api.post<J>(`/notifications/${id}/read`),
  ai: (message: string, task = 'chat', childId?: string) => api.post<J>('/ai/chat', { message, task, childId }),
  aiStatus: () => api.get<J>('/ai/status'),
};
