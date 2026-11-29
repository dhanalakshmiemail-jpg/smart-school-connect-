import { configureStore } from '@reduxjs/toolkit';
import auth from '../features/auth/authSlice';
import notifications from '../features/notifications/notificationsSlice';
import theme from './themeSlice';

export const store = configureStore({ reducer: { auth, notifications, theme } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
