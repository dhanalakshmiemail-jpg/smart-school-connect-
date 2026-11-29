import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { Notification } from '../models';
import { validId, wrap } from '../utils/helpers';

const router = Router();
router.use(requireAuth);

router.get('/', wrap(async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ userId: req.user!.id, readAt: { $exists: false } }),
  ]);
  res.json({ unread, notifications: items.map((n) => ({ id: String(n._id), title: n.title, body: n.body, type: n.type, read: !!n.readAt, at: (n as any).createdAt })) });
}));
router.post('/read-all', wrap(async (req, res) => {
  await Notification.updateMany({ userId: req.user!.id, readAt: { $exists: false } }, { readAt: new Date() });
  res.json({ ok: true });
}));
router.post('/:id/read', wrap(async (req, res) => {
  await Notification.updateOne({ _id: validId(req.params.id), userId: req.user!.id }, { readAt: new Date() });
  res.json({ ok: true });
}));

export default router;
