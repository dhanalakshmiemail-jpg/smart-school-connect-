import { SchoolClass, User } from '../models';
import type { AuthUser } from '../types/auth';
import { HttpError } from '../utils/helpers';

export async function teacherClassIds(teacherId: string): Promise<string[]> {
  const classes = await SchoolClass.find({ teacherIds: teacherId }).select('_id');
  return classes.map((c) => String(c._id));
}

export async function teacherStudentIds(teacherId: string): Promise<string[]> {
  const classIds = await teacherClassIds(teacherId);
  if (!classIds.length) return [];
  const students = await User.find({ role: 'student', classId: { $in: classIds }, active: true }).select('_id');
  return students.map((s) => String(s._id));
}

export async function canAccessStudent(user: AuthUser, studentId: string): Promise<boolean> {
  if (user.role === 'admin') return true;
  if (user.role === 'student') return user.id === studentId;
  if (user.role === 'parent') return user.childIds.includes(studentId);
  const student = await User.findOne({ _id: studentId, role: 'student' }).select('classId');
  if (!student?.classId) return false;
  return (await teacherClassIds(user.id)).includes(String(student.classId));
}

export async function assertStudentAccess(user: AuthUser, studentId: string) {
  if (!(await canAccessStudent(user, studentId))) throw new HttpError(403, 'You do not have access to this student.');
}

/** Everyone the given user is allowed to message. Admins use announcements instead. */
export async function allowedContactIds(user: AuthUser): Promise<string[]> {
  if (user.role === 'teacher') {
    const studentIds = await teacherStudentIds(user.id);
    const parents = await User.find({ role: 'parent', active: true, childIds: { $in: studentIds } }).select('_id');
    return [...studentIds, ...parents.map((p) => String(p._id))];
  }
  let classIds: string[] = [];
  if (user.role === 'student' && user.classId) classIds = [user.classId];
  if (user.role === 'parent') {
    const kids = await User.find({ _id: { $in: user.childIds } }).select('classId');
    classIds = kids.filter((k) => k.classId).map((k) => String(k.classId));
  }
  if (!classIds.length) return [];
  const classes = await SchoolClass.find({ _id: { $in: classIds } }).select('teacherIds');
  return Array.from(new Set(classes.flatMap((c) => c.teacherIds.map(String))));
}

export async function parentIdsOf(studentIds: string[]): Promise<string[]> {
  const parents = await User.find({ role: 'parent', active: true, childIds: { $in: studentIds } }).select('_id');
  return parents.map((p) => String(p._id));
}
