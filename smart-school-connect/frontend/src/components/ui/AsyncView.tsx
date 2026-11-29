import type { ReactNode } from 'react';
import type { FetchState } from '../../hooks/useFetch';
import { AppErrorMessage } from './AppErrorMessage';
import { AppLoading } from './AppLoading';

export function AsyncView<T>({ state, children }: { state: FetchState<T>; children: (data: T) => ReactNode }) {
  if (state.loading && !state.data) return <AppLoading />;
  if (state.error && !state.data) return <AppErrorMessage message={state.error} onRetry={state.reload} />;
  if (!state.data) return null;
  return <>{children(state.data)}</>;
}
