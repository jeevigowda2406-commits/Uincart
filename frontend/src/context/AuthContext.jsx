import { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('unicart_token'));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('unicart_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('unicart_token');
    setToken(null);
    setUser(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const stored = localStorage.getItem('unicart_token');
    if (!stored) {
      setLoading(false);
      return null;
    }
    try {
      const res = await authService.me();
      setUser(res.user);
      return res.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (identifier, password) => {
    const res = await authService.login(identifier, password);
    localStorage.setItem('unicart_token', res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload);
    localStorage.setItem('unicart_token', res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem('unicart_token')) {
        await authService.logout();
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
