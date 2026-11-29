import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { AppCard } from '../ui/AppCard';

export function StatCard({ label, value, icon, hint, tone = 'primary' }: { label: string; value: ReactNode; icon?: ReactNode; hint?: string; tone?: 'primary' | 'success' | 'warning' | 'error' | 'info' }) {
  return (
    <AppCard pad={2}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        {icon && (
          <Box sx={{ width: 44, height: 44, borderRadius: 3, display: 'grid', placeItems: 'center', color: `${tone}.main`, bgcolor: (t) => `${t.palette[tone].main}22`, flexShrink: 0 }}>{icon}</Box>
        )}
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" sx={{ lineHeight: 1.1 }}>{value}</Typography>
          <Typography variant="body2" color="text.secondary">{label}</Typography>
          {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
        </Box>
      </Box>
    </AppCard>
  );
}
