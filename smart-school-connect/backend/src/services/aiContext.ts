import { PersonalTodo, StudentTask, TaskBatch, User, Assignment } from '../models';
import type { AuthUser } from '../types/auth';
import { HttpError } from '../utils/helpers';
import { assertStudentAccess, teacherStudentIds } from './access';
import { loadTaskViews, summarize, TaskView } from './stats';

export interface AIPlan {
  system: string;
  prompt: string;
  fallback: string;
}

const fmt = (d?: Date) => (d ? new Date(d).toISOString().slice(0, 10) : 'n/a');
const taskLine = (t: TaskView) => `- ${t.title} (${t.subject}) due ${fmt(t.dueDate)}, status ${t.status}${t.overdue ? ', OVERDUE' : ''}, about ${t.expectedMinutes} min${t.feedback ? `, teacher feedback: ${t.feedback}` : ''}`;
const RULES = 'Use ONLY the DATA block for facts about school records. If something is not in DATA, say you do not have it. Never invent grades, names, dates or messages. Keep answers short and friendly.';

export async function buildPlan(user: AuthUser, task: string, message: string, childId?: string): Promise<AIPlan> {
  if (user.role === 'student') return studentPlan(user, message);
  if (user.role === 'teacher') return teacherPlan(user, task, message);
  if (user.role === 'parent') return parentPlan(user, message, childId);
  throw new HttpError(403, 'AI assistance is not available for this role.');
}

async function studentPlan(user: AuthUser, message: string): Promise<AIPlan> {
  const views = await loadTaskViews({ studentId: user.id });
  const todos = await PersonalTodo.find({ studentId: user.id, status: 'open' }).limit(10).lean();
  const s = summarize(views);
  const data = [`Assigned tasks:`, ...views.filter((v) => !['completed', 'reviewed'].includes(v.status)).map(taskLine), `Personal to-dos: ${todos.map((t) => t.title).join('; ') || 'none'}`].join('\n');
  const next = s.upcoming[0];
  return {
    system: `You are the Study Companion for a school student. Explain concepts simply, break work into small steps, and give hints rather than full answers to homework. ${RULES}`,
    prompt: `DATA:\n${data}\n\nSTUDENT QUESTION:\n${message}`,
    fallback: `The AI helper is not available right now, but here is what your records show: ${s.pending + s.inProgress} open task(s), ${s.overdue} overdue.${next ? ` Next up: "${next.title}", due ${fmt(next.dueDate)}.` : ' Nothing is waiting for you.'} Try splitting your next task into 15-minute steps.`,
  };
}

async function teacherPlan(user: AuthUser, task: string, message: string): Promise<AIPlan> {
  if (task === 'improve_message') {
    return {
      system: 'You help a teacher polish a message to a parent. Keep it warm, clear, respectful and concise. Return only the improved message text. Do not add facts.',
      prompt: `Improve this message:\n${message}`,
      fallback: message,
    };
  }
  if (task === 'draft_announcement') {
    return {
      system: 'You help a teacher draft a short school announcement. Return only the announcement text with a one-line title first. Do not invent dates or events beyond what is given.',
      prompt: `Draft an announcement about:\n${message}`,
      fallback: `Class update\n${message}`,
    };
  }
  const studentIds = await teacherStudentIds(user.id);
  const myAssignments = await Assignment.find({ teacherId: user.id }).select('_id');
  const views = await loadTaskViews({ studentId: { $in: studentIds }, assignmentId: { $in: myAssignments.map((a) => a._id) } });
  const students = await User.find({ _id: { $in: studentIds } }).select('name').lean();
  const lines = students.map((st) => {
    const s = summarize(views.filter((v) => v.studentId === String(st._id)));
    return `- ${st.name}: ${s.completed}/${s.total} completed, ${s.overdue} overdue`;
  });
  const attention = students.filter((st) => summarize(views.filter((v) => v.studentId === String(st._id))).overdue > 0).map((s) => s.name);
  return {
    system: `You are a Teaching Assistant. Summarise progress and suggest next steps. Suggestions are advice for the teacher, not school records. ${RULES}`,
    prompt: `DATA (students in your classes, your assignments only):\n${lines.join('\n') || 'No students'}\n\nTEACHER REQUEST:\n${message}`,
    fallback: `The AI helper is not available right now. From your records: ${students.length} student(s), ${views.length} task(s), ${summarize(views).overdue} overdue.${attention.length ? ` Students with overdue work: ${attention.join(', ')}.` : ''}`,
  };
}

async function parentPlan(user: AuthUser, message: string, childId?: string): Promise<AIPlan> {
  const ids = childId ? [childId] : user.childIds;
  for (const id of ids) await assertStudentAccess(user, id);
  const kids = await User.find({ _id: { $in: ids } }).select('name').lean();
  const blocks: string[] = [];
  const falls: string[] = [];
  for (const kid of kids) {
    const views = await loadTaskViews({ studentId: kid._id });
    const batches = await TaskBatch.find({ studentId: kid._id, parentId: user.id }).select('items released').lean();
    const s = summarize(views);
    blocks.push(`Child: ${kid.name}\nSummary: ${s.completed}/${s.total} done, ${s.overdue} overdue\n${views.filter((v) => !['completed', 'reviewed'].includes(v.status)).map(taskLine).join('\n')}\nFamily subtasks: ${batches.reduce((n, b) => n + b.items.length, 0)}`);
    falls.push(`${kid.name}: ${s.completed}/${s.total} tasks done, ${s.overdue} overdue${s.upcoming[0] ? `, next due "${s.upcoming[0].title}" on ${fmt(s.upcoming[0].dueDate)}` : ''}`);
  }
  return {
    system: `You are a Parent Companion. Answer questions about the linked child's schoolwork and suggest manageable schedules. ${RULES}`,
    prompt: `DATA:\n${blocks.join('\n\n') || 'No linked children'}\n\nPARENT QUESTION:\n${message}`,
    fallback: `The AI helper is not available right now. From school records: ${falls.join(' | ') || 'no linked children'}.`,
  };
}

// Kept for completeness: counts used by system health.
export const taskCount = () => StudentTask.countDocuments();
