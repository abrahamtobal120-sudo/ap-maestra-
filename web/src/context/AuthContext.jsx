import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { tokenStore, setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext();
const ADMIN_ROLES = ['super_admin', 'admin'];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch { /* noop */ }
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { tokenStore.clear(); setUser(null); });
  }, []);

  useEffect(() => {
    (async () => {
      if (!tokenStore.get()) { setLoading(false); return; }
      try {
        const { user } = await api.get('/auth/me');
        setUser(user);
      } catch { tokenStore.clear(); }
      finally { setLoading(false); }
    })();
  }, []);

  const login = useCallback(async (username, pin) => {
    const { token, user } = await api.post('/auth/login', { username, pin });
    tokenStore.set(token);
    setUser(user);
    return user;
  }, []);

  const changePin = useCallback(async (current_pin, new_pin) => {
    const { token } = await api.post('/auth/change-pin', { current_pin, new_pin });
    if (token) tokenStore.set(token);
    setUser((u) => ({ ...u, must_change_pin: false }));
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
    } catch { /* se corrige en el próximo fetch */ }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user, loading, login, logout, changePin, updateUser,
        isFavorite, toggleFavorite,
        isAdmin: ADMIN_ROLES.includes(user?.role),
        isSuperAdmin: user?.role === 'super_admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
