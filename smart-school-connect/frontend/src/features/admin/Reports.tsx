import { Box, Button, Typography } from '@mui/material';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AppTable } from '../../components/ui/AppTable';
import { AppTextField } from '../../components/ui/AppTextField';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../services/endpoints';
import { downloadCsv, toInputDate } from '../../utils/format';

interface Row { name: string; userId?: string; className?: string; total: number; completed: number; overdue: number; rate: number }
interface Rep { overall: { total: number; completed: number; overdue: number; rate: number }; students: Row[]; classes: Row[]; teachers: { name: string; assignments: number; reviewed: number; awaitingReview: number }[] }

export default function Reports() {
  const [from, setFrom] = useState(toInputDate(new Date(Date.now() - 30 * 86400000)));
  const [to, setTo] = useState(toInputDate(new Date()));
  const state = useFetch<Rep>(() => adminApi.reports(from, to), [from, to]);
  const cols = (first: string) => [
    { header: first, render: (r: Row) => <strong>{r.name}</strong> },
    { header: 'Done', render: (r: Row) => `${r.completed}/${r.total}`, align: 'right' as const },
    { header: 'Overdue', render: (r: Row) => r.overdue, align: 'right' as const },
    { header: 'Rate', render: (r: Row) => `${r.rate}%`, align: 'right' as const },
  ];
  return (
    <>
      <PageHeader title="Reports" subtitle="Assignments created in the chosen period, and how students are doing on them." />
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <AppTextField label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} sx={{ width: 180 }} />
        <AppTextField label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} sx={{ width: 180 }} />
      </Box>
      <AsyncView state={state}>
        {(r) => (
          <Box sx={{ display: 'grid', gap: 3 }}>
            <AppGrid min={180}>
              <StatCard label="Tasks in period" value={r.overall.total} />
              <StatCard label="Completion rate" value={`${r.overall.rate}%`} tone="success" />
              <StatCard label="Overdue" value={r.overall.overdue} tone={r.overall.overdue ? 'error' : 'success'} />
            </AppGrid>
            <AppCard title="Class performance" action={<Button size="small" startIcon={<Download size={14} />} disabled={!r.classes.length} onClick={() => downloadCsv('class-performance.csv', r.classes.map((c) => ({ Class: c.name, Total: c.total, Completed: c.completed, Overdue: c.overdue, 'Rate %': c.rate })))}>CSV</Button>}>
              {r.classes.length ? <AppTable columns={cols('Class')} rows={r.classes} rowKey={(x) => x.name} /> : <AppEmptyState title="No data for this period" />}
            </AppCard>
            <AppCard title="Student progress" action={<Button size="small" startIcon={<Download size={14} />} disabled={!r.students.length} onClick={() => downloadCsv('student-progress.csv', r.students.map((s) => ({ Student: s.name, ID: s.userId ?? '', Class: s.className ?? '', Total: s.total, Completed: s.completed, Overdue: s.overdue, 'Rate %': s.rate })))}>CSV</Button>}>
              {r.students.length ? <AppTable columns={cols('Student')} rows={r.students} rowKey={(x) => x.userId ?? x.name} /> : <AppEmptyState title="No data for this period" />}
            </AppCard>
            <AppCard title="Teacher activity">
              {r.teachers.length ? <AppTable columns={[{ header: 'Teacher', render: (t) => <strong>{t.name}</strong> }, { header: 'Assignments', render: (t) => t.assignments, align: 'right' }, { header: 'Reviewed', render: (t) => t.reviewed, align: 'right' }, { header: 'Awaiting review', render: (t) => t.awaitingReview, align: 'right' }]} rows={r.teachers} rowKey={(t) => t.name} /> : <Typography color="text.secondary">No teachers yet.</Typography>}
            </AppCard>
          </Box>
        )}
      </AsyncView>
    </>
  );
}
