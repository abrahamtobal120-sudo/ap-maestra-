import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { tokenStore, setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch { /* noop */ }
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      tokenStore.clear();
      setUser(null);
    });
  }, []);

  // Restaura la sesión al cargar
  useEffect(() => {
    (async () => {
      if (!tokenStore.get()) { setLoading(false); return; }
      try {
        const { user } = await api.get('/auth/me');
        setUser(user);
      } catch {
        tokenStore.clear();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user } = await api.post('/auth/login', { email, password });
    tokenStore.set(token);
    setUser(user);
    return user;
  }, []);

  const updateUser = useCallback((patch) => setUser((u) => ({ ...u, ...patch })), []);

  const isFavorite = useCallback((appId) => (user?.favorites || []).includes(appId), [user]);

  const toggleFavorite = useCallback(async (appId, makeFav) => {
    setUser((u) => {
      const favs = new Set(u.favorites || []);
      makeFav ? favs.add(appId) : favs.delete(appId);
      return { ...u, favorites: [...favs] };
    });
    try {
      if (makeFav) await api.post(`/apps/${appId}/favorite`);
      else await api.del(`/apps/${appId}/favorite`);
    } catch { /* el estado se revierte en el próximo fetch */ }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, updateUser, isFavorite, toggleFavorite, isAdmin: user?.role === 'admin' }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
