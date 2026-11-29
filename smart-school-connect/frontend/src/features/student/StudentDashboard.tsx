import { Box, Button, Chip, Typography } from '@mui/material';
import { CheckCircle2, Clock, Flame, ListChecks, Sprout } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import { PriorityChip } from '../../components/common/Chips';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { dailyGoals, dailyPick, facts, miniChallenges, quotes } from '../../config/content';
import { useFetch } from '../../hooks/useFetch';
import { studentApi } from '../../services/endpoints';
import type { Summary, TaskView } from '../../types';
import { fmtDate, fmtDateTime, greeting } from '../../utils/format';

interface Dash { summary: Summary; todos: { open: number; done: number }; recent: { text: string; at: string }[]; points: number; level: number; next: { name: string; required: number } | null }

export default function StudentDashboard() {
  const user = useAppSelector((s) => s.auth.user)!;
  const state = useFetch<Dash>(studentApi.dashboard);
  const fact = dailyPick(facts);
  return (
    <>
      <PageHeader title={`${greeting()}, ${user.name.split(' ')[0]}!`} subtitle={new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} action={<AppAvatar name={user.name} size={52} />} />
      <AsyncView state={state}>
        {(d) => (
          <Box sx={{ display: 'grid', gap: 3 }}>
            <AppGrid min={200}>
              <StatCard label="Tasks to do" value={d.summary.pending + d.summary.inProgress} icon={<ListChecks size={22} />} />
              <StatCard label="Completed" value={d.summary.completed} icon={<CheckCircle2 size={22} />} tone="success" />
              <StatCard label="Overdue" value={d.summary.overdue} icon={<Clock size={22} />} tone={d.summary.overdue ? 'error' : 'info'} hint={d.summary.overdue ? 'Start with the smallest one' : 'You are on track'} />
              <StatCard label="Garden points" value={d.points} icon={<Sprout size={22} />} tone="success" hint={d.next ? `Next: ${d.next.name} at ${d.next.required}` : 'Garden fully grown'} />
            </AppGrid>

            <AppCard title="Today's Pulse" sx={{ background: (t) => `linear-gradient(135deg, ${t.palette.primary.main}22, ${t.palette.background.paper})` }}>
              <AppGrid min={220} gap={2}>
                <Box><Typography variant="overline" color="text.secondary">Main goal</Typography><Typography sx={{ fontWeight: 600 }}>{dailyPick(dailyGoals)}</Typography></Box>
                <Box><Typography variant="overline" color="text.secondary">Mini challenge</Typography><Typography sx={{ fontWeight: 600 }}>{dailyPick(miniChallenges, 1)}</Typography></Box>
                <Box><Typography variant="overline" color="text.secondary">Did you know? · {fact.category}</Typography><Typography sx={{ fontWeight: 600 }}>{fact.text}</Typography></Box>
                <Box><Typography variant="overline" color="text.secondary">Today's motivation</Typography><Typography sx={{ fontWeight: 600 }}>"{dailyPick(quotes, 2)}"</Typography></Box>
              </AppGrid>
              <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
                <Button component={Link} to="/student/focus" size="small" variant="contained" startIcon={<Flame size={16} />}>Start a focus session</Button>
                <Button component={Link} to="/student/calm-corner" size="small" variant="outlined">Take a calm break</Button>
              </Box>
            </AppCard>

            <AppGrid min={320}>
              <AppCard title="Upcoming deadlines" action={<Button component={Link} to="/student/tasks" size="small">All tasks</Button>}>
                {d.summary.upcoming?.length ? (
                  <Box sx={{ display: 'grid', gap: 1.2 }}>
                    {d.summary.upcoming.map((t: TaskView) => (
                      <Box key={t.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 600 }}>{t.title}</Typography>
                          <Typography variant="caption" color="text.secondary">{t.subject} · due {fmtDate(t.dueDate)}</Typography>
                        </Box>
                        {t.overdue ? <Chip size="small" color="error" label="Overdue" /> : <PriorityChip priority={t.priority} />}
                      </Box>
                    ))}
                  </Box>
                ) : <AppEmptyState title="Nothing due" text="When your teachers assign work, it will appear here." />}
              </AppCard>
              <AppCard title="Recent activity">
                {d.recent.length ? d.recent.map((r, i) => (
                  <Box key={i} sx={{ py: 0.8, borderBottom: i < d.recent.length - 1 ? 1 : 0, borderColor: 'divider' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{r.text}</Typography>
                    <Typography variant="caption" color="text.secondary">{fmtDateTime(r.at)}</Typography>
                  </Box>
                )) : <AppEmptyState title="No activity yet" text="Complete a task or a focus session to see it here." />}
              </AppCard>
            </AppGrid>
          </Box>
        )}
      </AsyncView>
    </>
  );
}
