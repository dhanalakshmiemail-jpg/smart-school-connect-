import { Box, LinearProgress, Typography } from '@mui/material';
import { Lock, Trophy } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { AppCard } from '../../components/ui/AppCard';
import { AppGrid } from '../../components/ui/AppGrid';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { studentApi } from '../../services/endpoints';

interface Progress {
  points: number;
  level: number;
  next: { name: string; required: number } | null;
  plants: { id: string; name: string; emoji: string; required: number; unlocked: boolean }[];
  achievements: { id: string; title: string; description: string; progress: number; target: number; unlocked: boolean }[];
  counts: Record<string, number>;
}

export default function ProgressGarden() {
  const state = useFetch<Progress>(studentApi.progress);
  return (
    <>
      <PageHeader title="My Progress Garden" subtitle="Your garden grows from real work: tasks, focus sessions, challenges and discoveries. It never shrinks." />
      <AsyncView state={state}>
        {(p) => {
          const prev = [...p.plants].reverse().find((x) => x.unlocked)?.required ?? 0;
          const pct = p.next ? Math.round(((p.points - prev) / (p.next.required - prev)) * 100) : 100;
          return (
            <Box sx={{ display: 'grid', gap: 3 }}>
              <AppCard sx={{ background: (t) => `linear-gradient(135deg, ${t.palette.success.main}22, ${t.palette.background.paper})` }}>
                <Typography variant="h4">{p.points} growth points</Typography>
                <Typography color="text.secondary" sx={{ mb: 1.5 }}>{p.next ? `${p.next.required - p.points} more points to unlock ${p.next.name}` : 'Your garden is fully grown. Keep it blooming!'}</Typography>
                <LinearProgress variant="determinate" value={pct} color="success" sx={{ height: 12, borderRadius: 6 }} aria-label="Progress to next plant" />
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>Points: assigned task 10 · personal task 5 · focus session 5 · activity 5 · saved discovery 2</Typography>
              </AppCard>
              <AppCard title="My garden">
                <AppGrid min={120} gap={1.5}>
                  {p.plants.map((pl) => (
                    <Box key={pl.id} sx={{ textAlign: 'center', p: 1.5, borderRadius: 4, border: 1, borderColor: 'divider', opacity: pl.unlocked ? 1 : 0.55 }}>
                      <Typography sx={{ fontSize: '2.4rem', filter: pl.unlocked ? 'none' : 'grayscale(1)' }}>{pl.unlocked ? pl.emoji : <Lock size={30} />}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{pl.name}</Typography>
                      <Typography variant="caption" color="text.secondary">{pl.unlocked ? 'Growing' : `${pl.required} points`}</Typography>
                    </Box>
                  ))}
                </AppGrid>
              </AppCard>
              <AppCard title="Achievements">
                <AppGrid min={260}>
                  {p.achievements.map((a) => (
                    <Box key={a.id} sx={{ p: 2, borderRadius: 4, border: 1, borderColor: a.unlocked ? 'success.main' : 'divider' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Trophy size={18} /><Typography sx={{ fontWeight: 700 }}>{a.title}</Typography></Box>
                      <Typography variant="body2" color="text.secondary" sx={{ my: 0.5 }}>{a.description}</Typography>
                      <LinearProgress variant="determinate" value={(a.progress / a.target) * 100} color={a.unlocked ? 'success' : 'primary'} sx={{ height: 8, borderRadius: 4 }} />
                      <Typography variant="caption" color="text.secondary">{a.unlocked ? 'Unlocked' : `${a.progress} / ${a.target}`}</Typography>
                    </Box>
                  ))}
                </AppGrid>
              </AppCard>
            </Box>
          );
        }}
      </AsyncView>
    </>
  );
}
