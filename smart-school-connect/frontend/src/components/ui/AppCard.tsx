import { Box, Paper, PaperProps, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface Props extends Omit<PaperProps, 'title'> {
  title?: ReactNode;
  action?: ReactNode;
  pad?: number;
}

export function AppCard({ title, action, pad = 2.5, children, sx, ...rest }: Props) {
  return (
    <Paper variant="outlined" sx={{ p: pad, borderRadius: 4, minWidth: 0, ...sx }} {...rest}>
      {(title || action) && (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
          {title && <Typography variant="h6" component="h2" sx={{ fontSize: '1.05rem' }}>{title}</Typography>}
          {action}
        </Box>
      )}
      {children}
    </Paper>
  );
}
