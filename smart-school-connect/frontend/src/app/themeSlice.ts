import { createSlice } from '@reduxjs/toolkit';
import type { Mode } from '../styles/theme';

function initial(): Mode {
  try {
    const saved = localStorage.getItem('ssc_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

const slice = createSlice({
  name: 'theme',
  initialState: { mode: initial() as Mode },
  reducers: {
    toggleTheme(state) {
      state.mode = state.mode === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('ssc_theme', state.mode);
      } catch {
        /* storage may be unavailable */
      }
    },
  },
});
export const { toggleTheme } = slice.actions;
export default slice.reducer;
