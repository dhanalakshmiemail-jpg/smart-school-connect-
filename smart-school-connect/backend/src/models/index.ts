import { Schema, model } from 'mongoose';

export type { Role } from '../types/auth';
export const ROLES = ['student', 'teacher', 'parent', 'admin'] as const;
const ref = (to: string) => ({ type: Schema.Types.ObjectId, ref: to });
const PRIORITY = ['low', 'medium', 'high'];

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    userId: { type: String, required: true, unique: true, uppercase: true, trim: true },
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    role: { type: String, enum: ROLES, required: true, index: true },
    passwordHash: { type: String, select: false },
    pinHash: { type: String, select: false },
    active: { type: Boolean, default: true },
    classId: ref('SchoolClass'),
    childIds: [ref('User')],
    lastLoginAt: Date,
  },
  { timestamps: true },
);
export const User = model('User', userSchema);

const classSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    grade: { type: String, default: '' },
    subjects: [String],
    teacherIds: [ref('User')],
  },
  { timestamps: true },
);
export const SchoolClass = model('SchoolClass', classSchema);

const assignmentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    instructions: { type: String, default: '' },
    subject: { type: String, required: true },
    classId: { ...ref('SchoolClass'), required: true, index: true },
    studentIds: [ref('User')],
    teacherId: { ...ref('User'), required: true, index: true },
    dueDate: { type: Date, required: true },
    priority: { type: String, enum: PRIORITY, default: 'medium' },
    expectedMinutes: { type: Number, default: 30 },
    requiresSubmission: { type: Boolean, default: false },
  },
  { timestamps: true },
);
export const Assignment = model('Assignment', assignmentSchema);

const studentTaskSchema = new Schema(
  {
    assignmentId: { ...ref('Assignment'), required: true },
    studentId: { ...ref('User'), required: true, index: true },
    status: { type: String, enum: ['assigned', 'in_progress', 'completed', 'reviewed'], default: 'assigned' },
    startedAt: Date,
    completedAt: Date,
    actualMinutes: Number,
    submissionText: { type: String, default: '' },
    feedback: { type: String, default: '' },
    reviewedAt: Date,
  },
  { timestamps: true },
);
studentTaskSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });
export const StudentTask = model('StudentTask', studentTaskSchema);

const batchSchema = new Schema(
  {
    assignmentId: { ...ref('Assignment'), required: true },
    studentId: { ...ref('User'), required: true, index: true },
    parentId: { ...ref('User'), required: true, index: true },
    title: { type: String, default: '' },
    items: [
      {
        title: { type: String, required: true },
        notes: { type: String, default: '' },
        expectedMinutes: Number,
        scheduledFor: Date,
        done: { type: Boolean, default: false },
        doneAt: Date,
      },
    ],
    released: { type: Boolean, default: false },
    releasedAt: Date,
  },
  { timestamps: true },
);
export const TaskBatch = model('TaskBatch', batchSchema);

const todoSchema = new Schema(
  {
    studentId: { ...ref('User'), required: true, index: true },
    title: { type: String, required: true, trim: true },
    notes: { type: String, default: '' },
    priority: { type: String, enum: PRIORITY, default: 'medium' },
    category: { type: String, default: 'General' },
    startAt: Date,
    expectedAt: Date,
    dueDate: Date,
    status: { type: String, enum: ['open', 'done'], default: 'open' },
    completedAt: Date,
    actualMinutes: Number,
  },
  { timestamps: true },
);
export const PersonalTodo = model('PersonalTodo', todoSchema);

const messageSchema = new Schema(
  {
    fromId: { ...ref('User'), required: true, index: true },
    toId: { ...ref('User'), required: true, index: true },
    body: { type: String, required: true, maxlength: 2000 },
    readAt: Date,
  },
  { timestamps: true },
);
export const Message = model('Message', messageSchema);

const notificationSchema = new Schema(
  {
    userId: { ...ref('User'), required: true, index: true },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    type: { type: String, enum: ['info', 'assignment', 'message', 'announcement', 'review'], default: 'info' },
    readAt: Date,
  },
  { timestamps: true },
);
export const Notification = model('Notification', notificationSchema);

export const FocusSession = model(
  'FocusSession',
  new Schema({ studentId: { ...ref('User'), required: true, index: true }, minutes: { type: Number, required: true }, label: { type: String, default: '' } }, { timestamps: true }),
);

export const MOODS = ['happy', 'excited', 'calm', 'tired', 'stressed', 'unmotivated'] as const;
export const MoodJournal = model(
  'MoodJournal',
  new Schema({ studentId: { ...ref('User'), required: true, index: true }, mood: { type: String, enum: MOODS, required: true }, note: { type: String, default: '' } }, { timestamps: true }),
);

export const Favourite = model(
  'Favourite',
  new Schema(
    { studentId: { ...ref('User'), required: true, index: true }, kind: { type: String, enum: ['fact', 'quote', 'trend'], required: true }, text: { type: String, required: true }, source: { type: String, default: '' } },
    { timestamps: true },
  ),
);

export const ActivityResult = model(
  'ActivityResult',
  new Schema({ studentId: { ...ref('User'), required: true, index: true }, activity: { type: String, required: true }, score: { type: Number, required: true }, max: { type: Number, required: true } }, { timestamps: true }),
);

export const ActivityLog = model(
  'ActivityLog',
  new Schema({ actorId: ref('User'), actorName: String, action: { type: String, required: true, index: true }, target: String, meta: Schema.Types.Mixed }, { timestamps: true }),
);
