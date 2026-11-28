import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('desbravapontos_user');
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  });
  const [club, setClub] = useState(() => {
    try {
      const saved = localStorage.getItem('desbravapontos_club');
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  });
  const [token, setToken] = useState(localStorage.getItem('desbravapontos_token') || null);
  const [loading, setLoading] = useState(true);

  const persistSession = (nextToken, nextUser, nextClub = undefined) => {
    if (nextToken) localStorage.setItem('desbravapontos_token', nextToken);
    if (nextUser) localStorage.setItem('desbravapontos_user', JSON.stringify(nextUser));
    if (nextClub !== undefined) {
      if (nextClub) localStorage.setItem('desbravapontos_club', JSON.stringify(nextClub));
      else localStorage.removeItem('desbravapontos_club');
    }
  };

  // Carregar usuário logado inicial (sem deslogar se o servidor estiver acordando da hibernação)
  useEffect(() => {
    let cancelled = false;
    let retryTimer = null;

    async function loadUser(attempt = 1) {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await api.getMe();
        if (cancelled) return;
        setUser(data.user);
        setClub(data.club || null);
        persistSession(null, data.user, data.club || null);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        // Só desloga se o servidor respondeu explicitamente 401 ou 403 (token inválido/usuário bloqueado)
        if (err.status === 401 || err.status === 403) {
          console.warn('Sessão inválida/expirada:', err.message);
          logout();
          setLoading(false);
        } else if (attempt < 4) {
          // Servidor acordando da hibernação (502/503/timeout): mantém token e tenta novamente
          retryTimer = setTimeout(() => loadUser(attempt + 1), 3000);
        } else {
          setLoading(false);
        }
      }
    }

    loadUser(1);
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [token]);

  const login = async (email, password) => {
    const data = await api.login(email, password);
    setToken(data.token);
    setUser(data.user);
    persistSession(data.token, data.user);
    try {
      const me = await api.getMe();
      setClub(me.club || null);
      persistSession(null, me.user || data.user, me.club || null);
    } catch (_) {}
    return data.user;
  };

  const register = async (userData) => {
    const data = await api.register(userData);
    setToken(data.token);
    setUser(data.user);
    persistSession(data.token, data.user);
    try {
      const me = await api.getMe();
      setClub(me.club || null);
      persistSession(null, me.user || data.user, me.club || null);
    } catch (_) {}
    return data.user;
  };

  const registerClub = async (clubData) => {
    const data = await api.registerClub(clubData);
    setToken(data.token);
    setUser(data.user);
    setClub(data.club || null);
    persistSession(data.token, data.user, data.club || null);
    return data;
  };

  const loginWithGoogle = async (googlePayload) => {
    const data = await api.loginWithGoogle(googlePayload);
    if (data.token && data.user) {
      setToken(data.token);
      setUser(data.user);
      persistSession(data.token, data.user);
      try {
        const me = await api.getMe();
        setClub(me.club || null);
        persistSession(null, me.user || data.user, me.club || null);
      } catch (_) {}
    }
    return data;
  };

  const logout = () => {
    localStorage.removeItem('desbravapontos_token');
    localStorage.removeItem('desbravapontos_user');
    localStorage.removeItem('desbravapontos_club');
    setToken(null);
    setUser(null);
    setClub(null);
  };

  const updateUserBalance = (newBalance) => {
    setUser(prev => prev ? { ...prev, points_balance: newBalance } : null);
  };

  const updateProfile = async (profileData) => {
    const data = await api.updateProfile(profileData);
    setUser(data.user);
    return data.user;
  };

  const refreshUser = async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
      setClub(data.club || null);
    } catch (_) {}
  };

  const isSuperAdmin = user?.role === 'superadmin';
  const isDirector = user?.role === 'director';
  const isParticipant = user?.role === 'participant';
  const canAwardPoints = isSuperAdmin || isDirector;
  const isPlatformAdmin = Boolean(user?.is_platform_admin);
  const isClubExpired = Boolean(club?.isExpired && !isPlatformAdmin);

  return (
    <AuthContext.Provider
      value={{
        user,
        club,
        token,
        loading,
        login,
        register,
        registerClub,
        loginWithGoogle,
        logout,
        updateUserBalance,
        updateProfile,
        refreshUser,
        isSuperAdmin,
        isDirector,
        isParticipant,
        canAwardPoints,
        isPlatformAdmin,
        isClubExpired
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}
