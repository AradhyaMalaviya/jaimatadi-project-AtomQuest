import React, { useEffect, useState } from 'react';
import type { User } from '../types';
import { AuthContext } from './AuthContext';
import { api, clearLegacySession, SESSION_EXPIRED_EVENT } from '../services/api';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [mockUsers, setMockUsers] = useState<User[]>([]);
  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const clearSession = () => {
      setCurrentUser(null);
      setUsers([]);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, clearSession);
    clearLegacySession();
    const initialize = async () => {
      const [options, session] = await Promise.allSettled([api.getAuthOptions(), api.restoreSession()]);
      if (!active) return;
      if (options.status === 'fulfilled') {
        setMockUsers(options.value.mockUsers);
        setSsoEnabled(options.value.ssoEnabled);
      }
      if (session.status === 'fulfilled' && session.value) {
        const user = session.value.user;
        const directory = await api.getDirectory(user).catch(() => [user]);
        if (!active) return;
        setUsers(directory);
        setCurrentUser(user);
      }
      setIsLoading(false);
    };
    void initialize();
    return () => {
      active = false;
      window.removeEventListener(SESSION_EXPIRED_EVENT, clearSession);
    };
  }, []);

  const login = async (userId: string) => {
    const { user } = await api.login(userId);
    setUsers(await api.getDirectory(user).catch(() => [user]));
    setCurrentUser(user);
  };

  const logout = async () => {
    await api.logout();
    setCurrentUser(null);
    setUsers([]);
  };

  return (
    <AuthContext.Provider value={{ currentUser, login, logout, users, mockUsers, ssoEnabled, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};
