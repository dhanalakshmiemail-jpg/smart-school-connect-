import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { AIService } from '../services/ai';
import { dbState } from '../config/db';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { ActivityLog, Assignment, SchoolClass, StudentTask, User } from '../models';
import { DONE, loadTaskViews, summarize } from '../services/stats';
import { audit, HttpError, notify, publicUser, validId, wrap } from '../utils/helpers';

const router = Router();
router.use(requireAuth, requireRole('admin'));
const me = (req: any): string => req.user.id;
const prefix = { student: 'STU', teacher: 'TCH', parent: 'PAR', admin: 'ADM' } as const;
const randomPin = () => String(Math.floor(1000 + Math.random() * 9000));

router.get(
  '/overview',
  wrap(async (_req, res) => {
    const [users, classes, assignments, views, logs] = await Promise.all([
      User.find().select('role active').lean(),
      SchoolClass.countDocuments(),
      Assignment.countDocuments(),
      loadTaskViews({}),
      ActivityLog.find().sort({ createdAt: -1 }).limit(8).lean(),
    ]);
    const count = (role: string) => users.filter((u) => u.role === role).length;
    res.json({
      students: count('student'),
      teachers: count('teacher'),
      parents: count('parent'),
      activeUsers: users.filter((u) => u.active).length,
      classes,
      assignments,
      completed: views.filter((v) => DONE.includes(v.status)).length,
      pending: views.filter((v) => !DONE.includes(v.status) && !v.overdue).length,
      overdue: views.filter((v) => v.overdue).length,
      recent: logs.map((l) => ({ id: String(l._id), actor: l.actorName, action: l.action, target: l.target, at: (l as any).createdAt })),
    });
  }),
);

router.get(
  '/users',
  wrap(async (req, res) => {
    const filter: Record<string, unknown> = {};
    if (req.query.role) filter.role = String(req.query.role);
    if (req.query.active) filter.active = req.query.active === 'true';
    const q = String(req.query.q ?? '').trim();
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { userId: rx }];
    }
    const users = await User.find(filter).sort({ role: 1, name: 1 }).limit(300).lean();
    res.json({ users: users.map(publicUser) });
  }),
);

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.enum(['student', 'teacher', 'parent', 'admin']),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal('')),
  password: z.string().min(8).max(100).optional().or(z.literal('')),
  pin: z.string().regex(/^\d{4,6}$/).optional().or(z.literal('')),
  classId: z.string().optional().or(z.literal('')),
  childIds: z.array(z.string()).default([]),
});

router.post(
  '/users',
  validate(createSchema),
  wrap(async (req, res) => {
    const b = req.body as z.infer<typeof createSchema>;
    if (b.role !== 'student' && (!b.email || !b.password)) throw new HttpError(400, 'Email and a password of at least 8 characters are required.');
    const total = await User.countDocuments({ role: b.role });
    let userId = `${prefix[b.role]}${String(total + 1).padStart(3, '0')}`;
    while (await User.exists({ userId })) userId = `${prefix[b.role]}${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const pin = b.role === 'student' ? b.pin || randomPin() : undefined;
    const user = await User.create({
      name: b.name,
      role: b.role,
      userId,
      email: b.email || undefined,
      classId: b.role === 'student' && b.classId ? b.classId : undefined,
      childIds: b.role === 'parent' ? b.childIds : [],
      passwordHash: b.password ? await bcrypt.hash(b.password, 10) : undefined,
      pinHash: pin ? await bcrypt.hash(pin, 10) : undefined,
    });
    await audit(me(req), req.user!.name, 'user.create', `${b.role}:${userId}`);
    res.status(201).json({ user: publicUser(user), pin });
  }),
);

router.put(
  '/users/:id',
  validate(z.object({ name: z.string().trim().min(2).max(80).optional(), email: z.string().trim().toLowerCase().email().optional().or(z.literal('')), classId: z.string().optional().or(z.literal('')), childIds: z.array(z.string()).optional(), active: z.boolean().optional() })),
  wrap(async (req, res) => {
    const id = validId(req.params.id);
    if (id === me(req) && req.body.active === false) throw new HttpError(400, 'You cannot deactivate your own account.');
    const user = await User.findById(id);
    if (!user) throw new HttpError(404, 'User not found.');
    const b = req.body;
    if (b.name !== undefined) user.name = b.name;
    if (b.email !== undefined) user.email = b.email || undefined;
    if (b.active !== undefined) user.active = b.active;
    if (b.classId !== undefined && user.role === 'student') user.classId = b.classId || undefined;
    if (b.childIds !== undefined && user.role === 'parent') user.childIds = b.childIds as any;
    await user.save();
    await audit(me(req), req.user!.name, 'user.update', `${user.role}:${user.userId}`, { fields: Object.keys(b) });
    res.json({ user: publicUser(user) });
  }),
);

router.post(
  '/users/:id/reset-pin',
  wrap(async (req, res) => {
    const user = await User.findOne({ _id: validId(req.params.id), role: 'student' });
    if (!user) throw new HttpError(404, 'Student not found.');
    const pin = randomPin();
    user.pinHash = await bcrypt.hash(pin, 10);
    await user.save();
    await audit(me(req), req.user!.name, 'student.pin-reset', user.userId);
    res.json({ pin });
  }),
);

router.post(
  '/users/:id/reset-password',
  validate(z.object({ password: z.string().min(8).max(100) })),
  wrap(async (req, res) => {
    const user = await User.findOne({ _id: validId(req.params.id), role: { $ne: 'student' } });
    if (!user) throw new HttpError(404, 'User not found.');
    user.passwordHash = await bcrypt.hash(req.body.password, 10);
    await user.save();
    await audit(me(req), req.user!.name, 'user.password-reset', user.userId);
    res.json({ ok: true });
  }),
);

router.get(
  '/classes',
  wrap(async (_req, res) => {
    const classes = await SchoolClass.find().sort({ name: 1 }).lean();
    const students = await User.find({ role: 'student' }).select('classId').lean();
    const teachers = await User.find({ role: 'teacher' }).select('name').lean();
    const tName = new Map(teachers.map((t) => [String(t._id), t.name]));
    res.json({
      classes: classes.map((c) => ({ id: String(c._id), name: c.name, grade: c.grade, subjects: c.subjects, teacherIds: c.teacherIds.map(String), teacherNames: c.teacherIds.map((t) => tName.get(String(t)) ?? ''), studentCount: students.filter((s) => String(s.classId) === String(c._id)).length })),
      teachers: teachers.map((t) => ({ id: String(t._id), name: t.name })),
    });
  }),
);

const classSchema = z.object({ name: z.string().trim().min(1).max(60), grade: z.string().trim().max(20).default(''), subjects: z.array(z.string().trim().min(1)).default([]), teacherIds: z.array(z.string()).default([]) });
router.post('/classes', validate(classSchema), wrap(async (req, res) => {
  const c = await SchoolClass.create(req.body);
  await audit(me(req), req.user!.name, 'class.create', c.name);
  res.status(201).json({ id: String(c._id) });
}));
router.put('/classes/:id', validate(classSchema.partial()), wrap(async (req, res) => {
  const c = await SchoolClass.findByIdAndUpdate(validId(req.params.id), req.body, { new: true });
  if (!c) throw new HttpError(404, 'Class not found.');
  await audit(me(req), req.user!.name, 'class.update', c.name);
  res.json({ ok: true });
}));

router.get(
  '/reports',
  wrap(async (req, res) => {
    const from = req.query.from ? new Date(String(req.query.from)) : new Date(Date.now() - 30 * 86400000);
    const to = req.query.to ? new Date(String(req.query.to) + 'T23:59:59Z') : new Date();
    if (isNaN(+from) || isNaN(+to)) throw new HttpError(400, 'Invalid date range.');
    const assignments = await Assignment.find({ createdAt: { $gte: from, $lte: to } }).lean();
    const views = await loadTaskViews({ assignmentId: { $in: assignments.map((a) => a._id) } });
    const [students, teachers, classes] = await Promise.all([
      User.find({ role: 'student' }).select('name userId classId').lean(),
      User.find({ role: 'teacher' }).select('name').lean(),
      SchoolClass.find().select('name').lean(),
    ]);
    const aById = new Map(assignments.map((a) => [String(a._id), a]));
    res.json({
      range: { from, to },
      overall: summarize(views),
      students: students.map((s) => ({ name: s.name, userId: s.userId, className: classes.find((c) => String(c._id) === String(s.classId))?.name ?? '', ...summarize(views.filter((v) => v.studentId === String(s._id))), upcoming: undefined })).filter((s) => s.total > 0),
      classes: classes.map((c) => {
        const ids = new Set(students.filter((s) => String(s.classId) === String(c._id)).map((s) => String(s._id)));
        return { name: c.name, ...summarize(views.filter((v) => ids.has(v.studentId))), upcoming: undefined };
      }).filter((c) => c.total > 0),
      teachers: teachers.map((t) => {
        const mine = views.filter((v) => String(aById.get(v.assignmentId)?.teacherId) === String(t._id));
        return { name: t.name, assignments: assignments.filter((a) => String(a.teacherId) === String(t._id)).length, reviewed: mine.filter((v) => v.status === 'reviewed').length, awaitingReview: mine.filter((v) => v.status === 'completed').length };
      }),
    });
  }),
);

router.post(
  '/announcements',
  validate(z.object({ title: z.string().trim().min(1).max(120), body: z.string().trim().min(1).max(2000), audience: z.enum(['all', 'student', 'teacher', 'parent']) })),
  wrap(async (req, res) => {
    const { title, body, audience } = req.body;
    const users = await User.find({ active: true, ...(audience === 'all' ? {} : { role: audience }) }).select('_id').lean();
    await notify(users.map((u) => String(u._id)), title, body, 'announcement');
    await audit(me(req), req.user!.name, 'announcement', title, { audience, body, count: users.length });
    res.status(201).json({ recipients: users.length });
  }),
);

router.get('/announcements', wrap(async (_req, res) => {
  const logs = await ActivityLog.find({ action: 'announcement' }).sort({ createdAt: -1 }).limit(30).lean();
  res.json({ announcements: logs.map((l) => ({ id: String(l._id), title: l.target, by: l.actorName, at: (l as any).createdAt, ...(l.meta as object) })) });
}));

router.get('/audit', wrap(async (_req, res) => {
  const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ logs: logs.map((l) => ({ id: String(l._id), actor: l.actorName, action: l.action, target: l.target, at: (l as any).createdAt })) });
}));

router.get('/system', wrap(async (_req, res) => {
  res.json({
    database: dbState(),
    environment: env.nodeEnv,
    ai: AIService.status(),
    school: { name: 'Evergreen Academy (demo)' },
    totals: { users: await User.countDocuments(), tasks: await StudentTask.countDocuments() },
    uptimeSeconds: Math.round(process.uptime()),
  });
}));

export default router;
