import { createTheme, Theme } from '@mui/material/styles';

export type Mode = 'light' | 'dark';
export type RoleKey = 'student' | 'teacher' | 'parent' | 'admin';

export const accents: Record<RoleKey, { light: string; dark: string }> = {
  student: { light: '#6D5BF6', dark: '#9C8DFF' },
  teacher: { light: '#0B7A8F', dark: '#4FC3D9' },
  parent: { light: '#C2542D', dark: '#F2906B' },
  admin: { light: '#27408B', dark: '#8EA6F5' },
};

const surfaces = {
  light: { bg: '#f5f6fb', paper: '#ffffff', text: '#1b1f3b', muted: '#5a6280', border: '#e1e4f0' },
  dark: { bg: '#0e1224', paper: '#161b33', text: '#eef0fa', muted: '#a5acc9', border: '#2a3158' },
};
const status = {
  light: { success: '#1F8A5B', warning: '#B87900', error: '#C93C48', info: '#2468C9' },
  dark: { success: '#4CC38A', warning: '#F2C14E', error: '#FF7A85', info: '#6FA8FF' },
};

export function buildTheme(mode: Mode, role: RoleKey = 'student'): Theme {
  const s = surfaces[mode];
  const st = status[mode];
  return createTheme({
    palette: {
      mode,
      primary: { main: accents[role][mode], contrastText: mode === 'dark' ? '#0e1224' : '#ffffff' },
      success: { main: st.success },
      warning: { main: st.warning },
      error: { main: st.error },
      info: { main: st.info },
      background: { default: s.bg, paper: s.paper },
      text: { primary: s.text, secondary: s.muted },
      divider: s.border,
    },
    shape: { borderRadius: 14 },
    typography: {
      fontFamily: "Inter, 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif",
      h4: { fontWeight: 800, letterSpacing: '-0.02em' },
      h5: { fontWeight: 700, letterSpacing: '-0.01em' },
      h6: { fontWeight: 700 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 12, minHeight: 40 } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12 } } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 20 } } },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 44 } } },
    },
  });
}
