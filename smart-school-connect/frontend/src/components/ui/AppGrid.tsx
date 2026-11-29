import { Box, BoxProps } from '@mui/material';

/** Responsive CSS grid: `min` is the smallest column width before it wraps. */
export function AppGrid({ min = 260, gap = 2, sx, ...rest }: BoxProps & { min?: number; gap?: number }) {
  return <Box sx={{ display: 'grid', gap, gridTemplateColumns: `repeat(auto-fit, minmax(min(${min}px, 100%), 1fr))`, ...sx }} {...rest} />;
}
