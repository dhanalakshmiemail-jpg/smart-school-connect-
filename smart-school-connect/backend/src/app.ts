import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { connectDb, dbState } from './config/db';
import { env } from './config/env';
import { User } from './models';
import { DEMO_ACCOUNTS } from './services/demo';
import { errorHandler, notFound } from './middleware/error';
import { wrap } from './utils/helpers';
import adminRoutes from './routes/admin';
import aiRoutes from './routes/ai';
import authRoutes from './routes/auth';
import messageRoutes from './routes/messages';
import notificationRoutes from './routes/notifications';
import parentRoutes from './routes/parent';
import studentRoutes from './routes/student';
import teacherRoutes from './routes/teacher';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
const isAllowedOrigin = (raw: string): boolean => {
  const o = raw.replace(/\/+$/, '');
  if (env.frontendOrigins.includes(o)) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(o)) return true; // local development
  if (env.allowVercelOrigins && /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.vercel\.app$/i.test(o)) return true;
  return false;
};
app.use(
  cors({
    // Never throw here: an error would turn the browser's preflight into a 500 and hide the real cause.
    // A blocked origin simply gets no CORS headers, and the browser shows a clear CORS message.
    origin: (origin, cb) => cb(null, !origin || isAllowedOrigin(origin)),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  let users: number | undefined;
  let demoAccounts: string | undefined;
  let hint: string | undefined;
  try {
    await connectDb();
    users = await User.countDocuments();
    const found = await User.countDocuments({ userId: { $in: DEMO_ACCOUNTS.map((a) => a.userId) } });
    demoAccounts = `${found}/${DEMO_ACCOUNTS.length}`;
    if (users === 0) hint = 'Database is empty. Run "npm run seed" in the backend folder.';
  } catch (e) {
    const m = (e as Error).message ?? '';
    hint = /MONGODB_URI/.test(m) ? 'MONGODB_URI is not set on the server.' : 'Cannot connect to MongoDB. Check the connection string and Atlas Network Access (allow 0.0.0.0/0).';
  }
  res.json({ ok: !hint || users === 0, database: dbState(), databaseName: mongoose.connection.name, users, demoAccounts, hint, jwtConfigured: (process.env.JWT_SECRET ?? '').length >= 16, allowedOrigins: env.frontendOrigins, time: new Date().toISOString() });
});

// Connect (or reuse) the database before every data route.
app.use('/api', wrap(async (_req, _res, next) => { await connectDb(); next(); }));

app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/parent', parentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ai', aiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
