import { Box, Chip, FormControlLabel, MenuItem, Switch, TextField, Typography } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useAppSelector } from '../../app/hooks';
import { PageHeader } from '../../components/common/PageHeader';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { parentApi, teacherApi } from '../../services/endpoints';
import type { CalendarEvent } from '../../types';

const colors: Record<string, 'error' | 'primary' | 'warning' | 'info'> = { deadline: 'error', review: 'warning', family: 'primary', announcement: 'info' };

export default function CalendarPage() {
  const role = useAppSelector((s) => s.auth.user!.role);
  const kids = useFetch<{ children: { id: string; name: string }[] }>(() => (role === 'parent' ? parentApi.children() : Promise.resolve({ children: [] })));
  const [childId, setChildId] = useState('');
  useEffect(() => { if (!childId && kids.data?.children[0]) setChildId(kids.data.children[0].id); }, [kids.data, childId]);
  const state = useFetch<{ events: CalendarEvent[] }>(() => (role === 'teacher' ? teacherApi.calendar() : childId ? parentApi.calendar(childId) : Promise.resolve({ events: [] })), [childId, role]);
  const [upcoming, setUpcoming] = useState(true);

  const groups = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const list = (state.data?.events ?? []).filter((e) => e.date && (!upcoming || +new Date(e.date) >= +today));
    const map = new Map<string, CalendarEvent[]>();
    list.forEach((e) => { const k = new Date(e.date).toDateString(); map.set(k, [...(map.get(k) ?? []), e]); });
    return [...map.entries()];
  }, [state.data, upcoming]);

  return (
    <>
      <PageHeader title={role === 'teacher' ? 'Teaching Calendar' : 'Family Learning Calendar'} subtitle={role === 'teacher' ? 'Deadlines, reviews waiting and announcements.' : 'Assignment deadlines, your planned steps and school announcements.'} />
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 2 }}>
        {role === 'parent' && kids.data && kids.data.children.length > 0 && (
          <TextField select size="small" label="Child" value={childId} onChange={(e) => setChildId(e.target.value)} sx={{ minWidth: 200 }}>{kids.data.children.map((k) => <MenuItem key={k.id} value={k.id}>{k.name}</MenuItem>)}</TextField>
        )}
        <FormControlLabel control={<Switch checked={upcoming} onChange={(e) => setUpcoming(e.target.checked)} />} label="Upcoming only" />
      </Box>
      <AsyncView state={state}>
        {() => groups.length === 0 ? <AppCard><AppEmptyState title="Nothing scheduled" text="Deadlines and announcements will show up here." /></AppCard> : (
          <Box sx={{ display: 'grid', gap: 1.5 }}>
            {groups.map(([day, evs]) => (
              <AppCard key={day} pad={2} title={new Date(day).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}>
                {evs.map((e, i) => (
                  <Box key={i} sx={{ display: 'flex', gap: 1.2, alignItems: 'center', py: 0.7, flexWrap: 'wrap' }}>
                    <Chip size="small" color={colors[e.type] ?? 'default'} label={e.type} />
                    <Typography sx={{ fontWeight: 600 }}>{e.title}</Typography>
                    {e.detail && <Typography variant="body2" color="text.secondary">{e.detail}</Typography>}
                  </Box>
                ))}
              </AppCard>
            ))}
          </Box>
        )}
      </AsyncView>
    </>
  );
}
