import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { User } from '../models';
import { autoRepairDemo, isDemoLogin } from '../services/demo';
import { audit, HttpError, publicUser, wrap } from '../utils/helpers';

const router = Router();

// Small in-memory throttle that counts only FAILED attempts and resets on success.
// Serverless instances are short-lived, so this is a speed bump, not a guarantee.
const LIMIT = 10;
const WINDOW_MS = 15 * 60000;
const failures = new Map<string, { n: number; reset: number }>();
function assertNotLocked(key: string) {
  const rec = failures.get(key);
  if (rec && rec.reset > Date.now() && rec.n >= LIMIT) throw new HttpError(429, 'Too many failed sign-in attempts. Please wait a few minutes.');
}
function recordFailure(key: string) {
  const now = Date.now();
  if (failures.size > 2000) for (const [k, v] of failures) if (v.reset < now) failures.delete(k);
  const rec = failures.get(key);
  if (!rec || rec.reset < now) failures.set(key, { n: 1, reset: now + WINDOW_MS });
  else rec.n += 1;
}

const sign = (id: string, role: string) => jwt.sign({ role }, env.jwtSecret(), { subject: id, expiresIn: '7d' });
const bad = () => new HttpError(401, 'Those details did not match. Please check and try again.');
// Compared against when the account does not exist, so unknown users take as long to reject as real ones.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-secret', 10);

/**
 * One sign-in for every role.
 * Students are checked against their hashed PIN; teachers, parents and administrators against their hashed password.
 */
async function check(identifier: string, secret: string, onlyRole?: 'student') {
  const query = identifier.includes('@') ? { email: identifier.toLowerCase() } : { userId: identifier.toUpperCase() };
  const user = await User.findOne(query).select('+passwordHash +pinHash');
  const hash = user ? (user.role === 'student' ? user.pinHash : user.passwordHash) : undefined;
  const matches = await bcrypt.compare(secret, hash || DUMMY_HASH);
  const ok = !!user && !!user.active && !!hash && matches && !(onlyRole && user.role !== onlyRole);
  return { user, ok };
}

async function authenticate(ip: string | undefined, identifier: string, secret: string, onlyRole?: 'student') {
  const key = `${ip}:${identifier.toLowerCase()}`;
  assertNotLocked(key);
  let { user, ok } = await check(identifier, secret, onlyRole);
  // The documented demo logins always work: if one fails, the demo accounts are missing or out of date
  // (seed not run, or run against another database), so repair them once and try again.
  if (!ok && isDemoLogin(identifier, secret)) {
    try {
      if (await autoRepairDemo()) ({ user, ok } = await check(identifier, secret, onlyRole));
    } catch (e) {
      console.error('[demo] auto repair failed:', (e as Error).message);
    }
  }
  if (!ok || !user) {
    recordFailure(key);
    throw bad();
  }
  failures.delete(key);
  await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  await audit(String(user._id), user.name, 'login', user.role);
  return { token: sign(String(user._id), user.role), user: publicUser(user) };
}

router.post(
  '/login',
  validate(z.object({ identifier: z.string().trim().min(1, 'Enter your email or User ID').max(120), password: z.string().min(1, 'Enter your password or PIN').max(200) })),
  wrap(async (req, res) => {
    const { identifier, password } = req.body as { identifier: string; password: string };
    res.json(await authenticate(req.ip, identifier, password));
  }),
);

// Kept for compatibility. /auth/login also accepts students (User ID + PIN).
router.post(
  '/student-login',
  validate(z.object({ userId: z.string().trim().min(1).max(40), pin: z.string().regex(/^\d{4,6}$/, 'PIN must be 4 to 6 digits') })),
  wrap(async (req, res) => {
    const { userId, pin } = req.body as { userId: string; pin: string };
    res.json(await authenticate(req.ip, userId, pin, 'student'));
  }),
);

router.get(
  '/me',
  requireAuth,
  wrap(async (req, res) => {
    const user = await User.findById(req.user!.id);
    if (!user) throw new HttpError(401, 'This account is not available.');
    res.json({ user: publicUser(user) });
  }),
);

router.post(
  '/forgot-password',
  validate(z.object({ identifier: z.string().trim().min(1).max(120) })),
  wrap(async (_req, res) => {
    // No email service is configured, and we never reveal whether an account exists.
    res.json({ message: 'If this account exists, please ask your school administrator to reset your password or PIN.' });
  }),
);

export default router;
