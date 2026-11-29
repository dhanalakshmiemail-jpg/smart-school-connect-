import { Alert, Button } from '@mui/material';

export function AppErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert severity="error" sx={{ borderRadius: 3 }} action={onRetry ? <Button color="inherit" size="small" onClick={onRetry}>Retry</Button> : undefined}>
      {message}
    </Alert>
  );
}
