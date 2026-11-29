import bcrypt from 'bcryptjs';
import { SchoolClass, User } from '../models';

export const DEMO_PASSWORD = 'Demo@1234';

/** The documented demo accounts. Staff and parents use a password, students use a PIN. */
export const DEMO_ACCOUNTS = [
  { userId: 'ADM001', email: 'admin@evergreen.demo', name: 'Alex Morgan', role: 'admin', secret: DEMO_PASSWORD },
  { userId: 'TCH001', email: 'teacher@evergreen.demo', name: 'Priya Nair', role: 'teacher', secret: DEMO_PASSWORD },
  { userId: 'TCH002', email: 'teacher2@evergreen.demo', name: 'Daniel Reyes', role: 'teacher', secret: DEMO_PASSWORD },
  { userId: 'STU001', name: 'Maya Patel', role: 'student', secret: '1111' },
  { userId: 'STU002', name: 'Leo Fernandez', role: 'student', secret: '2222' },
  { userId: 'STU003', name: 'Zoe Chen', role: 'student', secret: '3333' },
  { userId: 'PAR001', email: 'parent@evergreen.demo', name: 'Ravi Patel', role: 'parent', secret: DEMO_PASSWORD },
  { userId: 'PAR002', email: 'parent2@evergreen.demo', name: 'Marta Fernandez', role: 'parent', secret: DEMO_PASSWORD },
] as const;

/** True when the identifier + secret are exactly one of the documented demo logins. */
export function isDemoLogin(identifier: string, secret: string): boolean {
  const id = identifier.trim().toLowerCase();
  return DEMO_ACCOUNTS.some((a) => a.secret === secret && (a.userId.toLowerCase() === id || ('email' in a && a.email === id)));
}

async function upsertUser(def: (typeof DEMO_ACCOUNTS)[number], extra: Record<string, unknown>): Promise<any> {
  const email = 'email' in def ? def.email : undefined;
  const set: Record<string, unknown> = { name: def.name, role: def.role, userId: def.userId, active: true, ...extra };
  if (email) set.email = email;
  if (def.role === 'student') set.pinHash = await bcrypt.hash(def.secret, 10);
  else set.passwordHash = await bcrypt.hash(def.secret, 10);

  let doc: any = await User.findOne({ userId: def.userId });
  // A stale record from an older version of the data can already own this email: free it up.
  if (email) await User.updateMany({ email, userId: { $ne: def.userId } }, { $unset: { email: 1 } });
  if (doc) {
    await User.updateOne({ _id: doc._id }, { $set: set });
    return User.findById(doc._id);
  }
  doc = await User.create(set);
  return doc;
}

async function upsertClass(name: string, data: Record<string, unknown>): Promise<any> {
  return SchoolClass.findOneAndUpdate({ name }, { $set: data }, { upsert: true, new: true, setDefaultsOnInsert: true });
}

export interface DemoResult {
  users: Record<string, any>;
  classes: Record<string, any>;
  errors: string[];
}

/**
 * Creates or repairs every demo account and class. Safe to run any number of times:
 * it only touches the documented demo userIds / class names and never deletes anything.
 * Each step is isolated, so one failure cannot leave the later accounts missing.
 */
export async function ensureDemoAccounts(): Promise<DemoResult> {
  const errors: string[] = [];
  const users: Record<string, any> = {};
  const classes: Record<string, any> = {};

  // Old databases can carry outdated indexes (for example a non-sparse unique email index that
  // makes a second student without an email fail). Bring the indexes in line with the schema.
  for (const model of [User, SchoolClass]) {
    try {
      await model.syncIndexes();
    } catch (e) {
      errors.push(`indexes (${model.modelName}): ${(e as Error).message}`);
    }
  }

  const step = async (label: string, fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      errors.push(`${label}: ${(e as Error).message}`);
    }
  };
  const acct = (id: string) => DEMO_ACCOUNTS.find((a) => a.userId === id)!;

  for (const id of ['ADM001', 'TCH001', 'TCH002']) await step(id, async () => { users[id] = await upsertUser(acct(id), {}); });

  await step('class Grade 6 - A', async () => {
    classes.c6 = await upsertClass('Grade 6 - A', { grade: '6', subjects: ['Mathematics', 'Science', 'English'], teacherIds: users.TCH001 ? [users.TCH001._id] : [] });
  });
  await step('class Grade 7 - B', async () => {
    classes.c7 = await upsertClass('Grade 7 - B', { grade: '7', subjects: ['Mathematics', 'History'], teacherIds: users.TCH002 ? [users.TCH002._id] : [] });
  });

  await step('STU001', async () => { users.STU001 = await upsertUser(acct('STU001'), classes.c6 ? { classId: classes.c6._id } : {}); });
  await step('STU002', async () => { users.STU002 = await upsertUser(acct('STU002'), classes.c6 ? { classId: classes.c6._id } : {}); });
  await step('STU003', async () => { users.STU003 = await upsertUser(acct('STU003'), classes.c7 ? { classId: classes.c7._id } : {}); });
  await step('PAR001', async () => { users.PAR001 = await upsertUser(acct('PAR001'), users.STU001 ? { childIds: [users.STU001._id] } : {}); });
  await step('PAR002', async () => { users.PAR002 = await upsertUser(acct('PAR002'), users.STU002 ? { childIds: [users.STU002._id] } : {}); });

  return { users, classes, errors };
}

/** Checks, for every demo account, that it exists, is active and that the documented secret really works. */
export async function verifyDemoAccounts(): Promise<Array<{ userId: string; ok: boolean; why: string }>> {
  const out: Array<{ userId: string; ok: boolean; why: string }> = [];
  for (const a of DEMO_ACCOUNTS) {
    const u: any = await User.findOne({ userId: a.userId }).select('+passwordHash +pinHash');
    if (!u) { out.push({ userId: a.userId, ok: false, why: 'missing' }); continue; }
    const hash = u.role === 'student' ? u.pinHash : u.passwordHash;
    const ok = !!hash && u.active && (await bcrypt.compare(a.secret, hash));
    out.push({ userId: a.userId, ok, why: ok ? 'can sign in' : 'wrong secret / inactive' });
  }
  return out;
}

let lastAuto = 0;
/** Used by the sign-in route: repairs demo accounts at most once a minute per server instance. */
export async function autoRepairDemo(): Promise<boolean> {
  if ((process.env.AUTO_SEED_DEMO ?? 'true').toLowerCase() === 'false') return false;
  if (Date.now() - lastAuto < 60_000) return false;
  lastAuto = Date.now();
  const r = await ensureDemoAccounts();
  if (r.errors.length) console.error('[demo] repair problems:', r.errors.join(' | '));
  return true;
}
