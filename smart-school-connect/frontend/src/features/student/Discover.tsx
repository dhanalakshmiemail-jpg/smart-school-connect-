import { Alert, Box, Button, Chip, IconButton, Tab, Tabs, Typography } from '@mui/material';
import { Heart, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { dailyPick, facts, quotes, trendCategories, trends } from '../../config/content';
import { useFetch } from '../../hooks/useFetch';
import { errorMessage } from '../../services/api';
import { studentApi } from '../../services/endpoints';

interface Fav { _id: string; kind: 'fact' | 'quote' | 'trend'; text: string; source: string }

export default function Discover() {
  const favs = useFetch<{ favourites: Fav[] }>(studentApi.favourites);
  const [tab, setTab] = useState(0);
  const [factIdx, setFactIdx] = useState(() => facts.indexOf(dailyPick(facts)));
  const [quoteIdx, setQuoteIdx] = useState(() => quotes.indexOf(dailyPick(quotes, 2)));
  const [cat, setCat] = useState('All');
  const [err, setErr] = useState('');
  const saved = (kind: string, text: string) => favs.data?.favourites.find((f) => f.kind === kind && f.text === text);

  const toggle = async (kind: Fav['kind'], text: string, source = '') => {
    try {
      const f = saved(kind, text);
      if (f) await studentApi.deleteFavourite(f._id); else await studentApi.addFavourite(kind, text, source);
      favs.reload();
    } catch (e) { setErr(errorMessage(e)); }
  };
  const HeartBtn = ({ kind, text, source }: { kind: Fav['kind']; text: string; source?: string }) => (
    <IconButton aria-label={saved(kind, text) ? 'Remove from collection' : 'Save to collection'} color={saved(kind, text) ? 'error' : 'default'} onClick={() => toggle(kind, text, source)}><Heart size={20} fill={saved(kind, text) ? 'currentColor' : 'none'} /></IconButton>
  );
  const fact = facts[factIdx % facts.length];
  const quote = quotes[quoteIdx % quotes.length];

  return (
    <>
      <PageHeader title="Discover" subtitle="Facts, motivation and ideas worth knowing. Save your favourites." />
      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr('')}>{err}</Alert>}
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 2.5 }}>
        <Tab label="Today's Discovery" /><Tab label="Motivation Station" /><Tab label="Campus Trends" /><Tab label="My Collection" />
      </Tabs>

      {tab === 0 && (
        <AppCard>
          <Chip size="small" label={fact.category} color="primary" sx={{ mb: 1.5 }} />
          <Typography variant="h5" sx={{ mb: 2 }}>{fact.text}</Typography>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button variant="contained" startIcon={<RefreshCw size={16} />} onClick={() => setFactIdx((i) => (i + 1) % facts.length)}>Another fact</Button>
            <HeartBtn kind="fact" text={fact.text} source={fact.category} />
          </Box>
        </AppCard>
      )}

      {tab === 1 && (
        <AppCard>
          <Typography variant="h5" sx={{ mb: 2 }}>"{quote}"</Typography>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button variant="contained" startIcon={<RefreshCw size={16} />} onClick={() => setQuoteIdx((i) => (i + 1) % quotes.length)}>Another quote</Button>
            <HeartBtn kind="quote" text={quote} />
          </Box>
        </AppCard>
      )}

      {tab === 2 && (
        <>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
            {['All', ...trendCategories].map((c) => <Chip key={c} label={c} clickable color={cat === c ? 'primary' : 'default'} onClick={() => setCat(c)} />)}
          </Box>
          <AppGrid min={280}>
            {trends.filter((t) => cat === 'All' || t.category === cat).map((t) => (
              <AppCard key={t.title}>
                <Typography variant="caption" color="primary" sx={{ fontWeight: 700 }}>{t.category}</Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}><Typography variant="h6" sx={{ fontSize: '1.05rem' }}>{t.title}</Typography><HeartBtn kind="trend" text={`${t.title}: ${t.text}`} source={t.category} /></Box>
                <Typography variant="body2" color="text.secondary">{t.text}</Typography>
              </AppCard>
            ))}
          </AppGrid>
        </>
      )}

      {tab === 3 && (
        <AppCard>
          {!favs.data?.favourites.length ? <AppEmptyState title="Your collection is empty" text="Tap the heart on facts, quotes and trends to keep them here." /> : favs.data.favourites.map((f) => (
            <Box key={f._id} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', py: 1, borderBottom: 1, borderColor: 'divider' }}>
              <Chip size="small" variant="outlined" label={f.kind} />
              <Typography sx={{ flex: 1 }}>{f.text}{f.source ? <Typography component="span" variant="caption" color="text.secondary"> · {f.source}</Typography> : null}</Typography>
              <IconButton aria-label="Remove" size="small" onClick={() => toggle(f.kind, f.text)}><Trash2 size={16} /></IconButton>
            </Box>
          ))}
        </AppCard>
      )}
    </>
  );
}
