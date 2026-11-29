import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLoading } from '../components/ui/AppLoading';
import RoleLayout from '../layouts/RoleLayout';
import { HomeRedirect, PublicOnly, RequireRole } from './guards';
import { NotFoundPage, UnauthorizedPage } from './StatusPages';

const Login = lazy(() => import('../features/auth/LoginPage'));
const Messages = lazy(() => import('../features/communication/MessagesPage'));
const AiChat = lazy(() => import('../features/ai/AiChatPage'));

const StudentHome = lazy(() => import('../features/student/StudentDashboard'));
const StudentTasks = lazy(() => import('../features/student/StudentTasks'));
const Focus = lazy(() => import('../features/student/FocusMode'));
const Activities = lazy(() => import('../features/student/ActivityCorner'));
const Calm = lazy(() => import('../features/student/CalmCorner'));
const Garden = lazy(() => import('../features/student/ProgressGarden'));
const Discover = lazy(() => import('../features/student/Discover'));
const Reflection = lazy(() => import('../features/student/WeeklyReflection'));

const TeacherHome = lazy(() => import('../features/teacher/TeacherDashboard'));
const TeacherClasses = lazy(() => import('../features/teacher/TeacherClasses'));
const TeacherAssignments = lazy(() => import('../features/assignments/AssignmentStudio'));
const TeacherReviews = lazy(() => import('../features/teacher/ReviewCenter'));
const TeacherProgress = lazy(() => import('../features/teacher/TeacherProgress'));
const CalendarPage = lazy(() => import('../features/communication/CalendarPage'));

const ParentHome = lazy(() => import('../features/parent/ParentDashboard'));
const ParentChildren = lazy(() => import('../features/parent/ChildProgress'));
const ParentPlanner = lazy(() => import('../features/parent/TaskPlanner'));

const AdminHome = lazy(() => import('../features/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('../features/admin/UserManagement'));
const AdminClasses = lazy(() => import('../features/admin/ClassManagement'));
const AdminReports = lazy(() => import('../features/admin/Reports'));
const AdminAnnouncements = lazy(() => import('../features/admin/Announcements'));
const AdminSystem = lazy(() => import('../features/admin/SystemAudit'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<AppLoading />}>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route path="/student" element={<RequireRole role="student"><RoleLayout /></RequireRole>}>
          <Route path="dashboard" element={<StudentHome />} />
          <Route path="tasks" element={<StudentTasks />} />
          <Route path="focus" element={<Focus />} />
          <Route path="activities" element={<Activities />} />
          <Route path="calm-corner" element={<Calm />} />
          <Route path="progress" element={<Garden />} />
          <Route path="discover" element={<Discover />} />
          <Route path="reflection" element={<Reflection />} />
          <Route path="messages" element={<Messages />} />
          <Route path="ai-companion" element={<AiChat />} />
        </Route>

        <Route path="/teacher" element={<RequireRole role="teacher"><RoleLayout /></RequireRole>}>
          <Route path="dashboard" element={<TeacherHome />} />
          <Route path="classes" element={<TeacherClasses />} />
          <Route path="assignments" element={<TeacherAssignments />} />
          <Route path="reviews" element={<TeacherReviews />} />
          <Route path="progress" element={<TeacherProgress />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="messages" element={<Messages />} />
          <Route path="ai-assistant" element={<AiChat />} />
        </Route>

        <Route path="/parent" element={<RequireRole role="parent"><RoleLayout /></RequireRole>}>
          <Route path="dashboard" element={<ParentHome />} />
          <Route path="children" element={<ParentChildren />} />
          <Route path="task-planner" element={<ParentPlanner />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="messages" element={<Messages />} />
          <Route path="ai-companion" element={<AiChat />} />
        </Route>

        <Route path="/admin" element={<RequireRole role="admin"><RoleLayout /></RequireRole>}>
          <Route path="dashboard" element={<AdminHome />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="classes" element={<AdminClasses />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="announcements" element={<AdminAnnouncements />} />
          <Route path="system" element={<AdminSystem />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
