import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import api, { registerUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      const fetchedUser = res.data?.user || null;
      setUser(fetchedUser);
      return fetchedUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/providers')
      .then((res) => {
        if (active) {
          setGoogleEnabled(Boolean(res.data?.providers?.google));
        }
      })
      .catch(() => {
        if (active) {
          setGoogleEnabled(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unregister = registerUnauthorizedHandler(() => {
      setUser(null);
    });
    return unregister;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const res = await api.post('/auth/login', { email, password });
    const loggedInUser = res.data?.user || null;
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const res = await api.post('/auth/register', { name, email, password });
    const registeredUser = res.data?.user || null;
    setUser(registeredUser);
    return registeredUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  }, []);

  const loginWithGoogle = useCallback(() => {
    const baseUrl =
      api.defaults.baseURL ||
      import.meta.env.VITE_API_URL ||
      'http://localhost:5000/api';
    window.location.assign(`${baseUrl}/auth/google`);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      googleEnabled,
      refreshUser,
      login,
      register,
      logout,
      loginWithGoogle,
    }),
    [
      user,
      loading,
      googleEnabled,
      refreshUser,
      login,
      register,
      logout,
      loginWithGoogle,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
