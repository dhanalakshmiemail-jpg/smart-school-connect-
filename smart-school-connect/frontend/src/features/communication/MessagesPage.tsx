import { Alert, Badge, Box, Button, List, ListItemButton, ListItemText, MenuItem, TextField, Typography } from '@mui/material';
import { ArrowLeft, Send, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppSelector } from '../../app/hooks';
import { PageHeader } from '../../components/common/PageHeader';
import { AppAvatar } from '../../components/ui/AppAvatar';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppLoading } from '../../components/ui/AppLoading';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { commonApi } from '../../services/endpoints';
import type { Contact } from '../../types';
import { fmtDateTime } from '../../utils/format';

interface Conv { userId: string; name: string; role: string; unread: number; last: { body: string; at: string } }
interface Msg { id: string; mine: boolean; body: string; at: string; read: boolean }

export default function MessagesPage() {
  const role = useAppSelector((s) => s.auth.user!.role);
  const convs = useFetch<{ conversations: Conv[] }>(commonApi.conversations);
  const contacts = useFetch<{ contacts: Contact[] }>(commonApi.contacts);
  const [active, setActive] = useState<{ id: string; name: string } | null>(null);
  const [thread, setThread] = useState<Msg[] | null>(null);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const load = async (id: string) => {
    try { setThread((await commonApi.thread(id)).messages); } catch (e) { setErr(errorMessage(e)); }
  };
  useEffect(() => {
    if (!active) return;
    setThread(null);
    load(active.id);
    const t = setInterval(() => load(active.id), 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [thread?.length]);

  const send = async () => {
    if (!active || !text.trim()) return;
    setBusy(true); setErr('');
    try { await commonApi.send(active.id, text.trim()); setText(''); await load(active.id); convs.reload(); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };
  const improve = async () => {
    setAiBusy(true); setErr('');
    try { const r = await commonApi.ai(text, 'improve_message'); setText(r.text); } catch (e) { setErr(errorMessage(e)); } finally { setAiBusy(false); }
  };

  const list = convs.data?.conversations ?? [];
  const others = (contacts.data?.contacts ?? []).filter((c) => !list.some((l) => l.userId === c.id));

  return (
    <>
      <PageHeader title="Messages" subtitle="Private conversations with the people you are allowed to contact." />
      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr('')}>{err}</Alert>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '320px 1fr' } }}>
        <AppCard pad={1} sx={{ display: { xs: active ? 'none' : 'block', md: 'block' }, maxHeight: 560, overflowY: 'auto' }}>
          {convs.loading && !convs.data ? <AppLoading /> : (
            <List dense>
              {list.map((c) => (
                <ListItemButton key={c.userId} selected={active?.id === c.userId} onClick={() => setActive({ id: c.userId, name: c.name })} sx={{ borderRadius: 3 }}>
                  <Badge color="error" badgeContent={c.unread} sx={{ mr: 2 }}><AppAvatar name={c.name} size={36} /></Badge>
                  <ListItemText primary={c.name} secondary={c.last.body} primaryTypographyProps={{ fontWeight: c.unread ? 700 : 500 }} secondaryTypographyProps={{ noWrap: true }} />
                </ListItemButton>
              ))}
              {others.length > 0 && <Typography variant="overline" color="text.secondary" sx={{ px: 2, display: 'block', mt: 1 }}>Start a conversation</Typography>}
              {others.map((c) => (
                <ListItemButton key={c.id} onClick={() => setActive({ id: c.id, name: c.name })} sx={{ borderRadius: 3 }}>
                  <Box sx={{ mr: 2 }}><AppAvatar name={c.name} size={36} /></Box>
                  <ListItemText primary={c.name} secondary={c.role} secondaryTypographyProps={{ sx: { textTransform: 'capitalize' } }} />
                </ListItemButton>
              ))}
              {!list.length && !others.length && <AppEmptyState title="No contacts yet" text="You will see teachers, students or parents here once classes and families are linked." />}
            </List>
          )}
        </AppCard>

        <AppCard pad={0} sx={{ display: { xs: active ? 'flex' : 'none', md: 'flex' }, flexDirection: 'column', minHeight: 420, maxHeight: 560 }}>
          {!active ? <AppEmptyState title="Select a conversation" text="Choose someone on the left to read or send messages." /> : (
            <>
              <Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1 }}>
                <Button sx={{ display: { md: 'none' }, minWidth: 0 }} aria-label="Back to conversations" onClick={() => setActive(null)}><ArrowLeft size={18} /></Button>
                <AppAvatar name={active.name} size={32} /><Typography sx={{ fontWeight: 700 }}>{active.name}</Typography>
              </Box>
              <Box sx={{ flex: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                {!thread ? <AppLoading /> : thread.length === 0 ? <AppEmptyState title="No messages yet" text="Say hello to start the conversation." /> : thread.map((m) => (
                  <Box key={m.id} sx={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
                    <Box sx={{ px: 1.6, py: 1, borderRadius: 4, bgcolor: m.mine ? 'primary.main' : 'action.hover', color: m.mine ? 'primary.contrastText' : 'text.primary', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.body}</Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: m.mine ? 'right' : 'left' }}>{fmtDateTime(m.at)}{m.mine ? (m.read ? ' · Read' : ' · Sent') : ''}</Typography>
                  </Box>
                ))}
                <div ref={bottom} />
              </Box>
              <Box sx={{ p: 1.5, borderTop: 1, borderColor: 'divider', display: 'flex', gap: 1, alignItems: 'flex-end' }}>
                <TextField fullWidth multiline maxRows={4} size="small" placeholder="Write a message" value={text} onChange={(e) => setText(e.target.value)} inputProps={{ 'aria-label': 'Message' }} />
                {role === 'teacher' && <AppButton variant="outlined" loading={aiBusy} disabled={!text.trim()} onClick={improve} aria-label="Improve with AI, you review before sending"><Sparkles size={16} /></AppButton>}
                <AppButton loading={busy} disabled={!text.trim()} onClick={send} aria-label="Send message"><Send size={16} /></AppButton>
              </Box>
            </>
          )}
        </AppCard>
      </Box>
    </>
  );
}
