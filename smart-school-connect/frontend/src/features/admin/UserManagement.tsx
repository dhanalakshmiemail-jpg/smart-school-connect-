import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Button, Chip, InputAdornment, MenuItem, Switch, TextField, Typography } from '@mui/material';
import { KeyRound, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { PageHeader } from '../../components/common/PageHeader';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppDialog } from '../../components/ui/AppDialog';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppPasswordField } from '../../components/ui/AppPasswordField';
import { AppTextField } from '../../components/ui/AppTextField';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { adminApi } from '../../services/endpoints';
import type { User } from '../../types';

const schema = yup.object({
  name: yup.string().trim().min(2, 'Enter a name').required('Enter a name'),
  role: yup.string().oneOf(['student', 'teacher', 'parent', 'admin']).required(),
  email: yup.string().trim().email('Enter a valid email').default(''),
  password: yup.string().default('').test('len', 'At least 8 characters', (v) => !v || v.length >= 8),
  pin: yup.string().default('').test('pin', '4 to 6 digits', (v) => !v || /^\d{4,6}$/.test(v)),
  classId: yup.string().default(''),
});
type Form = yup.InferType<typeof schema>;

export default function UserManagement() {
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const users = useFetch<{ users: User[] }>(() => adminApi.users({ q: q || undefined, role: role || undefined }), [q, role]);
  const classes = useFetch<{ classes: { id: string; name: string }[] }>(adminApi.classes);
  const students = useFetch<{ users: User[] }>(() => adminApi.users({ role: 'student' }));
  const [open, setOpen] = useState(false);
  const [links, setLinks] = useState<string[]>([]);
  const [secret, setSecret] = useState('');
  const [err, setErr] = useState('');
  const [resetFor, setResetFor] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const form = useForm<Form>({ resolver: yupResolver(schema), defaultValues: { role: 'student' } as Form });
  const watchRole = form.watch('role');

  const create = form.handleSubmit(async (v) => {
    setErr('');
    if (v.role !== 'student' && (!v.email || !v.password)) { setErr('Email and password are required for this role.'); return; }
    try {
      const r = await adminApi.createUser({ name: v.name, role: v.role, email: v.email || '', password: v.password || '', pin: v.pin || '', classId: v.classId || '', childIds: v.role === 'parent' ? links : [] });
      setOpen(false); form.reset({ role: 'student' } as Form); setLinks([]);
      if (r.pin) setSecret(`Student PIN for ${r.user.name} (${r.user.userId}): ${r.pin}. Share it privately. It will not be shown again.`);
      users.reload();
    } catch (e) { setErr(errorMessage(e)); }
  });

  const toggle = async (u: User) => { try { await adminApi.updateUser(u.id, { active: !u.active }); users.reload(); } catch (e) { setErr(errorMessage(e)); } };
  const resetPin = async (u: User) => { try { const r = await adminApi.resetPin(u.id); setSecret(`New PIN for ${u.name} (${u.userId}): ${r.pin}. Share it privately. It will not be shown again.`); } catch (e) { setErr(errorMessage(e)); } };
  const resetPw = async () => { if (!resetFor) return; try { await adminApi.resetPassword(resetFor.id, newPassword); setSecret(`Password updated for ${resetFor.name}.`); setResetFor(null); setNewPassword(''); } catch (e) { setErr(errorMessage(e)); } };

  return (
    <>
      <PageHeader title="User Management" subtitle="Create accounts, link families, reset credentials and deactivate access." action={<Button variant="contained" startIcon={<Plus size={16} />} onClick={() => { setOpen(true); setErr(''); }}>New user</Button>} />
      {secret && <Alert severity="success" sx={{ mb: 2, borderRadius: 3 }} onClose={() => setSecret('')}>{secret}</Alert>}
      {err && !open && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr('')}>{err}</Alert>}
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap' }}>
        <TextField size="small" placeholder="Search name, email or ID" value={q} onChange={(e) => setQ(e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment> }} sx={{ width: { xs: '100%', sm: 300 } }} inputProps={{ 'aria-label': 'Search users' }} />
        <TextField select size="small" label="Role" value={role} onChange={(e) => setRole(e.target.value)} sx={{ minWidth: 150 }}><MenuItem value="">All roles</MenuItem><MenuItem value="student">Students</MenuItem><MenuItem value="teacher">Teachers</MenuItem><MenuItem value="parent">Parents</MenuItem><MenuItem value="admin">Admins</MenuItem></TextField>
      </Box>
      <AsyncView state={users}>
        {({ users: list }) => list.length === 0 ? <AppCard><AppEmptyState title="No users found" /></AppCard> : (
          <AppCard pad={1}>
            {list.map((u) => (
              <Box key={u.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.2, borderBottom: 1, borderColor: 'divider', flexWrap: 'wrap', opacity: u.active ? 1 : 0.6 }}>
                <AppAvatar name={u.name} size={38} />
                <Box sx={{ flex: 1, minWidth: 160 }}><Typography sx={{ fontWeight: 600 }}>{u.name}</Typography><Typography variant="caption" color="text.secondary">{u.userId}{u.email ? ` · ${u.email}` : ''}</Typography></Box>
                <Chip size="small" label={u.role} sx={{ textTransform: 'capitalize' }} />
                {u.role === 'student' ? <Button size="small" startIcon={<KeyRound size={14} />} onClick={() => resetPin(u)}>Reset PIN</Button> : <Button size="small" startIcon={<KeyRound size={14} />} onClick={() => setResetFor(u)}>Reset password</Button>}
                <Switch checked={!!u.active} onChange={() => toggle(u)} inputProps={{ 'aria-label': `${u.active ? 'Deactivate' : 'Activate'} ${u.name}` }} />
              </Box>
            ))}
          </AppCard>
        )}
      </AsyncView>

      <AppDialog open={open} title="Create user" onClose={() => setOpen(false)} actions={<><Button onClick={() => setOpen(false)}>Cancel</Button><AppButton loading={form.formState.isSubmitting} onClick={create}>Create</AppButton></>}>
        <Box sx={{ display: 'grid', gap: 2 }}>
          {err && <Alert severity="error">{err}</Alert>}
          <AppTextField label="Full name" {...form.register('name')} error={!!form.formState.errors.name} helperText={form.formState.errors.name?.message} />
          <AppTextField select label="Role" {...form.register('role')} SelectProps={{ native: true }}><option value="student">Student</option><option value="teacher">Teacher</option><option value="parent">Parent</option><option value="admin">Administrator</option></AppTextField>
          {watchRole === 'student' ? (
            <>
              <AppTextField select label="Class" {...form.register('classId')} SelectProps={{ native: true }}><option value="">No class yet</option>{classes.data?.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</AppTextField>
              <AppTextField label="PIN (leave empty to generate)" inputProps={{ inputMode: 'numeric', maxLength: 6 }} {...form.register('pin')} error={!!form.formState.errors.pin} helperText={form.formState.errors.pin?.message} />
            </>
          ) : (
            <>
              <AppTextField label="Email" type="email" {...form.register('email')} error={!!form.formState.errors.email} helperText={form.formState.errors.email?.message} />
              <AppPasswordField label="Temporary password" {...form.register('password')} error={!!form.formState.errors.password} helperText={form.formState.errors.password?.message ?? 'At least 8 characters'} />
            </>
          )}
          {watchRole === 'parent' && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Linked children</Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{students.data?.users.map((s) => <Chip key={s.id} label={s.name} clickable color={links.includes(s.id) ? 'primary' : 'default'} onClick={() => setLinks((l) => (l.includes(s.id) ? l.filter((x) => x !== s.id) : [...l, s.id]))} />)}</Box>
            </Box>
          )}
        </Box>
      </AppDialog>
      <AppDialog open={!!resetFor} title={`Reset password: ${resetFor?.name ?? ''}`} onClose={() => setResetFor(null)} actions={<><Button onClick={() => setResetFor(null)}>Cancel</Button><AppButton disabled={newPassword.length < 8} onClick={resetPw}>Update password</AppButton></>}>
        <AppPasswordField label="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} helperText="At least 8 characters" />
      </AppDialog>
    </>
  );
}
