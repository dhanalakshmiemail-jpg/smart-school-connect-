import { Box, Typography } from '@mui/material';
import { AlertTriangle, CheckCircle2, GraduationCap, School, UserRound, Users } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { AppBarChart } from '../../components/ui/AppChart';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../services/endpoints';
import { fmtDateTime } from '../../utils/format';

interface Ov { students: number; teachers: number; parents: number; activeUsers: number; classes: number; assignments: number; completed: number; pending: number; overdue: number; recent: { id: string; actor: string; action: string; target: string; at: string }[] }

export default function AdminDashboard() {
  const state = useFetch<Ov>(adminApi.overview);
  return (
    <>
      <PageHeader title="School Overview" subtitle="Accounts, classes and learning activity across the school." />
      <AsyncView state={state}>
        {(o) => (
          <Box sx={{ display: 'grid', gap: 3 }}>
            <AppGrid min={190}>
              <StatCard label="Students" value={o.students} icon={<GraduationCap size={22} />} />
              <StatCard label="Teachers" value={o.teachers} icon={<Users size={22} />} tone="info" />
              <StatCard label="Parents" value={o.parents} icon={<UserRound size={22} />} tone="warning" />
              <StatCard label="Classes" value={o.classes} icon={<School size={22} />} tone="success" />
              <StatCard label="Active accounts" value={o.activeUsers} icon={<CheckCircle2 size={22} />} tone="success" />
              <StatCard label="Overdue tasks" value={o.overdue} icon={<AlertTriangle size={22} />} tone={o.overdue ? 'error' : 'success'} />
            </AppGrid>
            <AppGrid min={320}>
              <AppCard title={`Assignment tasks (${o.assignments} assignments)`}><AppBarChart data={[{ label: 'Completed', value: o.completed }, { label: 'Open', value: o.pending }, { label: 'Overdue', value: o.overdue }]} /></AppCard>
              <AppCard title="Recent activity">
                {o.recent.length === 0 ? <AppEmptyState title="No activity yet" /> : o.recent.map((r) => <Box key={r.id} sx={{ py: 0.6 }}><Typography variant="body2"><strong>{r.actor}</strong> · {r.action} {r.target}</Typography><Typography variant="caption" color="text.secondary">{fmtDateTime(r.at)}</Typography></Box>)}
              </AppCard>
            </AppGrid>
          </Box>
        )}
      </AsyncView>
    </>
  );
}
