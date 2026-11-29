import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, IconButton, Typography } from '@mui/material';
import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppDialog } from '../../components/ui/AppDialog';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AppTextField } from '../../components/ui/AppTextField';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { adminApi } from '../../services/endpoints';

interface Cls { id: string; name: string; grade: string; subjects: string[]; teacherIds: string[]; teacherNames: string[]; studentCount: number }
interface Draft { id?: string; name: string; grade: string; subjects: string; teacherIds: string[] }

export default function ClassManagement() {
  const state = useFetch<{ classes: Cls[]; teachers: { id: string; name: string }[] }>(adminApi.classes);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!draft) return;
    setBusy(true); setErr('');
    const body = { name: draft.name.trim(), grade: draft.grade.trim(), subjects: draft.subjects.split(',').map((s) => s.trim()).filter(Boolean), teacherIds: draft.teacherIds };
    try { if (draft.id) await adminApi.updateClass(draft.id, body); else await adminApi.createClass(body); setDraft(null); state.reload(); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Class Management" subtitle="Create classes and assign teachers. Students are placed in classes from User Management." action={<Button variant="contained" startIcon={<Plus size={16} />} onClick={() => { setErr(''); setDraft({ name: '', grade: '', subjects: '', teacherIds: [] }); }}>New class</Button>} />
      <AsyncView state={state}>
        {({ classes, teachers }) => (
          <>
            {classes.length === 0 ? <AppCard><AppEmptyState title="No classes yet" text="Create a class, then assign a teacher and add students." /></AppCard> : (
              <AppGrid min={300}>
                {classes.map((c) => (
                  <AppCard key={c.id} title={c.name} action={<IconButton aria-label={`Edit ${c.name}`} onClick={() => { setErr(''); setDraft({ id: c.id, name: c.name, grade: c.grade, subjects: c.subjects.join(', '), teacherIds: c.teacherIds }); }}><Pencil size={16} /></IconButton>}>
                    <Typography color="text.secondary">Grade {c.grade || 'n/a'} · {c.studentCount} students</Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>Teachers: {c.teacherNames.filter(Boolean).join(', ') || 'none assigned'}</Typography>
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 1 }}>{c.subjects.map((s) => <Chip key={s} size="small" variant="outlined" label={s} />)}</Box>
                  </AppCard>
                ))}
              </AppGrid>
            )}
            <AppDialog open={!!draft} title={draft?.id ? 'Edit class' : 'New class'} onClose={() => setDraft(null)} actions={<><Button onClick={() => setDraft(null)}>Cancel</Button><AppButton loading={busy} disabled={!draft?.name.trim()} onClick={save}>Save</AppButton></>}>
              {draft && (
                <Box sx={{ display: 'grid', gap: 2 }}>
                  {err && <Alert severity="error">{err}</Alert>}
                  <AppTextField label="Class name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
                  <AppTextField label="Grade" value={draft.grade} onChange={(e) => setDraft({ ...draft, grade: e.target.value })} />
                  <AppTextField label="Subjects (comma separated)" value={draft.subjects} onChange={(e) => setDraft({ ...draft, subjects: e.target.value })} />
                  <Box><Typography variant="subtitle2">Teachers</Typography>
                    {teachers.length === 0 ? <Typography variant="body2" color="text.secondary">Create teacher accounts first.</Typography> : teachers.map((t) => (
                      <FormControlLabel key={t.id} sx={{ display: 'flex' }} label={t.name} control={<Checkbox checked={draft.teacherIds.includes(t.id)} onChange={(e) => setDraft({ ...draft, teacherIds: e.target.checked ? [...draft.teacherIds, t.id] : draft.teacherIds.filter((x) => x !== t.id) })} />} />
                    ))}
                  </Box>
                </Box>
              )}
            </AppDialog>
          </>
        )}
      </AsyncView>
    </>
  );
}
