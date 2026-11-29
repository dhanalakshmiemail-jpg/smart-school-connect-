import { Box, Chip, Typography } from '@mui/material';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { AppCard } from '../../components/ui/AppCard';
import { AppEmptyState } from '../../components/ui/AppEmptyState';
import { AppGrid } from '../../components/ui/AppGrid';
import { AppTable } from '../../components/ui/AppTable';
import { AsyncView } from '../../components/ui/AsyncView';
import { useFetch } from '../../hooks/useFetch';
import { adminApi } from '../../services/endpoints';
import { fmtDateTime } from '../../utils/format';

interface Sys { database: string; environment: string; ai: { provider: string; configured: boolean }; school: { name: string }; totals: { users: number; tasks: number }; uptimeSeconds: number }
interface Log { id: string; actor: string; action: string; target: string; at: string }

export default function SystemAudit() {
  const sys = useFetch<Sys>(adminApi.system);
  const audit = useFetch<{ logs: Log[] }>(adminApi.audit);
  return (
    <>
      <PageHeader title="System & Audit" subtitle="Service health and a record of administrative actions." />
      <Box sx={{ display: 'grid', gap: 3 }}>
        <AsyncView state={sys}>
          {(s) => (
            <>
              <AppGrid min={200}>
                <StatCard label="Database" value={<Chip size="small" color={s.database === 'connected' ? 'success' : 'error'} label={s.database} />} />
                <StatCard label="AI provider" value={s.ai.provider} hint={s.ai.configured ? 'API key configured' : 'No key: rule-based fallback is used'} tone={s.ai.configured ? 'success' : 'warning'} />
                <StatCard label="Environment" value={s.environment} />
                <StatCard label="Records" value={`${s.totals.users} users`} hint={`${s.totals.tasks} student tasks`} />
              </AppGrid>
              <AppCard title="School profile"><Typography>{s.school.name}</Typography><Typography variant="caption" color="text.secondary">Settings are managed through environment variables and the admin pages. API keys are never displayed here.</Typography></AppCard>
            </>
          )}
        </AsyncView>
        <AppCard title="Audit log (latest 100)">
          <AsyncView state={audit}>
            {({ logs }) => logs.length === 0 ? <AppEmptyState title="No entries yet" /> : (
              <AppTable rows={logs} rowKey={(l) => l.id} columns={[{ header: 'When', render: (l) => fmtDateTime(l.at) }, { header: 'Who', render: (l) => l.actor }, { header: 'Action', render: (l) => l.action }, { header: 'Target', render: (l) => l.target, hideOnMobile: true }]} />
            )}
          </AsyncView>
        </AppCard>
      </Box>
    </>
  );
}
