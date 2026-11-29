import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Checkbox, Chip, Collapse, FormControl, IconButton, InputLabel, MenuItem, Select, Tab, Tabs, Typography } from '@mui/material';
import { ChevronDown, ChevronUp, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { PriorityChip, StatusChip } from '../../components/common/Chips';
import { PageHeader } from '../../components/common/PageHeader';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppDialog } from '../../components/ui/AppDialog';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppTextField } from '../../components/ui/AppTextField';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { studentApi } from '../../services/endpoints';
import type { TaskView, Todo } from '../../types';
import { fmtDate, toInputDate, toInputDateTime, toIso } from '../../utils/format';

function AssignedTasks() {
  const state = useFetch<{ tasks: TaskView[] }>(studentApi.tasks);
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [sort, setSort] = useState('due');
  const [open, setOpen] = useState<string | null>(null);
  const [finishing, setFinishing] = useState<TaskView | null>(null);
  const [text, setText] = useState('');
  const [mins, setMins] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const act = async (fn: () => Promise<unknown>) => {
    setErr('');
    try { await fn(); state.reload(); } catch (e) { setErr(errorMessage(e)); }
  };

  const complete = async () => {
    if (!finishing) return;
    setBusy(true);
    try {
      await studentApi.completeTask(finishing.id, { submissionText: text || undefined, actualMinutes: mins ? Number(mins) : undefined });
      setFinishing(null); setText(''); setMins(''); state.reload();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <AsyncView state={state}>
      {({ tasks }) => {
        const list = tasks
          .filter((t) => (status === 'all' ? true : status === 'overdue' ? t.overdue : t.status === status))
          .filter((t) => priority === 'all' || t.priority === priority)
          .sort((a, b) => (sort === 'due' ? +new Date(a.dueDate) - +new Date(b.dueDate) : +new Date(b.dueDate) - +new Date(a.dueDate)));
        return (
          <Box sx={{ display: 'grid', gap: 2 }}>
            {err && <Alert severity="error" onClose={() => setErr('')}>{err}</Alert>}
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <FormControl size="small" sx={{ minWidth: 140 }}><InputLabel>Status</InputLabel>
                <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <MenuItem value="all">All</MenuItem><MenuItem value="assigned">To do</MenuItem><MenuItem value="in_progress">In progress</MenuItem><MenuItem value="completed">Completed</MenuItem><MenuItem value="reviewed">Reviewed</MenuItem><MenuItem value="overdue">Overdue</MenuItem>
                </Select></FormControl>
              <FormControl size="small" sx={{ minWidth: 140 }}><InputLabel>Priority</InputLabel>
                <Select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <MenuItem value="all">All</MenuItem><MenuItem value="high">High</MenuItem><MenuItem value="medium">Medium</MenuItem><MenuItem value="low">Low</MenuItem>
                </Select></FormControl>
              <FormControl size="small" sx={{ minWidth: 160 }}><InputLabel>Sort</InputLabel>
                <Select label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <MenuItem value="due">Soonest deadline</MenuItem><MenuItem value="late">Latest deadline</MenuItem>
                </Select></FormControl>
            </Box>
            {list.length === 0 && <AppCard><AppEmptyState title="No tasks here" text={tasks.length ? 'Try changing the filters.' : 'Your teachers have not assigned anything yet.'} /></AppCard>}
            {list.map((t) => {
              const done = ['completed', 'reviewed'].includes(t.status);
              return (
                <AppCard key={t.id} pad={2}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography sx={{ fontWeight: 700 }}>{t.title}</Typography>
                      <Typography variant="body2" color="text.secondary">{t.subject} · due {fmtDate(t.dueDate)} · about {t.expectedMinutes} min{t.actualMinutes ? ` · took ${t.actualMinutes} min` : ''}</Typography>
                      <Box sx={{ display: 'flex', gap: 0.8, mt: 1, flexWrap: 'wrap' }}><StatusChip status={t.status} overdue={t.overdue} /><PriorityChip priority={t.priority} />{t.requiresSubmission && <Chip size="small" variant="outlined" label="Submission needed" />}</Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      {t.status === 'assigned' && <Button size="small" variant="outlined" startIcon={<Play size={14} />} onClick={() => act(() => studentApi.startTask(t.id))}>Start</Button>}
                      {!done && <Button size="small" variant="contained" onClick={() => setFinishing(t)}>Mark done</Button>}
                      <IconButton aria-label={open === t.id ? 'Hide details' : 'Show details'} onClick={() => setOpen(open === t.id ? null : t.id)}>{open === t.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</IconButton>
                    </Box>
                  </Box>
                  <Collapse in={open === t.id} unmountOnExit>
                    <Box sx={{ mt: 1.5, display: 'grid', gap: 1.5 }}>
                      <Box><Typography variant="overline" color="text.secondary">Instructions</Typography><Typography sx={{ whiteSpace: 'pre-wrap' }}>{t.instructions || 'No extra instructions.'}</Typography></Box>
                      {t.feedback && <Alert severity="success" sx={{ borderRadius: 3 }}><strong>Teacher feedback:</strong> {t.feedback}</Alert>}
                      {t.batches?.map((b) => (
                        <Box key={b._id} sx={{ p: 1.5, borderRadius: 3, bgcolor: 'action.hover' }}>
                          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>{b.title || 'Steps from your family'}</Typography>
                          {b.items.map((it, idx) => (
                            <Box key={idx} sx={{ display: 'flex', alignItems: 'center' }}>
                              <Checkbox checked={it.done} onChange={() => act(() => studentApi.toggleItem(b._id, idx))} inputProps={{ 'aria-label': it.title }} />
                              <Box><Typography sx={{ textDecoration: it.done ? 'line-through' : 'none' }}>{it.title}</Typography>{it.expectedMinutes ? <Typography variant="caption" color="text.secondary">about {it.expectedMinutes} min</Typography> : null}</Box>
                            </Box>
                          ))}
                        </Box>
                      ))}
                    </Box>
                  </Collapse>
                </AppCard>
              );
            })}
            <AppDialog open={!!finishing} title={`Finish: ${finishing?.title ?? ''}`} onClose={() => setFinishing(null)}
              actions={<><Button onClick={() => setFinishing(null)}>Cancel</Button><AppButton loading={busy} onClick={complete}>Mark completed</AppButton></>}>
              <Box sx={{ display: 'grid', gap: 2 }}>
                <AppTextField label={finishing?.requiresSubmission ? 'Your work (required)' : 'Notes or your work (optional)'} multiline minRows={4} value={text} onChange={(e) => setText(e.target.value)} />
                <AppTextField label="Minutes you spent (optional)" type="number" value={mins} onChange={(e) => setMins(e.target.value)} inputProps={{ min: 0 }} />
              </Box>
            </AppDialog>
          </Box>
        );
      }}
    </AsyncView>
  );
}

const todoSchema = yup.object({
  title: yup.string().trim().required('Give your task a title').max(120),
  notes: yup.string().max(1000).default(''),
  priority: yup.string().oneOf(['low', 'medium', 'high']).required(),
  category: yup.string().trim().max(40).default('General'),
  startAt: yup.string().default(''),
  expectedAt: yup.string().default(''),
  dueDate: yup.string().default(''),
  actualMinutes: yup.string().default(''),
});
type TodoForm = yup.InferType<typeof todoSchema>;

function PersonalTasks() {
  const state = useFetch<{ todos: Todo[] }>(studentApi.todos);
  const [editing, setEditing] = useState<Todo | 'new' | null>(null);
  const [filter, setFilter] = useState('open');
  const [sort, setSort] = useState('created');
  const [err, setErr] = useState('');
  const form = useForm<TodoForm>({ resolver: yupResolver(todoSchema) });

  const openForm = (t: Todo | 'new') => {
    setEditing(t);
    const e = t === 'new' ? null : t;
    form.reset({ title: e?.title ?? '', notes: e?.notes ?? '', priority: e?.priority ?? 'medium', category: e?.category ?? 'General', startAt: toInputDateTime(e?.startAt), expectedAt: toInputDateTime(e?.expectedAt), dueDate: toInputDate(e?.dueDate), actualMinutes: e?.actualMinutes ? String(e.actualMinutes) : '' });
  };

  const save = form.handleSubmit(async (v) => {
    const body = { title: v.title, notes: v.notes, priority: v.priority, category: v.category || 'General', startAt: toIso(v.startAt ?? ''), expectedAt: toIso(v.expectedAt ?? ''), dueDate: v.dueDate ? new Date(v.dueDate).toISOString() : null, actualMinutes: v.actualMinutes ? Number(v.actualMinutes) : null };
    try {
      if (editing === 'new') await studentApi.addTodo(body); else if (editing) await studentApi.updateTodo(editing._id, body);
      setEditing(null); state.reload();
    } catch (e) { setErr(errorMessage(e)); }
  });

  const toggle = async (t: Todo) => { try { await studentApi.updateTodo(t._id, { status: t.status === 'done' ? 'open' : 'done' }); state.reload(); } catch (e) { setErr(errorMessage(e)); } };
  const remove = async (t: Todo) => { try { await studentApi.deleteTodo(t._id); state.reload(); } catch (e) { setErr(errorMessage(e)); } };

  const rows = useMemo(() => {
    const all = state.data?.todos ?? [];
    return all
      .filter((t) => filter === 'all' || t.status === filter)
      .sort((a, b) => (sort === 'deadline' ? +new Date(a.dueDate ?? '2999-01-01') - +new Date(b.dueDate ?? '2999-01-01') : +new Date(b.createdAt) - +new Date(a.createdAt)));
  }, [state.data, filter, sort]);

  return (
    <AsyncView state={state}>
      {() => (
        <Box sx={{ display: 'grid', gap: 2 }}>
          {err && <Alert severity="error" onClose={() => setErr('')}>{err}</Alert>}
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => openForm('new')}>New task</Button>
            <FormControl size="small" sx={{ minWidth: 130 }}><InputLabel>Show</InputLabel><Select label="Show" value={filter} onChange={(e) => setFilter(e.target.value)}><MenuItem value="open">Open</MenuItem><MenuItem value="done">Done</MenuItem><MenuItem value="all">All</MenuItem></Select></FormControl>
            <FormControl size="small" sx={{ minWidth: 150 }}><InputLabel>Sort</InputLabel><Select label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><MenuItem value="created">Newest first</MenuItem><MenuItem value="deadline">By deadline</MenuItem></Select></FormControl>
          </Box>
          {rows.length === 0 && <AppCard><AppEmptyState title="No personal tasks" text="Add your own goals, reading or chores. They stay separate from teacher assignments." /></AppCard>}
          {rows.map((t) => (
            <AppCard key={t._id} pad={1.5}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Checkbox checked={t.status === 'done'} onChange={() => toggle(t)} inputProps={{ 'aria-label': `Mark ${t.title} ${t.status === 'done' ? 'open' : 'done'}` }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700, textDecoration: t.status === 'done' ? 'line-through' : 'none' }}>{t.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{t.category}{t.dueDate ? ` · due ${fmtDate(t.dueDate)}` : ''}{t.actualMinutes ? ` · took ${t.actualMinutes} min` : ''}</Typography>
                  {t.notes && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>{t.notes}</Typography>}
                </Box>
                <PriorityChip priority={t.priority} />
                <IconButton aria-label="Edit task" onClick={() => openForm(t)}><Pencil size={16} /></IconButton>
                <IconButton aria-label="Delete task" onClick={() => remove(t)}><Trash2 size={16} /></IconButton>
              </Box>
            </AppCard>
          ))}
          <AppDialog open={!!editing} title={editing === 'new' ? 'New personal task' : 'Edit task'} onClose={() => setEditing(null)}
            actions={<><Button onClick={() => setEditing(null)}>Cancel</Button><AppButton loading={form.formState.isSubmitting} onClick={save}>Save</AppButton></>}>
            <Box sx={{ display: 'grid', gap: 2 }}>
              <AppTextField label="Title" {...form.register('title')} error={!!form.formState.errors.title} helperText={form.formState.errors.title?.message} />
              <AppTextField label="Notes" multiline minRows={2} {...form.register('notes')} />
              <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                <AppTextField select label="Priority" defaultValue={form.getValues('priority')} {...form.register('priority')} SelectProps={{ native: true }}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></AppTextField>
                <AppTextField label="Category" {...form.register('category')} />
                <AppTextField label="Start time" type="datetime-local" {...form.register('startAt')} />
                <AppTextField label="Expected finish" type="datetime-local" {...form.register('expectedAt')} />
                <AppTextField label="Deadline" type="date" {...form.register('dueDate')} />
                <AppTextField label="Actual minutes" type="number" {...form.register('actualMinutes')} />
              </Box>
            </Box>
          </AppDialog>
        </Box>
      )}
    </AsyncView>
  );
}

export default function StudentTasks() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <PageHeader title="My Tasks" subtitle="Teacher assignments and your own personal to-dos, kept separate." />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2.5 }}>
        <Tab label="From my teachers" /><Tab label="My own tasks" />
      </Tabs>
      {tab === 0 ? <AssignedTasks /> : <PersonalTasks />}
    </>
  );
}
