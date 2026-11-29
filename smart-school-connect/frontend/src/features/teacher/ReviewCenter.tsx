import { Alert, Box, Button, Tab, Tabs, Typography } from '@mui/material';
import { useState } from 'react';
import { StatusChip } from '../../components/common/Chips';
import { PageHeader } from '../../components/common/PageHeader';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppDialog } from '../../components/ui/AppDialog';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppTextField } from '../../components/ui/AppTextField';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { teacherApi } from '../../services/endpoints';
import type { TaskView } from '../../types';
import { fmtDate, fmtDateTime } from '../../utils/format';

type Row = TaskView & { studentName: string };

export default function ReviewCenter() {
  const state = useFetch<{ pending: Row[]; reviewed: Row[]; overdue: Row[] }>(teacherApi.reviews);
  const [tab, setTab] = useState(0);
  const [target, setTarget] = useState<Row | null>(null);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    if (!target) return;
    setBusy(true); setErr('');
    try { await teacherApi.review(target.id, feedback); setTarget(null); setFeedback(''); state.reload(); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Review Center" subtitle="Read submitted work, give feedback and mark it reviewed." />
      <AsyncView state={state}>
        {(d) => {
          const lists = [d.pending, d.reviewed, d.overdue];
          const rows = lists[tab];
          return (
            <>
              <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
                <Tab label={`Needs review (${d.pending.length})`} /><Tab label={`Reviewed (${d.reviewed.length})`} /><Tab label={`Overdue (${d.overdue.length})`} />
              </Tabs>
              {rows.length === 0 ? <AppCard><AppEmptyState title={tab === 0 ? 'Nothing to review' : tab === 1 ? 'No reviewed work yet' : 'No overdue work'} /></AppCard> : (
                <Box sx={{ display: 'grid', gap: 1.5 }}>
                  {rows.map((r) => (
                    <AppCard key={r.id} pad={2}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 700 }}>{r.title} <Typography component="span" color="text.secondary">· {r.studentName}</Typography></Typography>
                          <Typography variant="caption" color="text.secondary">Due {fmtDate(r.dueDate)}{r.completedAt ? ` · submitted ${fmtDateTime(r.completedAt)}` : ''}{r.actualMinutes ? ` · ${r.actualMinutes} min` : ''}</Typography>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}><StatusChip status={r.status} overdue={r.overdue} />{r.status === 'completed' && <Button size="small" variant="contained" onClick={() => { setTarget(r); setFeedback(''); }}>Review</Button>}</Box>
                      </Box>
                      {r.submissionText && <Box sx={{ mt: 1.2, p: 1.5, borderRadius: 3, bgcolor: 'action.hover', whiteSpace: 'pre-wrap' }}><Typography variant="overline" color="text.secondary">Student's work</Typography><Typography>{r.submissionText}</Typography></Box>}
                      {r.feedback && <Alert severity="success" sx={{ mt: 1.2, borderRadius: 3 }}>{r.feedback}</Alert>}
                    </AppCard>
                  ))}
                </Box>
              )}
            </>
          );
        }}
      </AsyncView>
      <AppDialog open={!!target} title={`Feedback for ${target?.studentName ?? ''}`} onClose={() => setTarget(null)} actions={<><Button onClick={() => setTarget(null)}>Cancel</Button><AppButton loading={busy} disabled={!feedback.trim()} onClick={submit}>Mark reviewed</AppButton></>}>
        <Box sx={{ display: 'grid', gap: 2 }}>
          {err && <Alert severity="error">{err}</Alert>}
          {target?.submissionText && <Typography sx={{ whiteSpace: 'pre-wrap' }}>{target.submissionText}</Typography>}
          <AppTextField label="Your feedback" multiline minRows={4} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </Box>
      </AppDialog>
    </>
  );
}
