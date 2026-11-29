import { Box, Typography } from '@mui/material';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { AppCard } from '../../components/ui/AppCard';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { studentApi } from '../../services/endpoints';

interface Reflection { tasksCompleted: number; personalTasksCompleted: number; focusSessions: number; focusMinutes: number; challenges: number; factsSaved: number; achievementsUnlocked: number; pending: number; suggestions: string[] }

export default function WeeklyReflection() {
  const state = useFetch<Reflection>(studentApi.reflection);
  return (
    <>
      <PageHeader title="Weekly Reflection" subtitle="Your last 7 days, based on what you actually did." />
      <AsyncView state={state}>
        {(r) => (
          <Box sx={{ display: 'grid', gap: 3 }}>
            <AppGrid min={190}>
              <StatCard label="Assignments completed" value={r.tasksCompleted} tone="success" />
              <StatCard label="Personal tasks done" value={r.personalTasksCompleted} />
              <StatCard label="Focus sessions" value={r.focusSessions} hint={`${r.focusMinutes} minutes`} tone="info" />
              <StatCard label="Challenges played" value={r.challenges} tone="warning" />
              <StatCard label="Discoveries saved" value={r.factsSaved} />
              <StatCard label="Achievements unlocked (total)" value={r.achievementsUnlocked} tone="success" />
            </AppGrid>
            <AppCard title="Still ahead">
              <Typography>You have <strong>{r.pending}</strong> assigned task{r.pending === 1 ? '' : 's'} still open.</Typography>
            </AppCard>
            <AppCard title="Ideas for next week">
              <Typography variant="caption" color="text.secondary">Suggestions generated from your activity numbers, not teacher feedback.</Typography>
              <Box component="ul" sx={{ mt: 1, pl: 2.5 }}>{r.suggestions.map((s) => <li key={s}><Typography>{s}</Typography></li>)}</Box>
            </AppCard>
          </Box>
        )}
      </AsyncView>
    </>
  );
}
