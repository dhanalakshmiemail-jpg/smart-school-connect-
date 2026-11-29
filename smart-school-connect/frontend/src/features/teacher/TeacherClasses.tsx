import { Box, Chip, InputAdornment, LinearProgress, TextField, Typography } from '@mui/material';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { StatusChip } from '../../components/common/Chips';
import { PageHeader } from '../../components/common/PageHeader';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppBarChart } from '../../components/ui/AppChart';
import { AppCard } from '../../components/ui/AppCard';
import { AppDialog } from '../../components/ui/AppDialog';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppLoading } from '../../components/ui/AppLoading';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { teacherApi } from '../../services/endpoints';
import type { DayPoint, Summary, TaskView } from '../../types';
import { fmtDate } from '../../utils/format';

interface Cls { id: string; name: string; grade: string; subjects: string[]; students: (Summary & { id: string; name: string; userId: string })[] }

function StudentDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const state = useFetch<{ student: { name: string; userId: string }; summary: Summary; tasks: TaskView[]; minutes: number; trend: DayPoint[] } | null>(() => (id ? teacherApi.student(id) : Promise.resolve(null)), [id]);
  return (
    <AppDialog open={!!id} title={state.data?.student.name ?? 'Student'} onClose={onClose} maxWidth="md">
      {state.loading && !state.data ? <AppLoading /> : state.data && (
        <Box sx={{ display: 'grid', gap: 2 }}>
          <Typography color="text.secondary">Showing work from your assignments only. {state.data.summary.completed}/{state.data.summary.total} complete · {state.data.minutes} minutes logged.</Typography>
          <AppCard title="Completions, last 14 days" pad={2}><AppBarChart data={state.data.trend} height={110} /></AppCard>
          {state.data.tasks.map((t) => (
            <Box key={t.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', py: 0.7, borderBottom: 1, borderColor: 'divider' }}>
              <Box><Typography sx={{ fontWeight: 600 }}>{t.title}</Typography><Typography variant="caption" color="text.secondary">{t.subject} · due {fmtDate(t.dueDate)}{t.actualMinutes ? ` · ${t.actualMinutes} min` : ''}</Typography></Box>
              <StatusChip status={t.status} overdue={t.overdue} />
            </Box>
          ))}
        </Box>
      )}
    </AppDialog>
  );
}

export default function TeacherClasses() {
  const state = useFetch<{ classes: Cls[] }>(teacherApi.classes);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <PageHeader title="Classes & Students" subtitle="Only classes and students assigned to you are shown." />
      <TextField size="small" placeholder="Search students" value={q} onChange={(e) => setQ(e.target.value)} sx={{ mb: 2, width: { xs: '100%', sm: 320 } }} InputProps={{ startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment> }} inputProps={{ 'aria-label': 'Search students' }} />
      <AsyncView state={state}>
        {({ classes }) => classes.length === 0 ? <AppCard><AppEmptyState title="No classes assigned" text="Your administrator will assign classes to you." /></AppCard> : (
          <Box sx={{ display: 'grid', gap: 2.5 }}>
            {classes.map((c) => {
              const list = c.students.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()) || s.userId.toLowerCase().includes(q.toLowerCase()));
              return (
                <AppCard key={c.id} title={`${c.name} · ${c.students.length} students`} action={<Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>{c.subjects.map((s) => <Chip key={s} size="small" variant="outlined" label={s} />)}</Box>}>
                  {list.length === 0 ? <AppEmptyState title="No matching students" /> : list.map((s) => (
                    <Box key={s.id} onClick={() => setOpen(s.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(s.id)} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.2, borderTop: 1, borderColor: 'divider', cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}>
                      <AppAvatar name={s.name} size={38} />
                      <Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 600 }}>{s.name}</Typography><Typography variant="caption" color="text.secondary">{s.userId} · {s.completed}/{s.total} done{s.overdue ? ` · ${s.overdue} overdue` : ''}</Typography></Box>
                      <Box sx={{ width: { xs: 70, sm: 140 } }}><LinearProgress variant="determinate" value={s.rate} aria-label={`${s.name} completion ${s.rate}%`} sx={{ height: 8, borderRadius: 4 }} /></Box>
                    </Box>
                  ))}
                </AppCard>
              );
            })}
          </Box>
        )}
      </AsyncView>
      <StudentDetail id={open} onClose={() => setOpen(null)} />
    </>
  );
}
