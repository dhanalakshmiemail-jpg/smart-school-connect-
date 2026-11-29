import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export function AppEmptyState({ title, text, action, icon }: { title: string; text?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', py: 5, px: 2, color: 'text.secondary' }}>
      {icon && <Box sx={{ mb: 1, opacity: 0.7, display: 'flex', justifyContent: 'center' }}>{icon}</Box>}
      <Typography variant="subtitle1" sx={{ color: 'text.primary', fontWeight: 700 }}>{title}</Typography>
      {text && <Typography variant="body2" sx={{ mt: 0.5, maxWidth: 420, mx: 'auto' }}>{text}</Typography>}
      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Box>
  );
}
