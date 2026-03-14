'use client';

import { createContext, useContext, useEffect, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import useSWR from 'swr';
import { authService, User } from '@/lib/authService';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isAdmin: boolean;
  isSekre: boolean;
  isStaf: boolean;
  canManageUsers: boolean;
  canEditLetters: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const { data, mutate, isLoading } = useSWR<{ authenticated: boolean; user?: User }>(
    'current_user',
    async () => {
      try {
        const response = await authService.checkAuth();
        return response.data;
      } catch {
        // Return unauthenticated state on error
        return { authenticated: false, user: undefined };
      }
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      shouldRetryOnError: false,
      dedupingInterval: 60000, // Prevent duplicate requests for 1 minute
      // Don't revalidate while component is mounted
      revalidateIfStale: false,
    }
  );

  const user = data?.user || null;
  const isAuthenticated = !!data?.authenticated;

  // Handle redirects - single source of truth
  useEffect(() => {
    // Skip redirect during initial load
    if (isLoading) return;

    if (!isAuthenticated && pathname !== '/login') {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, pathname, router]);


  const login = async (username: string, password: string) => {
    const response = await authService.login({ username, password });
    if (response.data?.user) {
      // Manually update cache to avoid re-fetch delay
      await mutate({ authenticated: true, user: response.data.user }, false);
      router.push('/dashboard');
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout failed', error);
    } finally {
      // Clear cache immediately
      await mutate({ authenticated: false, user: undefined }, false);
      router.refresh(); 
      router.push('/login');
    }
  };

  const refreshUser = async () => {
    await mutate();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        login,
        logout,
        refreshUser,
        isAdmin: user?.role === 'ADMIN',
        isSekre: user?.role === 'SEKRE',
        isStaf: user?.role === 'STAF' || !user?.role, // Default to Staf if undefined
        canManageUsers: user?.role === 'ADMIN',
        canEditLetters: user?.role === 'ADMIN' || user?.role === 'SEKRE',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
