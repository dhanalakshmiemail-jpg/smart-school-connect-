export type Role = 'student' | 'teacher' | 'parent' | 'admin';

export interface User {
  id: string;
  name: string;
  userId: string;
  email?: string;
  role: Role;
  active?: boolean;
  classId?: string;
  childIds?: string[];
}

export interface Batch {
  _id: string;
  assignmentId: string;
  title: string;
  released: boolean;
  items: { title: string; notes?: string; expectedMinutes?: number; scheduledFor?: string; done: boolean }[];
}

export interface TaskView {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName?: string;
  title: string;
  instructions: string;
  subject: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  expectedMinutes: number;
  requiresSubmission: boolean;
  status: 'assigned' | 'in_progress' | 'completed' | 'reviewed';
  startedAt?: string;
  completedAt?: string;
  actualMinutes?: number;
  submissionText: string;
  feedback: string;
  overdue: boolean;
  batches?: Batch[];
  stage?: 'teacher_created' | 'parent_organized' | 'student_received' | 'completed';
}

export interface Summary {
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  rate: number;
  upcoming?: TaskView[];
}

export interface DayPoint { date: string; label: string; value: number }
export interface CalendarEvent { date: string; title: string; type: string; detail?: string }
export interface Todo {
  _id: string;
  title: string;
  notes: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  startAt?: string;
  expectedAt?: string;
  dueDate?: string;
  status: 'open' | 'done';
  completedAt?: string;
  actualMinutes?: number;
  createdAt: string;
}
export interface NotificationItem { id: string; title: string; body: string; type: string; read: boolean; at: string }
export interface Contact { id: string; name: string; role: Role; userId?: string }
