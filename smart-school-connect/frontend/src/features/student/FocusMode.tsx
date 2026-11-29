import { Alert, Autocomplete, Box, Button, Chip, TextField, Typography } from '@mui/material';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { AppBarChart, ProgressRing } from '../../components/ui/AppChart';
import { AppCard } from '../../components/ui/AppCard';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { studentApi } from '../../services/endpoints';
import type { DayPoint, TaskView, Todo } from '../../types';
import { fmtDateTime } from '../../utils/format';

interface FocusData { sessions: { _id: string; minutes: number; label: string; createdAt: string }[]; totalMinutes: number; totalSessions: number; minutesByDay: DayPoint[] }
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function FocusMode() {
  const history = useFetch<FocusData>(studentApi.focus);
  const options = useFetch<string[]>(async () => {
    const [t, d] = await Promise.all([studentApi.tasks(), studentApi.todos()]);
    return [...(t.tasks as TaskView[]).filter((x) => !['completed', 'reviewed'].includes(x.status)).map((x) => x.title), ...(d.todos as Todo[]).filter((x) => x.status === 'open').map((x) => x.title)];
  });
  const [minutes, setMinutes] = useState(25);
  const [custom, setCustom] = useState('');
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState('');
  const [msg, setMsg] = useState('');
  const endRef = useRef(0);
  const minutesRef = useRef(minutes);
  const labelRef = useRef(label);
  minutesRef.current = minutes;
  labelRef.current = label;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(async () => {
      const rem = Math.round((endRef.current - Date.now()) / 1000);
      if (rem > 0) return setLeft(rem);
      setLeft(0);
      setRunning(false);
      try {
        await studentApi.addFocus(minutesRef.current, labelRef.current);
        setMsg(`Great job! ${minutesRef.current} focused minutes saved.`);
        history.reload();
      } catch (e) { setMsg(errorMessage(e)); }
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const choose = (m: number) => { if (running) return; setMinutes(m); setLeft(m * 60); setMsg(''); };
  const start = () => { if (left <= 0) setLeft(minutes * 60); endRef.current = Date.now() + (left <= 0 ? minutes * 60 : left) * 1000; setMsg(''); setRunning(true); };
  const pause = () => { setRunning(false); };
  const reset = () => { setRunning(false); setLeft(minutes * 60); };
  const pct = Math.round(((minutes * 60 - left) / (minutes * 60)) * 100);

  return (
    <>
      <PageHeader title="Focus Mode" subtitle="Pick a length, choose what you are working on, and give it your full attention." />
      <Box sx={{ display: 'grid', gap: 3 }}>
        <AppCard>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
              {[15, 25, 45].map((m) => <Chip key={m} label={`${m} min`} clickable color={minutes === m ? 'primary' : 'default'} onClick={() => choose(m)} disabled={running} />)}
              <TextField size="small" type="number" label="Custom (min)" value={custom} disabled={running} sx={{ width: 140 }} inputProps={{ min: 1, max: 180 }}
                onChange={(e) => { setCustom(e.target.value); const n = Math.min(180, Math.max(1, Math.round(Number(e.target.value)))); if (n) choose(n); }} />
            </Box>
            <Autocomplete freeSolo fullWidth sx={{ maxWidth: 420 }} options={options.data ?? []} inputValue={label} onInputChange={(_, v) => setLabel(v)} disabled={running}
              renderInput={(p) => <TextField {...p} label="What are you working on?" />} />
            <Box sx={{ position: 'relative' }}>
              <ProgressRing value={pct} size={220} label="Session progress" />
              <Typography sx={{ position: 'absolute', left: 0, right: 0, bottom: 52, textAlign: 'center', fontSize: '2rem', fontWeight: 800 }} aria-live="off">{mmss(left)}</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              {!running ? <Button variant="contained" size="large" startIcon={<Play size={18} />} onClick={start}>{left < minutes * 60 && left > 0 ? 'Resume' : 'Start'}</Button> : <Button variant="contained" size="large" startIcon={<Pause size={18} />} onClick={pause}>Pause</Button>}
              <Button variant="outlined" size="large" startIcon={<RotateCcw size={18} />} onClick={reset}>Reset</Button>
            </Box>
            {msg && <Alert severity="success" sx={{ borderRadius: 3 }}>{msg}</Alert>}
          </Box>
        </AppCard>
        <AsyncView state={history}>
          {(h) => (
            <>
              <AppGrid min={200}>
                <StatCard label="Total focus time" value={`${h.totalMinutes} min`} />
                <StatCard label="Sessions completed" value={h.totalSessions} tone="success" />
              </AppGrid>
              <AppGrid min={320}>
                <AppCard title="Last 7 days (minutes)"><AppBarChart data={h.minutesByDay} unit=" min" /></AppCard>
                <AppCard title="Session history">
                  {h.sessions.length === 0 ? <Typography color="text.secondary">Finish a session and it will be saved here.</Typography> : h.sessions.map((s) => (
                    <Box key={s._id} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.7, gap: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{s.label || 'Focus session'}</Typography>
                      <Typography variant="body2" color="text.secondary">{s.minutes} min · {fmtDateTime(s.createdAt)}</Typography>
                    </Box>
                  ))}
                </AppCard>
              </AppGrid>
            </>
          )}
        </AsyncView>
      </Box>
    </>
  );
}
