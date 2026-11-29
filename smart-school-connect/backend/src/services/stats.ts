import { ActivityResult, Favourite, FocusSession, PersonalTodo, StudentTask } from '../models';
import { dayKey } from '../utils/helpers';

export const DONE = ['completed', 'reviewed'];

export interface TaskView {
  id: string;
  assignmentId: string;
  studentId: string;
  title: string;
  instructions: string;
  subject: string;
  dueDate: Date;
  priority: string;
  expectedMinutes: number;
  requiresSubmission: boolean;
  status: string;
  startedAt?: Date;
  completedAt?: Date;
  actualMinutes?: number;
  submissionText: string;
  feedback: string;
  reviewedAt?: Date;
  overdue: boolean;
}

export function toView(t: any): TaskView | null {
  const a = t.assignmentId;
  if (!a || !a._id) return null;
  const done = DONE.includes(t.status);
  return {
    id: String(t._id),
    assignmentId: String(a._id),
    studentId: String(t.studentId),
    title: a.title,
    instructions: a.instructions ?? '',
    subject: a.subject,
    dueDate: a.dueDate,
    priority: a.priority,
    expectedMinutes: a.expectedMinutes,
    requiresSubmission: !!a.requiresSubmission,
    status: t.status,
    startedAt: t.startedAt,
    completedAt: t.completedAt,
    actualMinutes: t.actualMinutes,
    submissionText: t.submissionText ?? '',
    feedback: t.feedback ?? '',
    reviewedAt: t.reviewedAt,
    overdue: !done && new Date(a.dueDate).getTime() < Date.now(),
  };
}

export async function loadTaskViews(filter: Record<string, unknown>): Promise<TaskView[]> {
  const rows = await StudentTask.find(filter).populate('assignmentId').lean();
  return rows.map((r) => toView(r)).filter((v): v is TaskView => v !== null);
}

export function summarize(views: TaskView[]) {
  const total = views.length;
  const completed = views.filter((v) => DONE.includes(v.status)).length;
  const open = views.filter((v) => !DONE.includes(v.status)).sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate));
  return {
    total,
    completed,
    inProgress: views.filter((v) => v.status === 'in_progress').length,
    pending: views.filter((v) => v.status === 'assigned').length,
    overdue: views.filter((v) => v.overdue).length,
    rate: total ? Math.round((completed / total) * 100) : 0,
    upcoming: open.slice(0, 6),
  };
}

export const PLANTS = [
  { id: 'seedling', name: 'Seedling', emoji: '🌱', required: 0 },
  { id: 'sunflower', name: 'Sunflower', emoji: '🌻', required: 20 },
  { id: 'tulip', name: 'Tulip', emoji: '🌷', required: 50 },
  { id: 'lavender', name: 'Lavender', emoji: '🪻', required: 90 },
  { id: 'rose', name: 'Rose', emoji: '🌹', required: 140 },
  { id: 'lotus', name: 'Lotus', emoji: '🪷', required: 200 },
  { id: 'blossom', name: 'Cherry Blossom', emoji: '🌸', required: 280 },
];

/** Garden points and achievements, computed only from real activity. */
export async function progressFor(studentId: string) {
  const [tasks, todos, focus, acts, favs] = await Promise.all([
    StudentTask.find({ studentId, status: { $in: DONE } }).select('completedAt').lean(),
    PersonalTodo.find({ studentId, status: 'done' }).select('completedAt').lean(),
    FocusSession.find({ studentId }).select('minutes createdAt').lean(),
    ActivityResult.find({ studentId }).select('activity score max createdAt').lean(),
    Favourite.find({ studentId }).select('kind').lean(),
  ]);
  const focusMinutes = focus.reduce((s, f) => s + (f.minutes ?? 0), 0);
  const facts = favs.filter((f) => f.kind === 'fact').length;
  const writing = acts.filter((a) => a.activity === 'writing').length;
  const perfect = acts.filter((a) => a.max > 0 && a.score >= a.max).length;
  const points = tasks.length * 10 + todos.length * 5 + focus.length * 5 + acts.length * 5 + favs.length * 2;

  const cutoff = Date.now() - 30 * 86400000;
  const days = new Set<string>();
  [...tasks.map((t) => t.completedAt), ...todos.map((t) => t.completedAt), ...focus.map((f) => (f as any).createdAt), ...acts.map((a) => (a as any).createdAt)].forEach((d) => {
    if (d && +new Date(d) >= cutoff) days.add(dayKey(d));
  });

  const rule = (id: string, title: string, description: string, value: number, target: number) => ({
    id, title, description, progress: Math.min(value, target), target, unlocked: value >= target,
  });
  const achievements = [
    rule('first-task', 'First Task Completed', 'Complete your first assigned task.', tasks.length, 1),
    rule('focus-champion', 'Focus Champion', 'Complete 5 focus sessions.', focus.length, 5),
    rule('knowledge-explorer', 'Knowledge Explorer', 'Save 3 discoveries to your collection.', facts, 3),
    rule('creative-thinker', 'Creative Thinker', 'Finish a creative writing prompt.', writing, 1),
    rule('consistency-star', 'Consistency Star', 'Be active on 5 different days in the last 30 days.', days.size, 5),
    rule('challenge-master', 'Challenge Master', 'Get 3 perfect scores in Activity Corner.', perfect, 3),
  ];
  const unlocked = PLANTS.filter((p) => points >= p.required);
  const next = PLANTS.find((p) => points < p.required) ?? null;
  return {
    points,
    counts: { tasks: tasks.length, todos: todos.length, focusSessions: focus.length, focusMinutes, activities: acts.length, favourites: favs.length },
    plants: PLANTS.map((p) => ({ ...p, unlocked: points >= p.required })),
    level: unlocked.length,
    next,
    achievements,
  };
}
