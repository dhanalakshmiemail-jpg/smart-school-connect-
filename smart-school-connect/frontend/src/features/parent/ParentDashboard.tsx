import { Alert, Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { ProgressRing } from '../../components/ui/AppChart';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { parentApi } from '../../services/endpoints';
import type { Summary } from '../../types';
import { fmtDateTime } from '../../utils/format';

interface Child { id: string; name: string; userId: string; className: string; summary: Summary; latestFeedback: { title: string; feedback: string } | null }

export default function ParentDashboard() {
  const state = useFetch<{ children: Child[]; recent: { _id: string; title: string; body: string; createdAt: string }[] }>(parentApi.children);
  return (
    <>
      <PageHeader title="Family Overview" subtitle="How your children are doing at school." />
      <AsyncView state={state}>
        {({ children, recent }) => children.length === 0 ? (
          <AppCard><AppEmptyState title="No children linked yet" text="Ask the school administrator to link your account to your child." /></AppCard>
        ) : (
          <Box sx={{ display: 'grid', gap: 3 }}>
            <AppGrid min={320}>
              {children.map((c) => (
                <AppCard key={c.id}>
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    <ProgressRing value={c.summary.rate} label={`${c.name} completion`} />
                    <Box sx={{ minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><AppAvatar name={c.name} size={30} /><Typography variant="h6">{c.name}</Typography></Box>
                      <Typography variant="body2" color="text.secondary">{c.className || 'No class yet'}</Typography>
                      <Typography variant="body2" sx={{ mt: 0.5 }}>{c.summary.completed}/{c.summary.total} tasks done · {c.summary.pending + c.summary.inProgress} open · {c.summary.overdue} overdue</Typography>
                    </Box>
                  </Box>
                  {c.summary.overdue > 0 && <Alert severity="warning" sx={{ mt: 2, borderRadius: 3 }}>{c.summary.overdue} overdue task(s). Planning small steps may help.</Alert>}
                  {c.latestFeedback && <Alert severity="success" sx={{ mt: 1.5, borderRadius: 3 }}><strong>Teacher feedback on {c.latestFeedback.title}:</strong> {c.latestFeedback.feedback}</Alert>}
                  <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
                    <Button size="small" component={Link} to="/parent/children" variant="outlined">Progress</Button>
                    <Button size="small" component={Link} to="/parent/task-planner" variant="contained">Plan tasks</Button>
                  </Box>
                </AppCard>
              ))}
            </AppGrid>
            <AppCard title="Recent updates">
              {recent.length === 0 ? <AppEmptyState title="No updates yet" /> : recent.map((r) => <Box key={r._id} sx={{ py: 0.8, borderBottom: 1, borderColor: 'divider' }}><Typography sx={{ fontWeight: 600 }}>{r.title}</Typography><Typography variant="body2" color="text.secondary">{r.body}</Typography><Typography variant="caption" color="text.secondary">{fmtDateTime(r.createdAt)}</Typography></Box>)}
            </AppCard>
          </Box>
        )}
      </AsyncView>
    </>
  );
}
