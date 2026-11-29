import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import type { ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions?: ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md';
}

export function AppDialog({ open, title, onClose, children, actions, maxWidth = 'sm' }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={maxWidth} aria-labelledby="dlg-title">
      <DialogTitle id="dlg-title" sx={{ fontWeight: 700 }}>{title}</DialogTitle>
      <DialogContent dividers sx={{ pt: 2 }}>{children}</DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        {actions ?? <Button onClick={onClose}>Close</Button>}
      </DialogActions>
    </Dialog>
  );
}
