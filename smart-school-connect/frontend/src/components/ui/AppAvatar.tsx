import { Avatar } from '@mui/material';

const palette = ['#6D5BF6', '#0B7A8F', '#C2542D', '#27408B', '#1F8A5B', '#B8458F'];
export function AppAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
  const color = palette[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % palette.length];
  return <Avatar sx={{ width: size, height: size, bgcolor: color, color: '#fff', fontSize: size * 0.4, fontWeight: 700 }} aria-label={name}>{initials}</Avatar>;
}
