import { CssBaseline, ThemeProvider } from '@mui/material';
import { useEffect, useMemo } from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from '../routes/AppRoutes';
import { restoreSession, logout } from '../features/auth/authSlice';
import { setUnauthorizedHandler, tokenStore } from '../services/api';
import { buildTheme } from '../styles/theme';
import { useAppDispatch, useAppSelector } from './hooks';

export default function App() {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((s) => s.theme.mode);
  const role = useAppSelector((s) => s.auth.user?.role);
  const theme = useMemo(() => buildTheme(mode, role ?? 'student'), [mode, role]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', mode);
  }, [mode]);

  useEffect(() => {
    setUnauthorizedHandler(() => dispatch(logout()));
    if (tokenStore.get()) dispatch(restoreSession());
    return () => setUnauthorizedHandler(null);
  }, [dispatch]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ThemeProvider>
  );
}
