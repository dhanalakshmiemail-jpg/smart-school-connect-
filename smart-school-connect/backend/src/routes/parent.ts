import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { ActivityResult, Assignment, FocusSession, Notification, SchoolClass, StudentTask, TaskBatch, User } from '../models';
import { assertStudentAccess } from '../services/access';
import { loadTaskViews, summarize } from '../services/stats';
import { bucketByDay, HttpError, notify, validId, wrap } from '../utils/helpers';

const router = Router();
router.use(requireAuth, requireRole('parent'));
const me = (req: any): string => req.user.id;

router.get(
  '/children',
  wrap(async (req, res) => {
    const kids = await User.find({ _id: { $in: req.user!.childIds }, active: true }).select('name userId classId').lean();
    const classes = new Map((await SchoolClass.find({ _id: { $in: kids.map((k) => k.classId) } }).select('name').lean()).map((c) => [String(c._id), c.name]));
    const children = [];
    for (const k of kids) {
      const views = await loadTaskViews({ studentId: k._id });
      const latest = views.filter((v) => v.feedback).sort((a, b) => +new Date(b.reviewedAt ?? 0) - +new Date(a.reviewedAt ?? 0))[0];
      children.push({ id: String(k._id), name: k.name, userId: k.userId, className: classes.get(String(k.classId)) ?? '', summary: summarize(views), latestFeedback: latest ? { title: latest.title, feedback: latest.feedback } : null });
    }
    const recent = await Notification.find({ userId: me(req), type: { $in: ['message', 'announcement', 'review'] } }).sort({ createdAt: -1 }).limit(5).lean();
    res.json({ children, recent });
  }),
);

router.get(
  '/children/:id',
  wrap(async (req, res) => {
    const sid = validId(req.params.id);
    await assertStudentAccess(req.user!, sid);
    const since = new Date(Date.now() - 7 * 86400000);
    const [student, views, focus, acts] = await Promise.all([
      User.findById(sid).select('name userId').lean(),
      loadTaskViews({ studentId: sid }),
      FocusSession.find({ studentId: sid, createdAt: { $gte: since } }).lean(),
      ActivityResult.countDocuments({ studentId: sid, createdAt: { $gte: since } }),
    ]);
    res.json({
      student,
      summary: summarize(views),
      tasks: views.sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate)),
      weekly: bucketByDay(views.map((v) => v.completedAt), 7),
      feedback: views.filter((v) => v.feedback).map((v) => ({ title: v.title, subject: v.subject, feedback: v.feedback, at: v.reviewedAt })),
      activity: { focusSessions: focus.length, focusMinutes: focus.reduce((n, f) => n + f.minutes, 0), challenges: acts },
    });
  }),
);

router.get(
  '/planner',
  wrap(async (req, res) => {
    const childId = validId(String(req.query.childId ?? ''));
    await assertStudentAccess(req.user!, childId);
    const views = await loadTaskViews({ studentId: childId });
    const batches = await TaskBatch.find({ studentId: childId, parentId: me(req) }).lean();
    res.json({
      tasks: views
        .sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate))
        .map((v) => {
          const mine = batches.filter((b) => String(b.assignmentId) === v.assignmentId);
          const stage = ['completed', 'reviewed'].includes(v.status) ? 'completed' : mine.some((b) => b.released) ? 'student_received' : mine.length ? 'parent_organized' : 'teacher_created';
          return { ...v, stage, batches: mine };
        }),
    });
  }),
);

const batchSchema = z.object({
  assignmentId: z.string().min(1),
  studentId: z.string().min(1),
  title: z.string().trim().max(120).default(''),
  items: z
    .array(z.object({ title: z.string().trim().min(1).max(160), notes: z.string().max(500).default(''), expectedMinutes: z.number().int().min(1).max(600).optional().nullable(), scheduledFor: z.coerce.date().optional().nullable() }))
    .min(1)
    .max(30),
});

router.post(
  '/batches',
  validate(batchSchema),
  wrap(async (req, res) => {
    const { assignmentId, studentId } = req.body;
    await assertStudentAccess(req.user!, validId(studentId));
    const task = await StudentTask.findOne({ assignmentId: validId(assignmentId), studentId });
    if (!task) throw new HttpError(404, 'That assignment is not assigned to this child.');
    const batch = await TaskBatch.create({ ...req.body, parentId: me(req) });
    res.status(201).json({ id: String(batch._id) });
  }),
);

router.put(
  '/batches/:id',
  validate(batchSchema.pick({ title: true, items: true }).partial()),
  wrap(async (req, res) => {
    const batch = await TaskBatch.findOne({ _id: validId(req.params.id), parentId: me(req) });
    if (!batch) throw new HttpError(404, 'Task batch not found.');
    if (batch.released) throw new HttpError(400, 'Released batches cannot be edited.');
    Object.assign(batch, req.body);
    await batch.save();
    res.json({ ok: true });
  }),
);

router.post(
  '/batches/:id/release',
  wrap(async (req, res) => {
    const batch = await TaskBatch.findOne({ _id: validId(req.params.id), parentId: me(req) }).populate('assignmentId');
    if (!batch) throw new HttpError(404, 'Task batch not found.');
    batch.released = true;
    batch.releasedAt = new Date();
    await batch.save();
    const a = batch.assignmentId as any;
    await notify([String(batch.studentId)], 'New steps from your family', `Your steps for "${a?.title ?? 'an assignment'}" are ready.`, 'assignment');
    res.json({ ok: true });
  }),
);

router.delete(
  '/batches/:id',
  wrap(async (req, res) => {
    await TaskBatch.deleteOne({ _id: validId(req.params.id), parentId: me(req) });
    res.json({ ok: true });
  }),
);

router.get(
  '/calendar',
  wrap(async (req, res) => {
    const childId = validId(String(req.query.childId ?? ''));
    await assertStudentAccess(req.user!, childId);
    const views = await loadTaskViews({ studentId: childId });
    const batches = await TaskBatch.find({ studentId: childId, parentId: me(req) }).lean();
    const notes = await Notification.find({ userId: me(req), type: 'announcement' }).sort({ createdAt: -1 }).limit(10).lean();
    res.json({
      events: [
        ...views.map((v) => ({ date: v.dueDate, title: `Due: ${v.title}`, type: 'deadline', detail: v.subject })),
        ...batches.flatMap((b) => b.items.filter((i) => i.scheduledFor).map((i) => ({ date: i.scheduledFor, title: `${b.released ? 'Released' : 'Planned'}: ${i.title}`, type: 'family', detail: i.notes }))),
        ...notes.map((n) => ({ date: (n as any).createdAt, title: n.title, type: 'announcement', detail: n.body })),
      ].sort((a, b) => +new Date(a.date as Date) - +new Date(b.date as Date)),
    });
  }),
);

export default router;
// Assignment is imported for type completeness of populate refs.
void Assignment;
