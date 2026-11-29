import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { ActivityResult, Favourite, FocusSession, MoodJournal, MOODS, PersonalTodo, StudentTask, TaskBatch } from '../models';
import { DONE, loadTaskViews, progressFor, summarize } from '../services/stats';
import { bucketByDay, HttpError, notify, validId, wrap } from '../utils/helpers';

const router = Router();
router.use(requireAuth, requireRole('student'));
const me = (req: any): string => req.user.id;

router.get(
  '/dashboard',
  wrap(async (req, res) => {
    const id = me(req);
    const views = await loadTaskViews({ studentId: id });
    const todos = await PersonalTodo.find({ studentId: id }).sort({ updatedAt: -1 }).limit(20).lean();
    const progress = await progressFor(id);
    const recent = [
      ...views.filter((v) => v.completedAt).map((v) => ({ type: 'task', text: `Completed "${v.title}"`, at: v.completedAt })),
      ...todos.filter((t) => t.completedAt).map((t) => ({ type: 'todo', text: `Finished "${t.title}"`, at: t.completedAt })),
    ]
      .sort((a, b) => +new Date(b.at as Date) - +new Date(a.at as Date))
      .slice(0, 6);
    res.json({
      summary: summarize(views),
      todos: { open: todos.filter((t) => t.status === 'open').length, done: todos.filter((t) => t.status === 'done').length },
      recent,
      points: progress.points,
      level: progress.level,
      next: progress.next,
    });
  }),
);

router.get(
  '/tasks',
  wrap(async (req, res) => {
    const id = me(req);
    const views = await loadTaskViews({ studentId: id });
    const batches = await TaskBatch.find({ studentId: id, released: true }).lean();
    res.json({
      tasks: views
        .sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate))
        .map((v) => ({ ...v, batches: batches.filter((b) => String(b.assignmentId) === v.assignmentId) })),
    });
  }),
);

router.post(
  '/tasks/:id/start',
  wrap(async (req, res) => {
    const task = await StudentTask.findOne({ _id: validId(req.params.id), studentId: me(req) });
    if (!task) throw new HttpError(404, 'Task not found.');
    if (task.status === 'assigned') {
      task.status = 'in_progress';
      task.startedAt = new Date();
      await task.save();
    }
    res.json({ ok: true });
  }),
);

router.post(
  '/tasks/:id/complete',
  validate(z.object({ actualMinutes: z.number().min(0).max(1000).optional(), submissionText: z.string().max(5000).optional() })),
  wrap(async (req, res) => {
    const task = await StudentTask.findOne({ _id: validId(req.params.id), studentId: me(req) }).populate('assignmentId');
    if (!task) throw new HttpError(404, 'Task not found.');
    const a = task.assignmentId as any;
    const text = (req.body.submissionText ?? '').trim();
    if (a?.requiresSubmission && !text) throw new HttpError(400, 'This task needs your work to be submitted.');
    if (DONE.includes(task.status)) throw new HttpError(400, 'This task is already completed.');
    task.status = 'completed';
    task.completedAt = new Date();
    if (!task.startedAt) task.startedAt = task.completedAt;
    task.actualMinutes = req.body.actualMinutes ?? Math.max(1, Math.round((+task.completedAt - +task.startedAt) / 60000));
    if (text) task.submissionText = text;
    await task.save();
    if (a?.teacherId) await notify([String(a.teacherId)], 'Task completed', `${req.user!.name} completed "${a.title}".`, 'review');
    res.json({ ok: true });
  }),
);

router.post(
  '/batches/:id/items/:index/toggle',
  wrap(async (req, res) => {
    const batch = await TaskBatch.findOne({ _id: validId(req.params.id), studentId: me(req), released: true });
    const idx = Number(req.params.index);
    if (!batch || !batch.items[idx]) throw new HttpError(404, 'Subtask not found.');
    const item = batch.items[idx];
    item.done = !item.done;
    item.doneAt = item.done ? new Date() : undefined;
    await batch.save();
    res.json({ ok: true });
  }),
);

const date = z.coerce.date().optional().nullable();
const todoSchema = z.object({
  title: z.string().trim().min(1).max(120),
  notes: z.string().max(1000).default(''),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  category: z.string().trim().max(40).default('General'),
  startAt: date,
  expectedAt: date,
  dueDate: date,
  status: z.enum(['open', 'done']).optional(),
  actualMinutes: z.number().min(0).max(1000).optional().nullable(),
});

router.get('/todos', wrap(async (req, res) => res.json({ todos: await PersonalTodo.find({ studentId: me(req) }).sort({ createdAt: -1 }).lean() })));

router.post(
  '/todos',
  validate(todoSchema),
  wrap(async (req, res) => {
    const body = req.body;
    const todo = await PersonalTodo.create({ ...body, studentId: me(req), completedAt: body.status === 'done' ? new Date() : undefined });
    res.status(201).json({ todo });
  }),
);

router.put(
  '/todos/:id',
  validate(todoSchema.partial()),
  wrap(async (req, res) => {
    const todo = await PersonalTodo.findOne({ _id: validId(req.params.id), studentId: me(req) });
    if (!todo) throw new HttpError(404, 'To-do not found.');
    const body = req.body;
    Object.assign(todo, body);
    if (body.status === 'done' && !todo.completedAt) todo.completedAt = new Date();
    if (body.status === 'open') todo.completedAt = undefined;
    await todo.save();
    res.json({ todo });
  }),
);

router.delete(
  '/todos/:id',
  wrap(async (req, res) => {
    await PersonalTodo.deleteOne({ _id: validId(req.params.id), studentId: me(req) });
    res.json({ ok: true });
  }),
);

router.get(
  '/focus',
  wrap(async (req, res) => {
    const sessions = await FocusSession.find({ studentId: me(req) }).sort({ createdAt: -1 }).limit(100).lean();
    const week = bucketByDay(sessions.map((s) => (s as any).createdAt), 7);
    const minutesByDay = week.map((d) => ({ ...d, value: sessions.filter((s) => (s as any).createdAt.toISOString().slice(0, 10) === d.date).reduce((n, s) => n + s.minutes, 0) }));
    res.json({
      sessions: sessions.slice(0, 15),
      totalMinutes: sessions.reduce((n, s) => n + s.minutes, 0),
      totalSessions: sessions.length,
      minutesByDay,
    });
  }),
);

router.post(
  '/focus',
  validate(z.object({ minutes: z.number().int().min(1).max(180), label: z.string().max(120).default('') })),
  wrap(async (req, res) => {
    await FocusSession.create({ ...req.body, studentId: me(req) });
    res.status(201).json({ ok: true });
  }),
);

// Mood entries are readable only through these student-only routes.
router.get('/mood', wrap(async (req, res) => res.json({ entries: await MoodJournal.find({ studentId: me(req) }).sort({ createdAt: -1 }).limit(30).lean() })));
router.post(
  '/mood',
  validate(z.object({ mood: z.enum(MOODS), note: z.string().max(1000).default('') })),
  wrap(async (req, res) => {
    await MoodJournal.create({ ...req.body, studentId: me(req) });
    res.status(201).json({ ok: true });
  }),
);
router.delete('/mood/:id', wrap(async (req, res) => {
  await MoodJournal.deleteOne({ _id: validId(req.params.id), studentId: me(req) });
  res.json({ ok: true });
}));

router.get('/favourites', wrap(async (req, res) => res.json({ favourites: await Favourite.find({ studentId: me(req) }).sort({ createdAt: -1 }).lean() })));
router.post(
  '/favourites',
  validate(z.object({ kind: z.enum(['fact', 'quote', 'trend']), text: z.string().trim().min(1).max(600), source: z.string().max(80).default('') })),
  wrap(async (req, res) => {
    const exists = await Favourite.findOne({ studentId: me(req), kind: req.body.kind, text: req.body.text });
    const fav = exists ?? (await Favourite.create({ ...req.body, studentId: me(req) }));
    res.status(201).json({ favourite: fav });
  }),
);
router.delete('/favourites/:id', wrap(async (req, res) => {
  await Favourite.deleteOne({ _id: validId(req.params.id), studentId: me(req) });
  res.json({ ok: true });
}));

router.get(
  '/activity-results',
  wrap(async (req, res) => {
    const rows = await ActivityResult.find({ studentId: me(req) }).sort({ createdAt: -1 }).limit(100).lean();
    const best: Record<string, { score: number; max: number; plays: number }> = {};
    for (const r of rows) {
      const b = best[r.activity] ?? (best[r.activity] = { score: 0, max: r.max, plays: 0 });
      b.plays += 1;
      if (r.score / r.max > b.score / b.max) { b.score = r.score; b.max = r.max; }
    }
    res.json({ best, total: rows.length });
  }),
);
router.post(
  '/activity-results',
  validate(z.object({ activity: z.string().trim().min(1).max(40), score: z.number().min(0).max(1000), max: z.number().min(1).max(1000) })),
  wrap(async (req, res) => {
    await ActivityResult.create({ ...req.body, studentId: me(req) });
    res.status(201).json({ ok: true });
  }),
);

router.get('/progress', wrap(async (req, res) => res.json(await progressFor(me(req)))));

router.get(
  '/reflection',
  wrap(async (req, res) => {
    const id = me(req);
    const since = new Date(Date.now() - 7 * 86400000);
    const [views, todos, focus, acts, favs, progress] = await Promise.all([
      loadTaskViews({ studentId: id }),
      PersonalTodo.find({ studentId: id, completedAt: { $gte: since } }).lean(),
      FocusSession.find({ studentId: id, createdAt: { $gte: since } }).lean(),
      ActivityResult.find({ studentId: id, createdAt: { $gte: since } }).lean(),
      Favourite.find({ studentId: id, createdAt: { $gte: since } }).lean(),
      progressFor(id),
    ]);
    const tasksDone = views.filter((v) => v.completedAt && +new Date(v.completedAt) >= +since);
    const s = summarize(views);
    const suggestions: string[] = [];
    if (s.overdue > 0) suggestions.push(`You have ${s.overdue} overdue task(s). Pick the smallest one and finish it first.`);
    if (focus.length < 2) suggestions.push('Try two focus sessions next week to build a steady study rhythm.');
    if (acts.length === 0) suggestions.push('Play one Activity Corner challenge to warm up your brain.');
    if (!suggestions.length) suggestions.push('Great balance this week. Keep your routine going.');
    res.json({
      tasksCompleted: tasksDone.length,
      personalTasksCompleted: todos.length,
      focusSessions: focus.length,
      focusMinutes: focus.reduce((n, f) => n + f.minutes, 0),
      challenges: acts.length,
      factsSaved: favs.length,
      achievementsUnlocked: progress.achievements.filter((a) => a.unlocked).length,
      pending: s.pending + s.inProgress,
      suggestions,
    });
  }),
);

export default router;
