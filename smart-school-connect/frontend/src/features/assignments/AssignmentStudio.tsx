import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Checkbox, FormControlLabel, IconButton, LinearProgress, MenuItem, Typography } from '@mui/material';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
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
import { teacherApi } from '../../services/endpoints';
import { fmtDate, toInputDate } from '../../utils/format';

interface Asg { id: string; title: string; instructions: string; subject: string; classId: string; className: string; dueDate: string; priority: 'low' | 'medium' | 'high'; expectedMinutes: number; requiresSubmission: boolean; total: number; completed: number; overdue: number; studentIds: string[] }
interface Cls { id: string; name: string; students: { id: string; name: string }[] }

const schema = yup.object({
  title: yup.string().trim().required('Add a title').max(120),
  subject: yup.string().trim().required('Add a subject').max(60),
  classId: yup.string().required('Choose a class'),
  instructions: yup.string().max(4000).default(''),
  dueDate: yup.string().required('Choose a due date'),
  priority: yup.string().oneOf(['low', 'medium', 'high']).required(),
  expectedMinutes: yup.number().typeError('Enter minutes').integer().min(5, 'At least 5').max(600, 'At most 600').required(),
  requiresSubmission: yup.boolean().default(false),
});
type Form = yup.InferType<typeof schema>;

export default function AssignmentStudio() {
  const list = useFetch<{ assignments: Asg[] }>(teacherApi.assignments);
  const classes = useFetch<{ classes: Cls[] }>(teacherApi.classes);
  const [editing, setEditing] = useState<Asg | 'new' | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const form = useForm<Form>({ resolver: yupResolver(schema) });
  const classId = form.watch('classId');
  const students = classes.data?.classes.find((c) => c.id === classId)?.students ?? [];

  const open = (a: Asg | 'new') => {
    setEditing(a); setPicked([]); setErr('');
    const e = a === 'new' ? null : a;
    form.reset({ title: e?.title ?? '', subject: e?.subject ?? '', classId: e?.classId ?? classes.data?.classes[0]?.id ?? '', instructions: e?.instructions ?? '', dueDate: toInputDate(e?.dueDate) || '', priority: e?.priority ?? 'medium', expectedMinutes: e?.expectedMinutes ?? 30, requiresSubmission: e?.requiresSubmission ?? false });
  };

  const save = form.handleSubmit(async (v) => {
    setErr('');
    try {
      const due = new Date(`${v.dueDate}T17:00:00`).toISOString();
      if (editing === 'new') await teacherApi.createAssignment({ ...v, dueDate: due, studentIds: picked });
      else if (editing) await teacherApi.updateAssignment(editing.id, { title: v.title, subject: v.subject, instructions: v.instructions, dueDate: due, priority: v.priority, expectedMinutes: v.expectedMinutes, requiresSubmission: v.requiresSubmission });
      setEditing(null); list.reload();
    } catch (e) { setErr(errorMessage(e)); }
  });
  const remove = async (a: Asg) => {
    if (!window.confirm(`Delete "${a.title}"? Student progress on it will be removed.`)) return;
    try { await teacherApi.deleteAssignment(a.id); list.reload(); } catch (e) { setErr(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="Assignment Studio" subtitle="Create work for a whole class or chosen students and track completion." action={<Button variant="contained" startIcon={<Plus size={16} />} onClick={() => open('new')} disabled={!classes.data?.classes.length}>New assignment</Button>} />
      {err && !editing && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr('')}>{err}</Alert>}
      <AsyncView state={list}>
        {({ assignments }) => assignments.length === 0 ? <AppCard><AppEmptyState title="No assignments yet" text={classes.data?.classes.length ? 'Create your first assignment to see progress here.' : 'You need an assigned class before you can create work.'} /></AppCard> : (
          <Box sx={{ display: 'grid', gap: 2 }}>
            {assignments.map((a) => (
              <AppCard key={a.id} pad={2}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                  <Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 700 }}>{a.title}</Typography><Typography variant="body2" color="text.secondary">{a.subject} · {a.className} · due {fmtDate(a.dueDate)} · ~{a.expectedMinutes} min</Typography></Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><PriorityChip priority={a.priority} /><IconButton aria-label="Edit assignment" onClick={() => open(a)}><Pencil size={16} /></IconButton><IconButton aria-label="Delete assignment" onClick={() => remove(a)}><Trash2 size={16} /></IconButton></Box>
                </Box>
                <LinearProgress variant="determinate" value={a.total ? (a.completed / a.total) * 100 : 0} sx={{ height: 8, borderRadius: 4, my: 1.2 }} aria-label="Completion" />
                <Typography variant="caption" color="text.secondary">{a.completed} of {a.total} completed{a.overdue ? ` · ${a.overdue} overdue` : ''}</Typography>
              </AppCard>
            ))}
          </Box>
        )}
      </AsyncView>
      <AppDialog open={!!editing} title={editing === 'new' ? 'New assignment' : 'Edit assignment'} onClose={() => setEditing(null)} maxWidth="md"
        actions={<><Button onClick={() => setEditing(null)}>Cancel</Button><AppButton loading={form.formState.isSubmitting} onClick={save}>Save</AppButton></>}>
        <Box sx={{ display: 'grid', gap: 2 }}>
          {err && <Alert severity="error">{err}</Alert>}
          <AppTextField label="Title" {...form.register('title')} error={!!form.formState.errors.title} helperText={form.formState.errors.title?.message} />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <AppTextField label="Subject" {...form.register('subject')} error={!!form.formState.errors.subject} helperText={form.formState.errors.subject?.message} />
            <AppTextField select label="Class" disabled={editing !== 'new'} value={classId ?? ''} {...form.register('classId')} SelectProps={{ native: true }}>{classes.data?.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</AppTextField>
            <AppTextField label="Due date" type="date" {...form.register('dueDate')} error={!!form.formState.errors.dueDate} helperText={form.formState.errors.dueDate?.message} />
            <AppTextField select label="Priority" {...form.register('priority')} SelectProps={{ native: true }}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></AppTextField>
            <AppTextField label="Expected minutes" type="number" {...form.register('expectedMinutes')} error={!!form.formState.errors.expectedMinutes} helperText={form.formState.errors.expectedMinutes?.message} />
            <FormControlLabel control={<Checkbox {...form.register('requiresSubmission')} />} label="Students must submit work" />
          </Box>
          <AppTextField label="Instructions" multiline minRows={4} {...form.register('instructions')} />
          {editing === 'new' && students.length > 0 && (
            <Box>
              <Typography variant="subtitle2">Assign to</Typography>
              <Typography variant="caption" color="text.secondary">Leave everyone unticked to assign to the whole class.</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2 }}>
                {students.map((s) => <FormControlLabel key={s.id} control={<Checkbox checked={picked.includes(s.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id)))} />} label={s.name} />)}
              </Box>
            </Box>
          )}
        </Box>
      </AppDialog>
    </>
  );
}
