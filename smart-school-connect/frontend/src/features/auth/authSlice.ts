import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authApi } from '../../services/endpoints';
import { ApiError, errorMessage, tokenStore } from '../../services/api';
import type { User } from '../../types';

interface AuthState {
  user: User | null;
  status: 'loading' | 'ready';
  error: string | null;
  busy: boolean;
}

const hasToken = !!tokenStore.get();
const initialState: AuthState = { user: null, status: hasToken ? 'loading' : 'ready', error: null, busy: false };

export const restoreSession = createAsyncThunk('auth/restore', async (_: void, { rejectWithValue }) => {
  try {
    return (await authApi.me()).user as User;
  } catch (e) {
    return rejectWithValue(e instanceof ApiError ? e.status : 0);
  }
});
export const staffLogin = createAsyncThunk('auth/staffLogin', async (a: { identifier: string; password: string }, { rejectWithValue }) => {
  try {
    const r = await authApi.login(a.identifier, a.password);
    if (!r?.token || !r?.user) throw new Error('Unexpected reply from the server. Check the API address and try again.');
    tokenStore.set(r.token);
    return r.user as User;
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});
export const studentLogin = createAsyncThunk('auth/studentLogin', async (a: { userId: string; pin: string }, { rejectWithValue }) => {
  try {
    const r = await authApi.studentLogin(a.userId, a.pin);
    if (!r?.token || !r?.user) throw new Error('Unexpected reply from the server. Check the API address and try again.');
    tokenStore.set(r.token);
    return r.user as User;
  } catch (e) {
    return rejectWithValue(errorMessage(e));
  }
});

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      tokenStore.clear();
      state.user = null;
      state.status = 'ready';
      state.error = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(restoreSession.fulfilled, (s, a) => {
      s.user = a.payload;
      s.status = 'ready';
    });
    b.addCase(restoreSession.rejected, (s, a) => {
      // Only a real "not signed in" answer ends the session. A slow or unreachable server must not.
      if (a.payload === 401 || a.payload === 403) tokenStore.clear();
      s.user = null;
      s.status = 'ready';
    });
    b.addCase(staffLogin.pending, (s) => { s.busy = true; s.error = null; });
    b.addCase(staffLogin.fulfilled, (s, a) => { s.busy = false; s.user = a.payload; });
    b.addCase(staffLogin.rejected, (s, a) => { s.busy = false; s.error = (a.payload as string) ?? 'Could not sign in.'; });
    b.addCase(studentLogin.pending, (s) => { s.busy = true; s.error = null; });
    b.addCase(studentLogin.fulfilled, (s, a) => { s.busy = false; s.user = a.payload; });
    b.addCase(studentLogin.rejected, (s, a) => { s.busy = false; s.error = (a.payload as string) ?? 'Could not sign in.'; });
  },
});
export const { logout, clearError } = slice.actions;
export default slice.reducer;
