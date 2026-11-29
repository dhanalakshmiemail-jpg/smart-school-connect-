import { Alert, Box, Button, Chip, MenuItem, TextField, Typography } from '@mui/material';
import { Send, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useAppSelector } from '../../app/hooks';
import { PageHeader } from '../../components/common/PageHeader';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppDialog } from '../../components/ui/AppDialog';
import { AppTextField } from '../../components/ui/AppTextField';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { commonApi, parentApi, teacherApi } from '../../services/endpoints';

interface Turn { from: 'me' | 'ai'; text: string; source?: 'ai' | 'fallback'; task?: string }

const copy = {
  student: { title: 'AI Study Companion', sub: 'Ask for help understanding ideas, breaking work into steps, or planning revision. I give hints, not just answers.', ideas: ['Break my next task into small steps', 'Make me a revision plan for this week', 'Explain fractions in a simple way', 'Give me a hint, not the answer'] },
  teacher: { title: 'AI Teaching Assistant', sub: 'Summarise progress, polish parent messages and draft announcements. Nothing is sent without your approval.', ideas: ['Summarise my classes\' progress', 'Which students may need attention?', 'Suggest a short revision activity'] },
  parent: { title: 'AI Parent Companion', sub: 'Ask about your child\'s tasks and progress. Answers use only your linked children\'s school records.', ideas: ['What tasks are pending today?', 'Which assignment is due next?', 'Summarise this week\'s progress', 'Suggest a manageable schedule for pending tasks'] },
  admin: { title: '', sub: '', ideas: [] as string[] },
} as const;

export default function AiChatPage() {
  const role = useAppSelector((s) => s.auth.user!.role);
  const c = copy[role];
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [task, setTask] = useState('chat');
  const [childId, setChildId] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const kids = useFetch<{ children: { id: string; name: string }[] }>(() => (role === 'parent' ? parentApi.children() : Promise.resolve({ children: [] })));
  const [draft, setDraft] = useState<{ title: string; body: string } | null>(null);
  const classes = useFetch<{ classes: { id: string; name: string }[] }>(() => (role === 'teacher' ? teacherApi.classes() : Promise.resolve({ classes: [] })));
  const [classId, setClassId] = useState('');
  const [sent, setSent] = useState('');

  const ask = async (message: string) => {
    if (!message.trim()) return;
    setBusy(true); setErr(''); setTurns((t) => [...t, { from: 'me', text: message }]); setText('');
    try {
      const r = await commonApi.ai(message, task, childId || undefined);
      setTurns((t) => [...t, { from: 'ai', text: r.text, source: r.source, task }]);
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };

  const openDraft = (body: string) => {
    const [first, ...rest] = body.split('\n').filter((l) => l.trim());
    setDraft({ title: first.replace(/^#+\s*|\*+/g, '').slice(0, 120), body: rest.join('\n') || first });
    setClassId(classes.data?.classes[0]?.id ?? '');
  };
  const sendDraft = async () => {
    if (!draft) return;
    try { const r = await teacherApi.announce({ title: draft.title, body: draft.body, classId }); setSent(`Announcement sent to ${r.recipients} people.`); setDraft(null); } catch (e) { setErr(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title={c.title} subtitle={c.sub} />
      <Alert severity="info" icon={<Sparkles size={18} />} sx={{ mb: 2, borderRadius: 3 }}>AI answers are suggestions, shown separately from your real school records. Always double check important details.</Alert>
      {sent && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSent('')}>{sent}</Alert>}
      <AppCard>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 2 }}>
          {role === 'parent' && kids.data && kids.data.children.length > 1 && (
            <TextField select size="small" label="About which child?" value={childId} onChange={(e) => setChildId(e.target.value)} sx={{ minWidth: 200 }}>
              <MenuItem value="">All my children</MenuItem>{kids.data.children.map((k) => <MenuItem key={k.id} value={k.id}>{k.name}</MenuItem>)}
            </TextField>
          )}
          {role === 'teacher' && (
            <TextField select size="small" label="What do you need?" value={task} onChange={(e) => setTask(e.target.value)} sx={{ minWidth: 220 }}>
              <MenuItem value="chat">Ask about my classes</MenuItem><MenuItem value="improve_message">Improve a parent message</MenuItem><MenuItem value="draft_announcement">Draft an announcement</MenuItem>
            </TextField>
          )}
        </Box>
        <Box sx={{ minHeight: 220, maxHeight: 460, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2 }} aria-live="polite">
          {turns.length === 0 && (
            <Box>
              <Typography color="text.secondary" sx={{ mb: 1 }}>Try one of these:</Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{c.ideas.map((i) => <Chip key={i} label={i} clickable variant="outlined" color="primary" onClick={() => { setTask('chat'); ask(i); }} />)}</Box>
            </Box>
          )}
          {turns.map((t, i) => (
            <Box key={i} sx={{ alignSelf: t.from === 'me' ? 'flex-end' : 'flex-start', maxWidth: '88%' }}>
              {t.from === 'ai' && <Chip size="small" sx={{ mb: 0.5 }} color={t.source === 'ai' ? 'primary' : 'default'} label={t.source === 'ai' ? 'AI-generated suggestion' : 'Basic summary from your records (AI unavailable)'} />}
              <Box sx={{ px: 1.8, py: 1.2, borderRadius: 4, bgcolor: t.from === 'me' ? 'primary.main' : 'action.hover', color: t.from === 'me' ? 'primary.contrastText' : 'text.primary', whiteSpace: 'pre-wrap' }}>{t.text}</Box>
              {t.from === 'ai' && t.task === 'draft_announcement' && role === 'teacher' && <Button size="small" sx={{ mt: 0.5 }} onClick={() => openDraft(t.text)}>Review and send to a class</Button>}
              {t.from === 'ai' && t.task === 'improve_message' && <Button size="small" sx={{ mt: 0.5 }} onClick={() => navigator.clipboard?.writeText(t.text)}>Copy text</Button>}
            </Box>
          ))}
          {busy && <Typography color="text.secondary">Thinking…</Typography>}
        </Box>
        {err && <Alert severity="error" sx={{ mb: 1.5 }} onClose={() => setErr('')}>{err}</Alert>}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField fullWidth multiline maxRows={4} placeholder={task === 'improve_message' ? 'Paste your message here' : task === 'draft_announcement' ? 'What is the announcement about?' : 'Type your question'} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(text); } }} inputProps={{ 'aria-label': 'Your message' }} />
          <AppButton loading={busy} disabled={!text.trim()} onClick={() => ask(text)} aria-label="Send"><Send size={18} /></AppButton>
        </Box>
      </AppCard>
      <AppDialog open={!!draft} title="Review before sending" onClose={() => setDraft(null)} actions={<><Button onClick={() => setDraft(null)}>Cancel</Button><AppButton disabled={!draft?.title || !draft?.body || !classId} onClick={sendDraft}>Send announcement</AppButton></>}>
        {draft && (
          <Box sx={{ display: 'grid', gap: 2 }}>
            <TextField select label="Class" value={classId} onChange={(e) => setClassId(e.target.value)}>{classes.data?.classes.map((k) => <MenuItem key={k.id} value={k.id}>{k.name}</MenuItem>)}</TextField>
            <AppTextField label="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <AppTextField label="Message" multiline minRows={5} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
            <Typography variant="caption" color="text.secondary">This goes to students and parents in the class. Edit it until you are happy.</Typography>
          </Box>
        )}
      </AppDialog>
    </>
  );
}
