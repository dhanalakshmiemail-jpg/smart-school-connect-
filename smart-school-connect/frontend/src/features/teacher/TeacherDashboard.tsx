import { Box, Button, Typography } from '@mui/material';
import { AlertTriangle, CheckCircle2, ClipboardList, GraduationCap, Hourglass, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { AppBarChart } from '../../components/ui/AppChart';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { teacherApi } from '../../services/endpoints';
import type { DayPoint } from '../../types';
import { fmtDate, fmtDateTime, greeting } from '../../utils/format';

interface Overview { classes: number; students: number; activeAssignments: number; completedTasks: number; pendingReviews: number; overdue: number; upcoming: { id: string; title: string; subject: string; dueDate: string }[]; recent: { student: string; title: string; at: string }[]; completionTrend: DayPoint[] }

export default function TeacherDashboard() {
  const user = useAppSelector((s) => s.auth.user)!;
  const state = useFetch<Overview>(teacherApi.overview);
  return (
    <>
      <PageHeader title={`${greeting()}, ${user.name.split(' ')[0]}`} subtitle="Your classes at a glance." action={<Button component={Link} to="/teacher/assignments" variant="contained">New assignment</Button>} />
      <AsyncView state={state}>
        {(o) => o.classes === 0 ? (
          <AppCard><AppEmptyState icon={<GraduationCap size={34} />} title="No classes assigned yet" text="Ask your school administrator to assign you to a class. Your overview will fill in automatically." /></AppCard>
        ) : (
          <Box sx={{ display: 'grid', gap: 3 }}>
            <AppGrid min={190}>
              <StatCard label="Classes" value={o.classes} icon={<GraduationCap size={22} />} />
              <StatCard label="Students" value={o.students} icon={<Users size={22} />} tone="info" />
              <StatCard label="Active assignments" value={o.activeAssignments} icon={<ClipboardList size={22} />} />
              <StatCard label="Tasks completed" value={o.completedTasks} icon={<CheckCircle2 size={22} />} tone="success" />
              <StatCard label="Awaiting review" value={o.pendingReviews} icon={<Hourglass size={22} />} tone="warning" />
              <StatCard label="Overdue tasks" value={o.overdue} icon={<AlertTriangle size={22} />} tone={o.overdue ? 'error' : 'success'} />
            </AppGrid>
            <AppGrid min={320}>
              <AppCard title="Completions, last 7 days"><AppBarChart data={o.completionTrend} /></AppCard>
              <AppCard title="Upcoming deadlines">
                {o.upcoming.length ? o.upcoming.map((u) => <Box key={u.id} sx={{ py: 0.7 }}><Typography sx={{ fontWeight: 600 }}>{u.title}</Typography><Typography variant="caption" color="text.secondary">{u.subject} · {fmtDate(u.dueDate)}</Typography></Box>) : <AppEmptyState title="No upcoming deadlines" />}
              </AppCard>
            </AppGrid>
            <AppCard title="Recent class activity">
              {o.recent.length ? o.recent.map((r, i) => <Box key={i} sx={{ py: 0.6 }}><Typography variant="body2"><strong>{r.student}</strong> completed {r.title}</Typography><Typography variant="caption" color="text.secondary">{fmtDateTime(r.at)}</Typography></Box>) : <AppEmptyState title="No activity yet" text="Completions will appear here as students work." />}
            </AppCard>
          </Box>
        )}
      </AsyncView>
    </>
  );
}
