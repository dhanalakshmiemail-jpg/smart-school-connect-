import { Button, ButtonProps, CircularProgress } from '@mui/material';

export function AppButton({ loading, disabled, children, startIcon, ...rest }: ButtonProps & { loading?: boolean }) {
  return (
    <Button variant="contained" disabled={disabled || loading} startIcon={loading ? <CircularProgress size={16} color="inherit" /> : startIcon} {...rest}>
      {children}
    </Button>
  );
}
