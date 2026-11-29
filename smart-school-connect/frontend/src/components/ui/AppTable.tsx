import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import type { ReactNode } from 'react';

export interface Column<T> { header: string; render: (row: T) => ReactNode; align?: 'left' | 'right' | 'center'; hideOnMobile?: boolean }

export function AppTable<T>({ columns, rows, rowKey }: { columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string }) {
  return (
    <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            {columns.map((c) => (
              <TableCell key={c.header} align={c.align} sx={{ fontWeight: 700, color: 'text.secondary', display: c.hideOnMobile ? { xs: 'none', md: 'table-cell' } : undefined }}>{c.header}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={rowKey(r)} hover>
              {columns.map((c) => (
                <TableCell key={c.header} align={c.align} sx={{ display: c.hideOnMobile ? { xs: 'none', md: 'table-cell' } : undefined }}>
                  <Box component="span">{c.render(r)}</Box>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
