import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Box, Typography } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { PageHeader } from '../../components/common/PageHeader';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AppTextField } from '../../components/ui/AppTextField';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { adminApi } from '../../services/endpoints';
import { fmtDateTime } from '../../utils/format';

const schema = yup.object({ title: yup.string().trim().required('Add a title').max(120), body: yup.string().trim().required('Write a message').max(2000), audience: yup.string().oneOf(['all', 'student', 'teacher', 'parent']).required() });
type Form = yup.InferType<typeof schema>;

export default function Announcements() {
  const state = useFetch<{ announcements: { id: string; title: string; by: string; at: string; audience: string; count: number; body: string }[] }>(adminApi.announcements);
  const form = useForm<Form>({ resolver: yupResolver(schema), defaultValues: { audience: 'all' } as Form });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const send = form.handleSubmit(async (v) => {
    setErr(''); setMsg('');
    try { const r = await adminApi.announce(v); setMsg(`Sent to ${r.recipients} people.`); form.reset({ audience: v.audience, title: '', body: '' }); state.reload(); } catch (e) { setErr(errorMessage(e)); }
  });
  return (
    <>
      <PageHeader title="Announcements" subtitle="Broadcast an important notice to everyone or one group." />
      <AppGrid min={340} sx={{ alignItems: 'start' }}>
        <AppCard title="New announcement">
          <Box component="form" noValidate onSubmit={send} sx={{ display: 'grid', gap: 2 }}>
            {msg && <Alert severity="success">{msg}</Alert>}{err && <Alert severity="error">{err}</Alert>}
            <AppTextField select label="Audience" {...form.register('audience')} SelectProps={{ native: true }}><option value="all">Everyone</option><option value="student">Students</option><option value="teacher">Teachers</option><option value="parent">Parents</option></AppTextField>
            <AppTextField label="Title" {...form.register('title')} error={!!form.formState.errors.title} helperText={form.formState.errors.title?.message} />
            <AppTextField label="Message" multiline minRows={4} {...form.register('body')} error={!!form.formState.errors.body} helperText={form.formState.errors.body?.message} />
            <AppButton type="submit" loading={form.formState.isSubmitting}>Send announcement</AppButton>
          </Box>
        </AppCard>
        <AppCard title="Sent announcements">
          <AsyncView state={state}>
            {({ announcements }) => announcements.length === 0 ? <AppEmptyState title="Nothing sent yet" /> : announcements.map((a) => (
              <Box key={a.id} sx={{ py: 1, borderBottom: 1, borderColor: 'divider' }}>
                <Typography sx={{ fontWeight: 700 }}>{a.title}</Typography>
                <Typography variant="body2" color="text.secondary">{a.body}</Typography>
                <Typography variant="caption" color="text.secondary">To {a.audience} ({a.count}) · {fmtDateTime(a.at)}</Typography>
              </Box>
            ))}
          </AsyncView>
        </AppCard>
      </AppGrid>
    </>
  );
}
