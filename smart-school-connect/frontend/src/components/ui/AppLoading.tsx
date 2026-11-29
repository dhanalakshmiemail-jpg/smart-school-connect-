import { Box, CircularProgress } from '@mui/material';

export function AppLoading({ label = 'Loading' }: { label?: string }) {
  return (
    <Box role="status" aria-label={label} sx={{ display: 'grid', placeItems: 'center', py: 8 }}>
      <CircularProgress size={34} />
    </Box>
  );
}
