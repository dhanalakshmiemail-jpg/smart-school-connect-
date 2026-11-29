import { render, screen } from '@testing-library/react';
import { AppEmptyState } from '../components/ui/AppEmptyState';
import { AppBarChart } from '../components/ui/AppChart';
import { ThemeProvider } from '@mui/material/styles';
import { buildTheme } from '../styles/theme';

const wrap = (ui: JSX.Element) => <ThemeProvider theme={buildTheme('light')}>{ui}</ThemeProvider>;

describe('shared components', () => {
  it('renders an empty state with its message', () => {
    render(wrap(<AppEmptyState title="Nothing here" text="Add something" />));
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByText('Add something')).toBeInTheDocument();
  });

  it('describes chart data for assistive technology', () => {
    render(wrap(<AppBarChart data={[{ label: 'Mon', value: 2 }, { label: 'Tue', value: 0 }]} />));
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', 'Mon: 2, Tue: 0');
  });
});
