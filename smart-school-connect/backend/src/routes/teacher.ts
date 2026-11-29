import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { Assignment, Notification, SchoolClass, StudentTask, TaskBatch, User } from '../models';
import { assertStudentAccess, parentIdsOf, teacherClassIds, teacherStudentIds } from '../services/access';
import { DONE, loadTaskViews, summarize } from '../services/stats';
import { audit, bucketByDay, HttpError, notify, validId, wrap } from '../utils/helpers';

const router = Router();
router.use(requireAuth, requireRole('teacher'));
const me = (req: any): string => req.user.id;

async function myAssignmentIds(teacherId: string) {
  const list = await Assignment.find({ teacherId }).select('_id');
  return list.map((a) => a._id);
}

router.get(
  '/overview',
  wrap(async (req, res) => {
    const id = me(req);
    const classes = await SchoolClass.find({ teacherIds: id }).lean();
    const studentIds = await teacherStudentIds(id);
    const assignments = await Assignment.find({ teacherId: id }).lean();
    const views = await loadTaskViews({ assignmentId: { $in: assignments.map((a) => a._id) } });
    const names = new Map((await User.find({ _id: { $in: studentIds } }).select('name').lean()).map((u) => [String(u._id), u.name]));
    const byAssignment = new Map<string, typeof views>();
    views.forEach((v) => byAssignment.set(v.assignmentId, [...(byAssignment.get(v.assignmentId) ?? []), v]));
    const active = [...byAssignment.values()].filter((list) => list.some((v) => !DONE.includes(v.status))).length;
    const upcoming = assignments.filter((a) => +new Date(a.dueDate) >= Date.now()).sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate)).slice(0, 5);
    const recent = views
      .filter((v) => v.completedAt)
      .sort((a, b) => +new Date(b.completedAt as Date) - +new Date(a.completedAt as Date))
      .slice(0, 6)
      .map((v) => ({ student: names.get(v.studentId) ?? 'Student', title: v.title, at: v.completedAt }));
    res.json({
      classes: classes.length,
      students: studentIds.length,
      activeAssignments: active,
      completedTasks: views.filter((v) => DONE.includes(v.status)).length,
      pendingReviews: views.filter((v) => v.status === 'completed').length,
      overdue: views.filter((v) => v.overdue).length,
      upcoming: upcoming.map((a) => ({ id: String(a._id), title: a.title, subject: a.subject, dueDate: a.dueDate })),
      recent,
      completionTrend: bucketByDay(views.map((v) => v.completedAt), 7),
    });
  }),
);

router.get(
  '/classes',
  wrap(async (req, res) => {
    const id = me(req);
    const classes = await SchoolClass.find({ teacherIds: id }).lean();
    const students = await User.find({ role: 'student', active: true, classId: { $in: classes.map((c) => c._id) } }).select('name userId classId').lean();
    const views = await loadTaskViews({ assignmentId: { $in: await myAssignmentIds(id) } });
    res.json({
      classes: classes.map((c) => ({
        id: String(c._id),
        name: c.name,
        grade: c.grade,
        subjects: c.subjects,
        students: students
          .filter((s) => String(s.classId) === String(c._id))
          .map((s) => ({ id: String(s._id), name: s.name, userId: s.userId, ...summarize(views.filter((v) => v.studentId === String(s._id))), upcoming: undefined })),
      })),
    });
  }),
);

router.get(
  '/students/:id',
  wrap(async (req, res) => {
    const sid = validId(req.params.id);
    await assertStudentAccess(req.user!, sid);
    const student = await User.findById(sid).select('name userId classId').lean();
    const views = await loadTaskViews({ studentId: sid, assignmentId: { $in: await myAssignmentIds(me(req)) } });
    const minutes = views.reduce((n, v) => n + (v.actualMinutes ?? 0), 0);
    res.json({ student, summary: summarize(views), tasks: views, minutes, trend: bucketByDay(views.map((v) => v.completedAt), 14) });
  }),
);

const assignmentSchema = z.object({
  title: z.string().trim().min(1).max(120),
  instructions: z.string().max(4000).default(''),
  subject: z.string().trim().min(1).max(60),
  classId: z.string().min(1),
  studentIds: z.array(z.string()).default([]),
  dueDate: z.coerce.date(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  expectedMinutes: z.number().int().min(5).max(600).default(30),
  requiresSubmission: z.boolean().default(false),
});

router.get(
  '/assignments',
  wrap(async (req, res) => {
    const list = await Assignment.find({ teacherId: me(req) }).sort({ dueDate: 1 }).lean();
    const views = await loadTaskViews({ assignmentId: { $in: list.map((a) => a._id) } });
    const classes = new Map((await SchoolClass.find({ _id: { $in: list.map((a) => a.classId) } }).select('name').lean()).map((c) => [String(c._id), c.name]));
    res.json({
      assignments: list.map((a) => {
        const mine = views.filter((v) => v.assignmentId === String(a._id));
        return { ...a, id: String(a._id), className: classes.get(String(a.classId)) ?? '', total: mine.length, completed: mine.filter((v) => DONE.includes(v.status)).length, overdue: mine.filter((v) => v.overdue).length };
      }),
    });
  }),
);

router.post(
  '/assignments',
  validate(assignmentSchema),
  wrap(async (req, res) => {
    const b = req.body;
    if (!(await teacherClassIds(me(req))).includes(b.classId)) throw new HttpError(403, 'You can only assign work to your own classes.');
    const classStudents = await User.find({ role: 'student', active: true, classId: b.classId }).select('_id').lean();
    const allowed = new Set(classStudents.map((s) => String(s._id)));
    const targets: string[] = b.studentIds.length ? b.studentIds.filter((s: string) => allowed.has(s)) : [...allowed];
    if (!targets.length) throw new HttpError(400, 'There are no students to assign this work to.');
    const assignment = await Assignment.create({ ...b, studentIds: b.studentIds.length ? targets : [], teacherId: me(req) });
    await StudentTask.insertMany(targets.map((studentId) => ({ assignmentId: assignment._id, studentId })));
    await notify(targets, 'New assignment', `${b.title} is due ${new Date(b.dueDate).toDateString()}.`, 'assignment');
    await notify(await parentIdsOf(targets), 'New assignment for your child', `${b.title} (${b.subject}) is due ${new Date(b.dueDate).toDateString()}.`, 'assignment');
    await audit(me(req), req.user!.name, 'assignment.create', b.title);
    res.status(201).json({ id: String(assignment._id) });
  }),
);

router.put(
  '/assignments/:id',
  validate(assignmentSchema.pick({ title: true, instructions: true, subject: true, dueDate: true, priority: true, expectedMinutes: true, requiresSubmission: true }).partial()),
  wrap(async (req, res) => {
    const a = await Assignment.findOne({ _id: validId(req.params.id), teacherId: me(req) });
    if (!a) throw new HttpError(404, 'Assignment not found.');
    Object.assign(a, req.body);
    await a.save();
    res.json({ ok: true });
  }),
);

router.delete(
  '/assignments/:id',
  wrap(async (req, res) => {
    const a = await Assignment.findOne({ _id: validId(req.params.id), teacherId: me(req) });
    if (!a) throw new HttpError(404, 'Assignment not found.');
    await Promise.all([StudentTask.deleteMany({ assignmentId: a._id }), TaskBatch.deleteMany({ assignmentId: a._id }), a.deleteOne()]);
    await audit(me(req), req.user!.name, 'assignment.delete', a.title);
    res.json({ ok: true });
  }),
);

router.get(
  '/reviews',
  wrap(async (req, res) => {
    const views = await loadTaskViews({ assignmentId: { $in: await myAssignmentIds(me(req)) } });
    const names = new Map((await User.find({ _id: { $in: views.map((v) => v.studentId) } }).select('name').lean()).map((u) => [String(u._id), u.name]));
    const withNames = views.map((v) => ({ ...v, studentName: names.get(v.studentId) ?? 'Student' }));
    res.json({
      pending: withNames.filter((v) => v.status === 'completed'),
      reviewed: withNames.filter((v) => v.status === 'reviewed'),
      overdue: withNames.filter((v) => v.overdue),
    });
  }),
);

router.post(
  '/tasks/:id/review',
  validate(z.object({ feedback: z.string().trim().min(1).max(1500) })),
  wrap(async (req, res) => {
    const task = await StudentTask.findById(validId(req.params.id)).populate('assignmentId');
    const a = task?.assignmentId as any;
    if (!task || !a || String(a.teacherId) !== me(req)) throw new HttpError(404, 'Task not found.');
    if (task.status === 'assigned' || task.status === 'in_progress') throw new HttpError(400, 'This work has not been completed yet.');
    task.feedback = req.body.feedback;
    task.status = 'reviewed';
    task.reviewedAt = new Date();
    await task.save();
    const sid = String(task.studentId);
    await notify([sid, ...(await parentIdsOf([sid]))], 'Feedback received', `Your teacher reviewed "${a.title}".`, 'review');
    res.json({ ok: true });
  }),
);

router.get(
  '/progress',
  wrap(async (req, res) => {
    const id = me(req);
    const classes = await SchoolClass.find({ teacherIds: id }).lean();
    const students = await User.find({ role: 'student', active: true, classId: { $in: classes.map((c) => c._id) } }).select('name classId').lean();
    const views = await loadTaskViews({ assignmentId: { $in: await myAssignmentIds(id) } });
    const perStudent = students.map((s) => ({ id: String(s._id), name: s.name, classId: String(s.classId), ...summarize(views.filter((v) => v.studentId === String(s._id))), upcoming: undefined }));
    const timed = views.filter((v) => v.actualMinutes);
    res.json({
      classRates: classes.map((c) => {
        const ids = new Set(perStudent.filter((p) => p.classId === String(c._id)).map((p) => p.id));
        const s = summarize(views.filter((v) => ids.has(v.studentId)));
        return { id: String(c._id), name: c.name, rate: s.rate, total: s.total, completed: s.completed, overdue: s.overdue };
      }),
      needsAttention: perStudent.filter((p) => p.overdue > 0 || (p.total > 0 && p.rate < 50)),
      participation: bucketByDay(views.map((v) => v.completedAt), 14),
      avgMinutes: timed.length ? Math.round(timed.reduce((n, v) => n + (v.actualMinutes ?? 0), 0) / timed.length) : 0,
      totalMinutes: timed.reduce((n, v) => n + (v.actualMinutes ?? 0), 0),
    });
  }),
);

router.get(
  '/calendar',
  wrap(async (req, res) => {
    const id = me(req);
    const assignments = await Assignment.find({ teacherId: id }).lean();
    const views = await loadTaskViews({ assignmentId: { $in: assignments.map((a) => a._id) }, status: 'completed' });
    const notes = await Notification.find({ userId: id, type: 'announcement' }).sort({ createdAt: -1 }).limit(10).lean();
    res.json({
      events: [
        ...assignments.map((a) => ({ date: a.dueDate, title: `Due: ${a.title}`, type: 'deadline', detail: a.subject })),
        ...[...new Set(views.map((v) => v.title))].map((t) => ({ date: views.find((v) => v.title === t)?.completedAt, title: `Review waiting: ${t}`, type: 'review', detail: `${views.filter((v) => v.title === t).length} submission(s)` })),
        ...notes.map((n) => ({ date: (n as any).createdAt, title: n.title, type: 'announcement', detail: n.body })),
      ].sort((a, b) => +new Date(a.date as Date) - +new Date(b.date as Date)),
    });
  }),
);

router.post(
  '/announcements',
  validate(z.object({ title: z.string().trim().min(1).max(120), body: z.string().trim().min(1).max(2000), classId: z.string().min(1) })),
  wrap(async (req, res) => {
    if (!(await teacherClassIds(me(req))).includes(req.body.classId)) throw new HttpError(403, 'You can only announce to your own classes.');
    const students = await User.find({ role: 'student', active: true, classId: req.body.classId }).select('_id').lean();
    const ids = students.map((s) => String(s._id));
    await notify([...ids, ...(await parentIdsOf(ids))], req.body.title, req.body.body, 'announcement');
    await audit(me(req), req.user!.name, 'announcement', req.body.title, { audience: 'class', count: ids.length });
    res.status(201).json({ recipients: ids.length });
  }),
);

export default router;
