import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { getToken, removeToken, setToken } from '../utils/storage.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    const data = await apiRequest('/auth/me');
    setUser(data.user);
    return data.user;
  }

  useEffect(() => {
    let cancelled = false;

    async function bootstrapAuth() {
      const token = await getToken();

      if (!token) {
        if (!cancelled) {
          setLoading(false);
        }
        return;
      }

      try {
        const nextUser = await refreshUser();

        if (!cancelled) {
          setUser(nextUser);
        }
      } catch {
        await removeToken();

        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    bootstrapAuth();

    return () => {
      cancelled = true;
    };
  }, []);

  async function authenticate(path, payload) {
    const data = await apiRequest(path, {
      method: 'POST',
      body: payload
    });

    await setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function logout() {
    await removeToken();
    setUser(null);
  }

  async function recordGameResult(result) {
    const data = await apiRequest('/progression/result', {
      method: 'POST',
      body: { result }
    });

    setUser(data.user);
    return data;
  }

  async function createTable(payload) {
    return apiRequest('/tables/create', {
      method: 'POST',
      body: payload
    });
  }

  async function listTables(filters = {}) {
    const query = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    });

    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiRequest(`/tables${suffix}`);
  }

  async function joinTable(payload) {
    return apiRequest('/tables/join', {
      method: 'POST',
      body: payload
    });
  }

  async function getTable(tableId) {
    return apiRequest(`/tables/${tableId}`);
  }

  async function getProfile() {
    return apiRequest('/profile');
  }

  async function updateProfile(payload) {
    const data = await apiRequest('/profile', {
      method: 'PATCH',
      body: payload
    });

    if (data.token) {
      await setToken(data.token);
    }

    setUser(data.user);
    return data;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login: (payload) => authenticate('/auth/login', payload),
        register: (payload) => authenticate('/auth/register', payload),
        recordGameResult,
        createTable,
        listTables,
        joinTable,
        getTable,
        getProfile,
        updateProfile,
        refreshUser,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return value;
}