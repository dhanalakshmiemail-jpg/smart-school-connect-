import { NextFunction, Request, RequestHandler, Response } from 'express';
import mongoose from 'mongoose';
import { ActivityLog, Notification } from '../models';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;
/** Express 4 does not catch rejected promises, so wrap async handlers. */
export const wrap =
  (fn: AsyncHandler): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export function validId(id: string): string {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Invalid id.');
  return id;
}

export async function audit(actorId: string, actorName: string, action: string, target = '', meta: Record<string, unknown> = {}) {
  try {
    await ActivityLog.create({ actorId, actorName, action, target, meta });
  } catch {
    /* audit failures must never break a request */
  }
}

export async function notify(userIds: string[], title: string, body = '', type: 'info' | 'assignment' | 'message' | 'announcement' | 'review' = 'info') {
  const ids = Array.from(new Set(userIds));
  if (!ids.length) return;
  try {
    await Notification.insertMany(ids.map((userId) => ({ userId, title, body, type })));
  } catch {
    /* notifications are best effort */
  }
}

export const dayKey = (d: Date | string | number) => new Date(d).toISOString().slice(0, 10);

/** Last `n` calendar days (oldest first) with a count of the given dates per day. */
export function bucketByDay(dates: Array<Date | string | undefined | null>, n: number) {
  const out: Array<{ date: string; label: string; value: number }> = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    out.push({ date: dayKey(d), label: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }), value: 0 });
  }
  for (const raw of dates) {
    if (!raw) continue;
    const hit = out.find((o) => o.date === dayKey(raw));
    if (hit) hit.value += 1;
  }
  return out;
}

export const publicUser = (u: any) => ({
  id: String(u._id),
  name: u.name,
  userId: u.userId,
  email: u.email,
  role: u.role,
  active: u.active,
  classId: u.classId ? String(u.classId) : undefined,
  childIds: (u.childIds ?? []).map(String),
});
