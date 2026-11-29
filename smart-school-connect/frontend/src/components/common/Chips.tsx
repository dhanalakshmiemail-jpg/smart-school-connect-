import { Chip } from '@mui/material';

const statusMap: Record<string, { label: string; color: 'default' | 'info' | 'warning' | 'success' | 'error' }> = {
  assigned: { label: 'To do', color: 'default' },
  in_progress: { label: 'In progress', color: 'info' },
  completed: { label: 'Completed', color: 'warning' },
  reviewed: { label: 'Reviewed', color: 'success' },
  overdue: { label: 'Overdue', color: 'error' },
};

export function StatusChip({ status, overdue }: { status: string; overdue?: boolean }) {
  const s = overdue ? statusMap.overdue : statusMap[status] ?? { label: status, color: 'default' as const };
  return <Chip size="small" label={s.label} color={s.color} variant={s.color === 'default' ? 'outlined' : 'filled'} />;
}

export function PriorityChip({ priority }: { priority: string }) {
  const color = priority === 'high' ? 'error' : priority === 'medium' ? 'warning' : 'default';
  return <Chip size="small" variant="outlined" color={color} label={`${priority[0].toUpperCase()}${priority.slice(1)} priority`} />;
}
