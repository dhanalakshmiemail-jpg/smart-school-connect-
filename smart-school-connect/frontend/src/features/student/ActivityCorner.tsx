import { Alert, Box, Button, Chip, TextField, Typography } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppGrid } from '../../components/ui/AppGrid';
import { dailyPick, quizBanks, Question, shuffle, words, writingPrompts } from '../../config/content';
import { useFetch } from '../../hooks/useFetch';
import { studentApi } from '../../services/endpoints';

type Record_ = (activity: string, score: number, max: number) => Promise<void>;

function Result({ score, max, onAgain, onBack }: { score: number; max: number; onAgain: () => void; onBack: () => void }) {
  return (
    <Box sx={{ textAlign: 'center', py: 3 }}>
      <Typography variant="h4">{score} / {max}</Typography>
      <Typography color="text.secondary" sx={{ my: 1 }}>{score === max ? 'Perfect score! Your garden just grew.' : 'Nice effort. Every round makes you sharper.'}</Typography>
      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}><Button variant="contained" onClick={onAgain}>Play again</Button><Button onClick={onBack}>All activities</Button></Box>
    </Box>
  );
}

function Quiz({ id, title, items, record, onBack }: { id: string; title: string; items: Question[]; record: Record_; onBack: () => void }) {
  const [round, setRound] = useState(0);
  const qs = useMemo(() => items, [items, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= qs.length;
  useEffect(() => { if (done) record(id, score, qs.length); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (n: number) => { if (picked !== null) return; setPicked(n); if (n === qs[i].answer) setScore((s) => s + 1); };
  const next = () => { setPicked(null); setI((x) => x + 1); };
  const again = () => { setRound((r) => r + 1); setI(0); setScore(0); setPicked(null); };
  if (done) return <Result score={score} max={qs.length} onAgain={again} onBack={onBack} />;
  const q = qs[i];
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="overline" color="text.secondary">{title} · question {i + 1} of {qs.length}</Typography>
      <Typography variant="h6">{q.q}</Typography>
      <Box sx={{ display: 'grid', gap: 1 }}>
        {q.options.map((o, n) => (
          <Button key={o} variant="outlined" onClick={() => pick(n)} color={picked === null ? 'primary' : n === q.answer ? 'success' : n === picked ? 'error' : 'inherit'} sx={{ justifyContent: 'flex-start', py: 1.2 }}>{o}</Button>
        ))}
      </Box>
      {picked !== null && <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}><Typography color={picked === q.answer ? 'success.main' : 'error.main'} sx={{ fontWeight: 700 }}>{picked === q.answer ? 'Correct!' : `Not quite. The answer is ${q.options[q.answer]}.`}</Typography><Button variant="contained" onClick={next}>{i + 1 === qs.length ? 'Finish' : 'Next'}</Button></Box>}
    </Box>
  );
}

const EMOJI = ['🍎', '🚀', '🐢', '🎈', '🌙', '🧩', '🎨', '🔭'];
function Memory({ record, onBack }: { record: Record_; onBack: () => void }) {
  const [cards, setCards] = useState(() => shuffle([...EMOJI, ...EMOJI]));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const done = matched.length === cards.length;
  const score = Math.max(0, Math.min(16, 24 - moves));
  useEffect(() => { if (done) record('memory', score, 16); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || matched.includes(i)) return;
    const o = [...open, i];
    setOpen(o);
    if (o.length === 2) {
      setMoves((m) => m + 1);
      if (cards[o[0]] === cards[o[1]]) { setMatched((m) => [...m, ...o]); setOpen([]); } else setTimeout(() => setOpen([]), 800);
    }
  };
  const again = () => { setCards(shuffle([...EMOJI, ...EMOJI])); setOpen([]); setMatched([]); setMoves(0); };
  if (done) return <Result score={score} max={16} onAgain={again} onBack={onBack} />;
  return (
    <Box>
      <Typography color="text.secondary" sx={{ mb: 1.5 }}>Find all the pairs. Moves: {moves}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1.2, maxWidth: 420 }}>
        {cards.map((c, i) => {
          const shown = open.includes(i) || matched.includes(i);
          return <Button key={i} variant={shown ? 'contained' : 'outlined'} onClick={() => flip(i)} aria-label={shown ? c : 'Hidden card'} sx={{ aspectRatio: '1', fontSize: '1.8rem', p: 0, minWidth: 0 }}>{shown ? c : '?'}</Button>;
        })}
      </Box>
    </Box>
  );
}

const scramble = (w: string) => { let s = w; while (s === w) s = shuffle(w.split('')).join(''); return s; };
function WordScramble({ record, onBack }: { record: Record_; onBack: () => void }) {
  const [set, setSet] = useState(() => shuffle(words).slice(0, 5).map((w) => ({ ...w, scr: scramble(w.word) })));
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState('');
  const [score, setScore] = useState(0);
  const [fb, setFb] = useState('');
  const done = i >= set.length;
  useEffect(() => { if (done) record('words', score, set.length); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = () => {
    const ok = guess.trim().toUpperCase() === set[i].word;
    if (ok) setScore((s) => s + 1);
    setFb(ok ? 'Correct!' : `It was ${set[i].word}.`);
    setTimeout(() => { setFb(''); setGuess(''); setI((x) => x + 1); }, 900);
  };
  const again = () => { setSet(shuffle(words).slice(0, 5).map((w) => ({ ...w, scr: scramble(w.word) }))); setI(0); setScore(0); setGuess(''); };
  if (done) return <Result score={score} max={set.length} onAgain={again} onBack={onBack} />;
  return (
    <Box sx={{ display: 'grid', gap: 2, maxWidth: 420 }}>
      <Typography variant="overline" color="text.secondary">Word {i + 1} of {set.length}</Typography>
      <Typography variant="h4" sx={{ letterSpacing: '0.3em' }}>{set[i].scr}</Typography>
      <Typography color="text.secondary">Hint: {set[i].hint}</Typography>
      <TextField label="Unscramble the word" value={guess} onChange={(e) => setGuess(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && guess && !fb && submit()} autoComplete="off" />
      <Button variant="contained" disabled={!guess || !!fb} onClick={submit}>Check</Button>
      {fb && <Alert severity={fb === 'Correct!' ? 'success' : 'info'}>{fb}</Alert>}
    </Box>
  );
}

function Writing({ record, onBack }: { record: Record_; onBack: () => void }) {
  const [prompt, setPrompt] = useState(() => dailyPick(writingPrompts));
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  const count = text.trim() ? text.trim().split(/\s+/).length : 0;
  const finish = async () => { await record('writing', 1, 1); setSaved(true); };
  if (saved) return <Result score={1} max={1} onAgain={() => { setSaved(false); setText(''); setPrompt(shuffle(writingPrompts)[0]); }} onBack={onBack} />;
  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h6">{prompt}</Typography>
      <TextField multiline minRows={6} label="Your story" value={text} onChange={(e) => setText(e.target.value)} helperText={`${count} words. Write at least 30 to finish.`} />
      <Box><AppButton disabled={count < 30} onClick={finish}>Finish writing</AppButton></Box>
    </Box>
  );
}

export default function ActivityCorner() {
  const results = useFetch<{ best: Record<string, { score: number; max: number; plays: number }> }>(studentApi.activityResults);
  const [active, setActive] = useState<string | null>(null);
  const record: Record_ = async (a, s, m) => { try { await studentApi.addActivityResult(a, s, m); results.reload(); } catch { /* the result is a bonus; do not interrupt play */ } };
  const daily = useMemo(() => [dailyPick(quizBanks.science.items), dailyPick(quizBanks.general.items, 1), dailyPick(quizBanks.patterns.items, 2)], []);

  const catalog: { id: string; title: string; text: string; node: () => JSX.Element }[] = [
    { id: 'daily', title: 'Daily Challenge', text: 'Three fresh questions, new every day.', node: () => <Quiz id="daily" title="Daily Challenge" items={daily} record={record} onBack={() => setActive(null)} /> },
    { id: 'memory', title: 'Memory Matching', text: 'Flip cards and find the pairs.', node: () => <Memory record={record} onBack={() => setActive(null)} /> },
    { id: 'words', title: 'Word Puzzle', text: 'Unscramble the letters.', node: () => <WordScramble record={record} onBack={() => setActive(null)} /> },
    ...Object.entries(quizBanks).map(([k, b]) => ({ id: k, title: b.title, text: `${b.items.length} questions`, node: () => <Quiz id={k} title={b.title} items={b.items} record={record} onBack={() => setActive(null)} /> })),
    { id: 'writing', title: 'Creative Writing', text: 'A story prompt to spark your imagination.', node: () => <Writing record={record} onBack={() => setActive(null)} /> },
  ];
  const current = catalog.find((c) => c.id === active);

  return (
    <>
      <PageHeader title="Activity Corner" subtitle="Play to learn. Finished rounds grow your garden." />
      {current ? (
        <AppCard title={current.title} action={<Button onClick={() => setActive(null)}>Back</Button>}>{current.node()}</AppCard>
      ) : (
        <AppGrid min={240}>
          {catalog.map((c) => {
            const b = results.data?.best[c.id];
            return (
              <AppCard key={c.id} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Typography variant="h6">{c.title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{c.text}</Typography>
                {b && <Chip size="small" color="success" variant="outlined" label={`Best ${b.score}/${b.max} · played ${b.plays}x`} sx={{ alignSelf: 'flex-start' }} />}
                <Button variant="contained" onClick={() => setActive(c.id)}>Play</Button>
              </AppCard>
            );
          })}
        </AppGrid>
      )}
    </>
  );
}
