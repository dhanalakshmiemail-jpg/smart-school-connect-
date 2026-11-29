import { Alert, Box, MenuItem, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { StatusChip } from '../../components/common/Chips';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { AppBarChart } from '../../components/ui/AppChart';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { parentApi } from '../../services/endpoints';
import type { DayPoint, Summary, TaskView } from '../../types';
import { fmtDate } from '../../utils/format';

interface Detail { student: { name: string }; summary: Summary; tasks: TaskView[]; weekly: DayPoint[]; feedback: { title: string; subject: string; feedback: string }[]; activity: { focusSessions: number; focusMinutes: number; challenges: number } }

export default function ChildProgress() {
  const kids = useFetch<{ children: { id: string; name: string }[] }>(parentApi.children);
  const [id, setId] = useState('');
  useEffect(() => { if (!id && kids.data?.children[0]) setId(kids.data.children[0].id); }, [kids.data, id]);
  const state = useFetch<Detail | null>(() => (id ? parentApi.child(id) : Promise.resolve(null)), [id]);
  return (
    <>
      <PageHeader title="Child Progress" subtitle="Assignments, teacher feedback and weekly learning activity." />
      {kids.data && kids.data.children.length > 1 && (
        <TextField select size="small" label="Child" value={id} onChange={(e) => setId(e.target.value)} sx={{ mb: 2, minWidth: 220 }}>{kids.data.children.map((k) => <MenuItem key={k.id} value={k.id}>{k.name}</MenuItem>)}</TextField>
      )}
      {!id && !kids.loading && <AppCard><AppEmptyState title="No children linked" /></AppCard>}
      {id && (
        <AsyncView state={state}>
          {(d) => d && (
            <Box sx={{ display: 'grid', gap: 3 }}>
              <AppGrid min={180}>
                <StatCard label="Completion" value={`${d.summary.rate}%`} tone="success" />
                <StatCard label="Open tasks" value={d.summary.pending + d.summary.inProgress} />
                <StatCard label="Overdue" value={d.summary.overdue} tone={d.summary.overdue ? 'error' : 'success'} />
                <StatCard label="Focus this week" value={`${d.activity.focusMinutes} min`} hint={`${d.activity.focusSessions} sessions · ${d.activity.challenges} challenges`} tone="info" />
              </AppGrid>
              <AppGrid min={320}>
                <AppCard title="Completions, last 7 days"><AppBarChart data={d.weekly} /></AppCard>
                <AppCard title="Teacher feedback">
                  {d.feedback.length === 0 ? <AppEmptyState title="No feedback yet" /> : d.feedback.map((f, i) => <Alert key={i} severity="success" sx={{ mb: 1, borderRadius: 3 }}><strong>{f.title}</strong> ({f.subject}): {f.feedback}</Alert>)}
                </AppCard>
              </AppGrid>
              <AppCard title="All assignments">
                {d.tasks.length === 0 ? <AppEmptyState title="No assignments yet" /> : d.tasks.map((t) => (
                  <Box key={t.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', py: 0.9, borderBottom: 1, borderColor: 'divider' }}>
                    <Box><Typography sx={{ fontWeight: 600 }}>{t.title}</Typography><Typography variant="caption" color="text.secondary">{t.subject} · due {fmtDate(t.dueDate)}</Typography></Box>
                    <StatusChip status={t.status} overdue={t.overdue} />
                  </Box>
                ))}
              </AppCard>
            </Box>
          )}
        </AsyncView>
      )}
    </>
  );
}
