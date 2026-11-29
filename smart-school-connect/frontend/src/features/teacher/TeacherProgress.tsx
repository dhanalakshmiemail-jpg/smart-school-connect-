import { Box, LinearProgress, Typography } from '@mui/material';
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

interface Prog { classRates: { id: string; name: string; rate: number; total: number; completed: number; overdue: number }[]; needsAttention: { id: string; name: string; rate: number; overdue: number; completed: number; total: number }[]; participation: DayPoint[]; avgMinutes: number; totalMinutes: number }

export default function TeacherProgress() {
  const state = useFetch<Prog>(teacherApi.progress);
  return (
    <>
      <PageHeader title="Student Progress" subtitle="Calculated from your assignments and your students' recorded work." />
      <AsyncView state={state}>
        {(p) => (
          <Box sx={{ display: 'grid', gap: 3 }}>
            <AppGrid min={200}>
              <StatCard label="Average time per task" value={`${p.avgMinutes} min`} tone="info" />
              <StatCard label="Total time logged" value={`${p.totalMinutes} min`} />
            </AppGrid>
            <AppGrid min={320}>
              <AppCard title="Class completion rates">
                {p.classRates.length === 0 ? <AppEmptyState title="No classes yet" /> : p.classRates.map((c) => (
                  <Box key={c.id} sx={{ mb: 1.5 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography sx={{ fontWeight: 600 }}>{c.name}</Typography><Typography color="text.secondary">{c.rate}% · {c.completed}/{c.total}</Typography></Box>
                    <LinearProgress variant="determinate" value={c.rate} sx={{ height: 10, borderRadius: 5 }} aria-label={`${c.name} completion`} />
                  </Box>
                ))}
              </AppCard>
              <AppCard title="Participation, last 14 days"><AppBarChart data={p.participation} /></AppCard>
            </AppGrid>
            <AppCard title="Students needing attention">
              {p.needsAttention.length === 0 ? <AppEmptyState title="Everyone is on track" text="Students with overdue work or a low completion rate will be listed here." /> : p.needsAttention.map((s) => (
                <Box key={s.id} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.8, borderBottom: 1, borderColor: 'divider', gap: 1, flexWrap: 'wrap' }}>
                  <Typography sx={{ fontWeight: 600 }}>{s.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{s.completed}/{s.total} done · {s.overdue} overdue · {s.rate}%</Typography>
                </Box>
              ))}
            </AppCard>
          </Box>
        )}
      </AsyncView>
    </>
  );
}
