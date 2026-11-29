import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { commonApi } from '../../services/endpoints';
import type { NotificationItem } from '../../types';

export const fetchNotifications = createAsyncThunk('notifications/fetch', async () => commonApi.notifications());
export const markAllRead = createAsyncThunk('notifications/readAll', async () => commonApi.readAll());

const slice = createSlice({
  name: 'notifications',
  initialState: { items: [] as NotificationItem[], unread: 0 },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchNotifications.fulfilled, (s, a) => {
      s.items = a.payload.notifications;
      s.unread = a.payload.unread;
    });
    b.addCase(markAllRead.fulfilled, (s) => {
      s.items = s.items.map((n) => ({ ...n, read: true }));
      s.unread = 0;
    });
  },
});
export default slice.reducer;
