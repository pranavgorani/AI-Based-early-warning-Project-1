import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isDemoSession: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginDemoProfile: (profileId: string) => Promise<void>;
  register: (params: { name: string; email: string; password: string; district: string; state: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('terravion_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('terravion_token');
  });

  // Verify persisted token with server on mount; clear stale/forged sessions cleanly
  useEffect(() => {
    if (!token) return;
    api.verifySession(token).then(validUser => {
      if (!validUser) {
        setUser(null);
        setToken(null);
        localStorage.removeItem('terravion_user');
        localStorage.removeItem('terravion_token');
      }
    });
  }, [token]);

  const persistSession = (nextUser: User, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    localStorage.setItem('terravion_user', JSON.stringify(nextUser));
    localStorage.setItem('terravion_token', nextToken);
  };

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    persistSession(res.user, res.token);
  };

  const loginDemoProfile = async (profileId: string) => {
    const res = await api.demoLogin(profileId);
    persistSession(res.user, res.token);
  };

  const register = async (params: { name: string; email: string; password: string; district: string; state: string }) => {
    const res = await api.register(params);
    persistSession(res.user, res.token);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('terravion_user');
    localStorage.removeItem('terravion_token');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isDemoSession: Boolean(user?.isDemoAccount),
        login,
        loginDemoProfile,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
