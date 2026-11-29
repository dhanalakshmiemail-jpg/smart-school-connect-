import { Alert, Box, Button, Chip, IconButton, TextField, Typography } from '@mui/material';
import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { AppButton } from '../../components/ui/AppButton';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { calmTips, dailyPick, quotes } from '../../config/content';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { studentApi } from '../../services/endpoints';
import { fmtDateTime } from '../../utils/format';

const glass = { bgcolor: 'var(--calm-card)', border: 1, borderColor: 'divider', borderRadius: 5, p: 3, backdropFilter: 'blur(6px)' } as const;
const CYCLE = [{ name: 'Breathe in', secs: 4, scale: 1 }, { name: 'Hold', secs: 4, scale: 1 }, { name: 'Breathe out', secs: 6, scale: 0.7 }];
const TOTAL = CYCLE.reduce((n, p) => n + p.secs, 0);
const MOODS = [{ id: 'happy', e: '😊' }, { id: 'excited', e: '🤩' }, { id: 'calm', e: '😌' }, { id: 'tired', e: '😴' }, { id: 'stressed', e: '😣' }, { id: 'unmotivated', e: '😶' }];

function Breathing() {
  const [length, setLength] = useState(60);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => { if (elapsed >= length) setRunning(false); }, [elapsed, length]);
  const finished = elapsed >= length;
  const pos = elapsed % TOTAL;
  let acc = 0;
  const phase = CYCLE.find((p) => { acc += p.secs; return pos < acc; }) ?? CYCLE[0];
  const active = running && !finished;
  return (
    <Box sx={{ ...glass, textAlign: 'center' }}>
      <Typography variant="h6" sx={{ mb: 1 }}>Guided breathing</Typography>
      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mb: 2 }}>
        {[60, 180].map((s) => <Chip key={s} label={`${s / 60} minute${s > 60 ? 's' : ''}`} clickable color={length === s ? 'primary' : 'default'} onClick={() => { if (!running) { setLength(s); setElapsed(0); } }} />)}
      </Box>
      <Box sx={{ height: 230, display: 'grid', placeItems: 'center' }}>
        <Box aria-hidden sx={{ width: 190, height: 190, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #cfc7ff, #9fe3c8 70%, #9dd4f5)', opacity: 0.95, transform: `scale(${active ? phase.scale : 0.7})`, transition: `transform ${active ? phase.secs : 0.5}s ease-in-out`, boxShadow: '0 0 60px rgba(150,140,255,0.45)' }} />
      </Box>
      <Typography variant="h5" aria-live="polite" sx={{ minHeight: 36 }}>{finished ? 'Well done. Notice how you feel.' : active ? phase.name : 'Ready when you are'}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{Math.max(0, length - elapsed)}s left</Typography>
      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
        <Button variant="contained" onClick={() => { if (finished) setElapsed(0); setRunning((r) => !r); }}>{running ? 'Pause' : finished ? 'Again' : elapsed ? 'Resume' : 'Begin'}</Button>
        <Button onClick={() => { setRunning(false); setElapsed(0); }}>Reset</Button>
      </Box>
    </Box>
  );
}

function MoodJournal() {
  const state = useFetch<{ entries: { _id: string; mood: string; note: string; createdAt: string }[] }>(studentApi.mood);
  const [mood, setMood] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const save = async () => { setBusy(true); setErr(''); try { await studentApi.addMood(mood, note); setMood(''); setNote(''); state.reload(); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); } };
  const del = async (id: string) => { try { await studentApi.deleteMood(id); state.reload(); } catch (e) { setErr(errorMessage(e)); } };
  return (
    <Box sx={glass}>
      <Typography variant="h6">My private mood journal</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Only you can see this. Teachers and parents cannot.</Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
        {MOODS.map((m) => <Chip key={m.id} label={`${m.e} ${m.id}`} clickable color={mood === m.id ? 'primary' : 'default'} onClick={() => setMood(m.id)} />)}
      </Box>
      <TextField fullWidth multiline minRows={2} label="Anything you want to write down? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      {err && <Alert severity="error" sx={{ mt: 1 }}>{err}</Alert>}
      <AppButton sx={{ mt: 1.5 }} disabled={!mood} loading={busy} onClick={save}>Save entry</AppButton>
      <AsyncView state={state}>
        {({ entries }) => (
          <Box sx={{ mt: 2 }}>
            {entries.slice(0, 8).map((e) => (
              <Box key={e._id} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', py: 0.8, borderTop: 1, borderColor: 'divider' }}>
                <Typography sx={{ fontSize: '1.4rem' }}>{MOODS.find((m) => m.id === e.mood)?.e}</Typography>
                <Box sx={{ flex: 1 }}><Typography variant="body2" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>{e.mood} <Typography component="span" variant="caption" color="text.secondary">· {fmtDateTime(e.createdAt)}</Typography></Typography>{e.note && <Typography variant="body2" color="text.secondary">{e.note}</Typography>}</Box>
                <IconButton aria-label="Delete entry" size="small" onClick={() => del(e._id)}><Trash2 size={14} /></IconButton>
              </Box>
            ))}
          </Box>
        )}
      </AsyncView>
    </Box>
  );
}

export default function CalmCorner() {
  return (
    <Box sx={{ background: 'var(--calm-bg)', borderRadius: 6, p: { xs: 2, md: 4 }, mx: { xs: -1, md: 0 } }}>
      <PageHeader title="Calm Corner" subtitle="A quiet place to pause, breathe and check in with yourself." />
      <Box sx={{ display: 'grid', gap: 3 }}>
        <Breathing />
        <AppGrid min={240}>
          <Box sx={glass}><Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Eye break</Typography><Typography color="text.secondary">Every 20 minutes, look at something far away for 20 seconds.</Typography></Box>
          <Box sx={glass}><Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Stretch break</Typography><Typography color="text.secondary">{dailyPick(calmTips)}</Typography></Box>
          <Box sx={glass}><Typography variant="subtitle1" sx={{ fontWeight: 700 }}>A kind thought</Typography><Typography color="text.secondary">"{dailyPick(quotes, 5)}"</Typography></Box>
        </AppGrid>
        <MoodJournal />
        <Typography variant="caption" color="text.secondary">This is a general wellbeing space, not medical advice or treatment. If you feel very unhappy or unsafe, please talk to a trusted adult.</Typography>
      </Box>
    </Box>
  );
}
