import { Box, Button, Popover, Typography } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { fmtDateTime } from '../../utils/format';
import { markAllRead } from './notificationsSlice';

export function NotificationPanel({ anchor, onClose }: { anchor: HTMLElement | null; onClose: () => void }) {
  const { items, unread } = useAppSelector((s) => s.notifications);
  const dispatch = useAppDispatch();
  return (
    <Popover open={!!anchor} anchorEl={anchor} onClose={onClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
      <Box sx={{ width: { xs: 'min(92vw, 360px)', sm: 380 }, maxHeight: 460, overflowY: 'auto' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, pb: 1 }}>
          <Typography variant="h6">Notifications</Typography>
          <Button size="small" disabled={!unread} onClick={() => dispatch(markAllRead())}>Mark all read</Button>
        </Box>
        {items.length === 0 && <AppEmptyState title="You're all caught up" text="New assignments, feedback and messages will appear here." />}
        {items.map((n) => (
          <Box key={n.id} sx={{ px: 2, py: 1.2, borderTop: 1, borderColor: 'divider', bgcolor: n.read ? 'transparent' : (t) => `${t.palette.primary.main}14` }}>
            <Typography sx={{ fontWeight: n.read ? 500 : 700, fontSize: '0.92rem' }}>{n.title}</Typography>
            {n.body && <Typography variant="body2" color="text.secondary">{n.body}</Typography>}
            <Typography variant="caption" color="text.secondary">{fmtDateTime(n.at)}</Typography>
          </Box>
        ))}
      </Box>
    </Popover>
  );
}
