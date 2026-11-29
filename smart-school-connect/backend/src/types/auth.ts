export type Role = 'student' | 'teacher' | 'parent' | 'admin';
export interface AuthUser {
  id: string;
  role: Role;
  name: string;
  classId?: string;
  childIds: string[];
}
