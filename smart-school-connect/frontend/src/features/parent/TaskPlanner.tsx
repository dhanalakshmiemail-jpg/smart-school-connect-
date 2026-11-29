import { Alert, Box, Button, Chip, IconButton, MenuItem, Step, StepLabel, Stepper, TextField, Typography } from '@mui/material';
import { Plus, Send, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PriorityChip } from '../../components/common/Chips';
import { PageHeader } from '../../components/common/PageHeader';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppDialog } from '../../components/ui/AppDialog';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppTextField } from '../../components/ui/AppTextField';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { parentApi } from '../../services/endpoints';
import type { TaskView } from '../../types';
import { fmtDate, fmtDateTime, toIso } from '../../utils/format';

const STAGES = ['Teacher created', 'Parent organised', 'Student received', 'Completed'];
const stageIndex: Record<string, number> = { teacher_created: 0, parent_organized: 1, student_received: 2, completed: 3 };
interface Item { title: string; notes: string; expectedMinutes: string; scheduledFor: string }
const blank = (): Item => ({ title: '', notes: '', expectedMinutes: '', scheduledFor: '' });

export default function TaskPlanner() {
  const kids = useFetch<{ children: { id: string; name: string }[] }>(parentApi.children);
  const [childId, setChildId] = useState('');
  useEffect(() => { if (!childId && kids.data?.children[0]) setChildId(kids.data.children[0].id); }, [kids.data, childId]);
  const state = useFetch<{ tasks: TaskView[] } | null>(() => (childId ? parentApi.planner(childId) : Promise.resolve(null)), [childId]);
  const [target, setTarget] = useState<TaskView | null>(null);
  const [title, setTitle] = useState('');
  const [items, setItems] = useState<Item[]>([blank()]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const act = async (fn: () => Promise<unknown>) => { setErr(''); try { await fn(); state.reload(); } catch (e) { setErr(errorMessage(e)); } };
  const setItem = (i: number, patch: Partial<Item>) => setItems((list) => list.map((x, n) => (n === i ? { ...x, ...patch } : x)));
  const open = (t: TaskView) => { setTarget(t); setTitle(`Plan for ${t.title}`); setItems([blank()]); setErr(''); };
  const valid = items.some((i) => i.title.trim());

  const save = async () => {
    if (!target) return;
    setBusy(true); setErr('');
    try {
      await parentApi.createBatch({
        assignmentId: target.assignmentId, studentId: childId, title,
        items: items.filter((i) => i.title.trim()).map((i) => ({ title: i.title.trim(), notes: i.notes, expectedMinutes: i.expectedMinutes ? Number(i.expectedMinutes) : null, scheduledFor: toIso(i.scheduledFor) })),
      });
      setTarget(null); state.reload();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Task Planner" subtitle="Turn a teacher's assignment into small, scheduled steps. Your child sees them only after you release them." />
      {kids.data && kids.data.children.length > 1 && (
        <TextField select size="small" label="Child" value={childId} onChange={(e) => setChildId(e.target.value)} sx={{ mb: 2, minWidth: 220 }}>{kids.data.children.map((k) => <MenuItem key={k.id} value={k.id}>{k.name}</MenuItem>)}</TextField>
      )}
      {err && !target && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr('')}>{err}</Alert>}
      {!childId && !kids.loading && <AppCard><AppEmptyState title="No children linked" /></AppCard>}
      {childId && (
        <AsyncView state={state}>
          {(d) => !d || d.tasks.length === 0 ? <AppCard><AppEmptyState title="No assignments to plan" text="When teachers assign work, it will appear here." /></AppCard> : (
            <Box sx={{ display: 'grid', gap: 2 }}>
              {d.tasks.map((t) => (
                <AppCard key={t.id}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
                    <Box><Typography sx={{ fontWeight: 700 }}>{t.title}</Typography><Typography variant="body2" color="text.secondary">{t.subject} · due {fmtDate(t.dueDate)} · ~{t.expectedMinutes} min</Typography></Box>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}><PriorityChip priority={t.priority} />{t.stage !== 'completed' && <Button size="small" variant="contained" startIcon={<Plus size={14} />} onClick={() => open(t)}>Plan steps</Button>}</Box>
                  </Box>
                  <Stepper activeStep={stageIndex[t.stage ?? 'teacher_created']} alternativeLabel sx={{ mb: 1 }}>{STAGES.map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}</Stepper>
                  {t.batches?.map((b) => (
                    <Box key={b._id} sx={{ mt: 1.5, p: 1.5, borderRadius: 3, bgcolor: 'action.hover' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="subtitle2">{b.title || 'Plan'} <Chip size="small" sx={{ ml: 0.5 }} color={b.released ? 'success' : 'default'} label={b.released ? 'Released' : 'Draft'} /></Typography>
                        <Box>
                          {!b.released && <Button size="small" startIcon={<Send size={14} />} onClick={() => act(() => parentApi.releaseBatch(b._id))}>Release to child</Button>}
                          <IconButton size="small" aria-label="Delete plan" onClick={() => act(() => parentApi.deleteBatch(b._id))}><Trash2 size={15} /></IconButton>
                        </Box>
                      </Box>
                      {b.items.map((it, i) => <Typography key={i} variant="body2" sx={{ textDecoration: it.done ? 'line-through' : 'none' }}>• {it.title}{it.expectedMinutes ? ` (${it.expectedMinutes} min)` : ''}{it.scheduledFor ? ` · ${fmtDateTime(it.scheduledFor)}` : ''}</Typography>)}
                    </Box>
                  ))}
                </AppCard>
              ))}
            </Box>
          )}
        </AsyncView>
      )}
      <AppDialog open={!!target} title={`Plan steps: ${target?.title ?? ''}`} onClose={() => setTarget(null)} maxWidth="md"
        actions={<><Button onClick={() => setTarget(null)}>Cancel</Button><AppButton loading={busy} disabled={!valid} onClick={save}>Save as draft</AppButton></>}>
        <Box sx={{ display: 'grid', gap: 2 }}>
          {err && <Alert severity="error">{err}</Alert>}
          <AppTextField label="Plan name" value={title} onChange={(e) => setTitle(e.target.value)} />
          {items.map((it, i) => (
            <Box key={i} sx={{ display: 'grid', gap: 1.2, p: 1.5, borderRadius: 3, border: 1, borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', gap: 1 }}><AppTextField label={`Step ${i + 1}`} value={it.title} onChange={(e) => setItem(i, { title: e.target.value })} />{items.length > 1 && <IconButton aria-label="Remove step" onClick={() => setItems((l) => l.filter((_, n) => n !== i))}><Trash2 size={16} /></IconButton>}</Box>
              <Box sx={{ display: 'grid', gap: 1.2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                <AppTextField label="Minutes" type="number" value={it.expectedMinutes} onChange={(e) => setItem(i, { expectedMinutes: e.target.value })} />
                <AppTextField label="When" type="datetime-local" value={it.scheduledFor} onChange={(e) => setItem(i, { scheduledFor: e.target.value })} />
              </Box>
              <AppTextField label="Notes (optional)" value={it.notes} onChange={(e) => setItem(i, { notes: e.target.value })} />
            </Box>
          ))}
          <Button startIcon={<Plus size={16} />} onClick={() => setItems((l) => [...l, blank()])} sx={{ justifySelf: 'start' }}>Add another step</Button>
        </Box>
      </AppDialog>
    </>
  );
}
