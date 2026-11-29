import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { Message, User } from '../models';
import { allowedContactIds } from '../services/access';
import { HttpError, notify, validId, wrap } from '../utils/helpers';

const router = Router();
router.use(requireAuth);

router.get('/contacts', wrap(async (req, res) => {
  const ids = await allowedContactIds(req.user!);
  const users = await User.find({ _id: { $in: ids }, active: true }).select('name role userId').sort({ name: 1 }).lean();
  res.json({ contacts: users.map((u) => ({ id: String(u._id), name: u.name, role: u.role, userId: u.userId })) });
}));

router.get('/conversations', wrap(async (req, res) => {
  const meId = req.user!.id;
  const msgs = await Message.find({ $or: [{ fromId: meId }, { toId: meId }] }).sort({ createdAt: -1 }).limit(500).lean();
  const map = new Map<string, { last: any; unread: number }>();
  for (const m of msgs) {
    const other = String(m.fromId) === meId ? String(m.toId) : String(m.fromId);
    const e = map.get(other) ?? { last: m, unread: 0 };
    if (String(m.toId) === meId && !m.readAt) e.unread += 1;
    map.set(other, e);
  }
  const users = await User.find({ _id: { $in: [...map.keys()] } }).select('name role').lean();
  res.json({
    conversations: users
      .map((u) => ({ userId: String(u._id), name: u.name, role: u.role, unread: map.get(String(u._id))!.unread, last: { body: map.get(String(u._id))!.last.body, at: map.get(String(u._id))!.last.createdAt } }))
      .sort((a, b) => +new Date(b.last.at) - +new Date(a.last.at)),
  });
}));

router.get('/with/:userId', wrap(async (req, res) => {
  const other = validId(req.params.userId);
  const meId = req.user!.id;
  const history = await Message.exists({ $or: [{ fromId: meId, toId: other }, { fromId: other, toId: meId }] });
  if (!history && !(await allowedContactIds(req.user!)).includes(other)) throw new HttpError(403, 'You cannot message this person.');
  await Message.updateMany({ fromId: other, toId: meId, readAt: { $exists: false } }, { readAt: new Date() });
  const messages = await Message.find({ $or: [{ fromId: meId, toId: other }, { fromId: other, toId: meId }] }).sort({ createdAt: 1 }).limit(200).lean();
  res.json({ messages: messages.map((m) => ({ id: String(m._id), mine: String(m.fromId) === meId, body: m.body, at: (m as any).createdAt, read: !!m.readAt })) });
}));

router.post('/', validate(z.object({ toId: z.string().min(1), body: z.string().trim().min(1).max(2000) })), wrap(async (req, res) => {
  const { toId, body } = req.body;
  validId(toId);
  if (!(await allowedContactIds(req.user!)).includes(toId)) throw new HttpError(403, 'You cannot message this person.');
  await Message.create({ fromId: req.user!.id, toId, body });
  await notify([toId], `New message from ${req.user!.name}`, body.slice(0, 120), 'message');
  res.status(201).json({ ok: true });
}));

export default router;
