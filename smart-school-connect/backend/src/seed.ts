
/**
 * Demo data for evaluators. Run: npm run seed
 *
 * Safe to run any number of times. It creates or repairs the documented demo accounts and classes
 * (resetting their passwords/PINs), and adds sample assignments only if there are none yet.
 * It never deletes anything unless you pass --force (wipes ALL collections).
 * At the end it signs every demo account in for real (checks the hash) and prints the result.
 */

import mongoose from 'mongoose';
import { connectDb } from './config/db';
import {
  ActivityLog,
  ActivityResult,
  Assignment,
  Favourite,
  FocusSession,
  Message,
  MoodJournal,
  Notification,
  PersonalTodo,
  SchoolClass,
  StudentTask,
  TaskBatch,
  User,
} from './models';
import {
  DEMO_PASSWORD,
  ensureDemoAccounts,
  verifyDemoAccounts,
} from './services/demo';

const day = (n: number, hour = 17) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function main() {
  await connectDb();

  const dbName = mongoose.connection.name;

  console.log(`Connected to database "${dbName}".`);

  if (process.argv.includes('--force')) {
    console.log('--force: wiping all collections...');

    await Promise.all([
      User.deleteMany({}),
      SchoolClass.deleteMany({}),
      Assignment.deleteMany({}),
      StudentTask.deleteMany({}),
      TaskBatch.deleteMany({}),
      PersonalTodo.deleteMany({}),
      Message.deleteMany({}),
      Notification.deleteMany({}),
      FocusSession.deleteMany({}),
      MoodJournal.deleteMany({}),
      Favourite.deleteMany({}),
      ActivityResult.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  }

  const { users, classes, errors } = await ensureDemoAccounts();

  if (errors.length) {
    console.error('Some steps had problems:');
    errors.forEach((e) => console.error('  - ' + e));
  }

  const {
    TCH001: t1,
    TCH002: t2,
    STU001: s1,
    STU002: s2,
    STU003: s3,
    PAR001: p1,
  } = users;

  const { c6, c7 } = classes;

  if (
    t1 &&
    t2 &&
    s1 &&
    s2 &&
    s3 &&
    p1 &&
    c6 &&
    c7 &&
    (await Assignment.countDocuments()) === 0
  ) {
    try {
      const mk = (
        title: string,
        subject: string,
        klass: any,
        teacher: any,
        due: Date,
        extra: object = {},
      ) =>
        Assignment.create({
          title,
          subject,
          classId: klass._id,
          teacherId: teacher._id,
          dueDate: due,
          instructions: 'Read the instructions carefully and show your working.',
          expectedMinutes: 30,
          ...extra,
        });

      const a1 = await mk(
        'Fractions practice sheet',
        'Mathematics',
        c6,
        t1,
        day(-2),
        { priority: 'high' },
      );

      const a2 = await mk(
        'Water cycle diagram',
        'Science',
        c6,
        t1,
        day(2),
        { requiresSubmission: true, expectedMinutes: 45 },
      );

      const a3 = await mk(
        'Book report: chapter 3',
        'English',
        c6,
        t1,
        day(5),
        { priority: 'low', expectedMinutes: 60 },
      );

      const a4 = await mk(
        'Ancient Egypt timeline',
        'History',
        c7,
        t2,
        day(3),
      );

      const task = (a: any, s: any, extra: object) =>
        StudentTask.create({
          assignmentId: a._id,
          studentId: s._id,
          ...extra,
        });

      await task(a1, s1, {
        status: 'reviewed',
        startedAt: day(-4),
        completedAt: day(-3),
        actualMinutes: 28,
        feedback: 'Nice work, check question 4 again.',
        reviewedAt: day(-2, 9),
      });

      await task(a1, s2, {});

      await task(a2, s1, {
        status: 'in_progress',
        startedAt: day(0, 8),
      });

      await task(a2, s2, {
        status: 'completed',
        startedAt: day(-1),
        completedAt: day(-1, 18),
        actualMinutes: 50,
        submissionText:
          'My diagram shows evaporation, condensation and precipitation.',
      });

      await task(a3, s1, {});
      await task(a3, s2, {});
      await task(a4, s3, {});

      await TaskBatch.create({
        assignmentId: a2._id,
        studentId: s1._id,
        parentId: p1._id,
        title: 'Water cycle plan',
        released: true,
        releasedAt: new Date(),
        items: [
          {
            title: 'Draw the sun and clouds',
            expectedMinutes: 10,
            scheduledFor: day(1, 16),
          },
          {
            title: 'Label the three stages',
            expectedMinutes: 15,
            scheduledFor: day(1, 17),
          },
          {
            title: 'Write one sentence per stage',
            expectedMinutes: 15,
            scheduledFor: day(2, 10),
          },
        ],
      });

      await PersonalTodo.create([
        {
          studentId: s1._id,
          title: 'Read for 20 minutes',
          priority: 'medium',
          category: 'Reading',
          dueDate: day(0),
        },
        {
          studentId: s1._id,
          title: 'Tidy my desk',
          priority: 'low',
          category: 'Home',
          status: 'done',
          completedAt: day(-1, 12),
        },
      ]);

      await FocusSession.create([
        {
          studentId: s1._id,
          minutes: 25,
          label: 'Fractions',
        },
        {
          studentId: s1._id,
          minutes: 15,
          label: 'Reading',
        },
      ]);

      await ActivityResult.create({
        studentId: s1._id,
        activity: 'memory',
        score: 12,
        max: 16,
      });

      await Message.create({
        fromId: t1._id,
        toId: p1._id,
        body: 'Maya is doing well in fractions. Please encourage her to double check her answers.',
      });

      await Notification.create([
        {
          userId: s1._id,
          title: 'New assignment',
          body: 'Book report: chapter 3 is due soon.',
          type: 'assignment',
        },
        {
          userId: p1._id,
          title: 'Feedback received',
          body: 'Your teacher reviewed "Fractions practice sheet".',
          type: 'review',
        },
      ]);

      console.log('Sample assignments and activity added.');
    } catch (e) {
      console.error(
        'Sample data could not be added (accounts are still fine):',
        (e as Error).message,
      );
    }
  }

  const counts = await User.aggregate([
    {
      $group: {
        _id: '$role',
        n: { $sum: 1 },
      },
    },
  ]);

  console.log(
    'Users in database:',
    counts.map((c) => `${c._id}=${c.n}`).join(', '),
  );

  const checks = await verifyDemoAccounts();

  console.log('\nSign-in check:');

  checks.forEach((c) =>
    console.log(`  ${c.ok ? 'OK  ' : 'FAIL'} ${c.userId}  ${c.why}`),
  );

  if (checks.every((c) => c.ok)) {
    console.log(
      `\nAll demo accounts work in database "${dbName}". Staff/parent password: ${DEMO_PASSWORD}. Student PINs: STU001=1111, STU002=2222, STU003=3333`,
    );

    console.log(
      'Your deployed backend must use this SAME database name in MONGODB_URI.',
    );
  } else {
    console.error(
      '\nSome demo accounts do not work. See the problems listed above.',
    );
    process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error('Seed failed:', e.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
