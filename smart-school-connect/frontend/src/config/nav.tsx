import { BarChart3, BookOpenCheck, CalendarDays, ClipboardCheck, ClipboardList, Compass, Flower2, Gamepad2, GraduationCap, Leaf, LayoutDashboard, ListChecks, Megaphone, MessageSquare, School, Server, Sparkles, Timer, TrendingUp, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Role } from '../types';

export interface NavItem { to: string; label: string; icon: ReactNode }
const i = 20;

export const navByRole: Record<Role, NavItem[]> = {
  student: [
    { to: '/student/dashboard', label: 'Home', icon: <LayoutDashboard size={i} /> },
    { to: '/student/tasks', label: 'My Tasks', icon: <ListChecks size={i} /> },
    { to: '/student/focus', label: 'Focus Mode', icon: <Timer size={i} /> },
    { to: '/student/activities', label: 'Activity Corner', icon: <Gamepad2 size={i} /> },
    { to: '/student/calm-corner', label: 'Calm Corner', icon: <Leaf size={i} /> },
    { to: '/student/progress', label: 'Progress Garden', icon: <Flower2 size={i} /> },
    { to: '/student/discover', label: 'Discover', icon: <Compass size={i} /> },
    { to: '/student/reflection', label: 'Weekly Reflection', icon: <BookOpenCheck size={i} /> },
    { to: '/student/messages', label: 'Messages', icon: <MessageSquare size={i} /> },
    { to: '/student/ai-companion', label: 'AI Study Companion', icon: <Sparkles size={i} /> },
  ],
  teacher: [
    { to: '/teacher/dashboard', label: 'Overview', icon: <LayoutDashboard size={i} /> },
    { to: '/teacher/classes', label: 'Classes', icon: <Users size={i} /> },
    { to: '/teacher/assignments', label: 'Assignments', icon: <ClipboardList size={i} /> },
    { to: '/teacher/reviews', label: 'Reviews', icon: <ClipboardCheck size={i} /> },
    { to: '/teacher/progress', label: 'Progress', icon: <TrendingUp size={i} /> },
    { to: '/teacher/calendar', label: 'Calendar', icon: <CalendarDays size={i} /> },
    { to: '/teacher/messages', label: 'Messages', icon: <MessageSquare size={i} /> },
    { to: '/teacher/ai-assistant', label: 'AI Assistant', icon: <Sparkles size={i} /> },
  ],
  parent: [
    { to: '/parent/dashboard', label: 'Family Overview', icon: <LayoutDashboard size={i} /> },
    { to: '/parent/children', label: 'Child Progress', icon: <GraduationCap size={i} /> },
    { to: '/parent/task-planner', label: 'Task Planner', icon: <ClipboardList size={i} /> },
    { to: '/parent/calendar', label: 'Calendar', icon: <CalendarDays size={i} /> },
    { to: '/parent/messages', label: 'Messages', icon: <MessageSquare size={i} /> },
    { to: '/parent/ai-companion', label: 'AI Companion', icon: <Sparkles size={i} /> },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Overview', icon: <LayoutDashboard size={i} /> },
    { to: '/admin/users', label: 'Users', icon: <Users size={i} /> },
    { to: '/admin/classes', label: 'Classes', icon: <School size={i} /> },
    { to: '/admin/reports', label: 'Reports', icon: <BarChart3 size={i} /> },
    { to: '/admin/announcements', label: 'Announcements', icon: <Megaphone size={i} /> },
    { to: '/admin/system', label: 'System & Audit', icon: <Server size={i} /> },
  ],
};

export const roleLabel: Record<Role, string> = { student: 'Student', teacher: 'Teacher', parent: 'Parent', admin: 'Administrator' };
