import React, { createContext, useContext, useState, useEffect } from 'react';
import { getMe, getMyMembership } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMembership = async () => {
    try {
      const res = await getMyMembership();
      const mem = res.data.membership || null;
      setMembership(mem);
      setUser(prev => prev ? {
        ...prev,
        membershipStatus: mem?.status === 'active' ? 'active' : 'inactive',
        activePlan: mem?.plan?.name || null,
        membershipExpiry: mem?.endDate || null,
      } : prev);
    } catch {}
  };

  useEffect(() => {
    const token = localStorage.getItem('gymapp_token');
    if (token) {
      getMe()
        .then(async res => {
          setUser(res.data.user);
          if (res.data.user?.role === 'user') await refreshMembership();
        })
        .catch(() => {
          localStorage.removeItem('gymapp_token');
          localStorage.removeItem('gymapp_user');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const loginUser = (token, userData) => {
    localStorage.setItem('gymapp_token', token);
    localStorage.setItem('gymapp_user', JSON.stringify(userData));
    setUser(userData);
    if (userData?.role === 'user') refreshMembership();
  };

  const logoutUser = () => {
    localStorage.removeItem('gymapp_token');
    localStorage.removeItem('gymapp_user');
    setUser(null);
    setMembership(null);
  };

  const updateMembership = (mem) => {
    setMembership(mem);
    setUser(prev => prev ? {
      ...prev,
      membershipStatus: mem?.status === 'active' ? 'active' : 'inactive',
      activePlan: mem?.plan?.name || null,
      membershipExpiry: mem?.endDate || null,
    } : prev);
  };

  const updateUser = (updates) => {
    setUser(prev => prev ? { ...prev, ...updates } : prev);
    const stored = localStorage.getItem('gymapp_user');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        localStorage.setItem('gymapp_user', JSON.stringify({ ...parsed, ...updates }));
      } catch {}
    }
  };

  return (
    <AuthContext.Provider value={{ user, membership, loading, loginUser, logoutUser, refreshMembership, updateMembership, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};