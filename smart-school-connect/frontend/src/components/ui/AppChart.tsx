import { Box, Typography, useTheme } from '@mui/material';

interface Point { label: string; value: number }

/** Lightweight accessible bar chart (SVG). Scales to its container width. */
export function AppBarChart({ data, height = 160, unit = '' }: { data: Point[]; height?: number; unit?: string }) {
  const theme = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / Math.max(1, data.length);
  return (
    <Box>
      <svg viewBox={`0 0 100 ${height / 2}`} preserveAspectRatio="none" role="img" aria-label={data.map((d) => `${d.label}: ${d.value}${unit}`).join(', ')} style={{ width: '100%', height }}>
        {data.map((d, i) => {
          const h = (d.value / max) * (height / 2 - 6);
          return <rect key={i} x={i * w + w * 0.18} y={height / 2 - h} width={w * 0.64} height={Math.max(h, d.value ? 1 : 0.4)} rx={1} fill={theme.palette.primary.main} opacity={d.value ? 1 : 0.25} />;
        })}
      </svg>
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${data.length}, 1fr)`, mt: 0.5 }}>
        {data.map((d, i) => (
          <Typography key={i} variant="caption" color="text.secondary" align="center" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {data.length > 8 ? (i % 2 === 0 ? d.label : '') : d.label}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

export function ProgressRing({ value, size = 96, label }: { value: number; size?: number; label?: string }) {
  const theme = useTheme();
  const r = 42;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }} role="img" aria-label={`${label ?? 'Progress'} ${v}%`}>
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <circle cx="50" cy="50" r={r} fill="none" stroke={theme.palette.divider} strokeWidth="10" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={theme.palette.primary.main} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} transform="rotate(-90 50 50)" />
      </svg>
      <Typography sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontWeight: 800 }}>{v}%</Typography>
    </Box>
  );
}
