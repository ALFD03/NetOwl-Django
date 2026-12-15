/**
 * La cuenta autenticada, para cualquier componente: `useAuth()`.
 *
 * `AuthProvider` la pide a `/api/auth/me/`; sin sesión, `user` es null.
 */

import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authApi } from '@/shared/lib/api/auth';
import { onSessionExpired } from '@/shared/lib/api/client';
import type { CurrentUser } from '@/shared/types/auth';

export interface AuthContextValue {
  user: CurrentUser | null;
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
  login: (username: string, password: string) => Promise<CurrentUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ME_QUERY_KEY = ['auth', 'me'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: user, isPending, error, refetch } = useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: authApi.me,
    staleTime: 5 * 60_000,
  });
  const clearPrivateData = useCallback(() => {
    queryClient.removeQueries({ predicate: (query) => query.queryKey !== ME_QUERY_KEY });
  }, [queryClient]);
  const clearSession = useCallback(() => {
    void queryClient.cancelQueries({ queryKey: ME_QUERY_KEY });
    queryClient.setQueryData(ME_QUERY_KEY, null);
    clearPrivateData();
  }, [queryClient, clearPrivateData]);
  useEffect(() => onSessionExpired(() => {
    void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }, { cancelRefetch: false });
  }), [queryClient]);
  useEffect(() => {
    if (user === null) clearPrivateData();
  }, [user, clearPrivateData]);

  const loginMutation = useMutation({
    mutationFn: ({ username, password }: { username: string; password: string }) =>
      authApi.login(username, password),
    onSuccess: (user) => queryClient.setQueryData(ME_QUERY_KEY, user),
  });
  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: clearSession,
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      user: user ?? null,
      isLoading: isPending,
      error: user === undefined ? error : null,
      retry: () => void refetch(),
      login: (username, password) => loginMutation.mutateAsync({ username, password }),
      logout: () => logoutMutation.mutateAsync(),
    }),
    [user, isPending, error, refetch, loginMutation, logoutMutation],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de un AuthProvider');
  return context;
}
