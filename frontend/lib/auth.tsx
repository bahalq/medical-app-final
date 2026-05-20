'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from './api';

interface AuthCtx {
  user: User | null;
  token: string | null;
  setAuth: (token: string, user: User) => void;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>({
  user: null, token: null,
  setAuth: () => {}, logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem('token');
    const u = localStorage.getItem('user');
    if (t && u) { setToken(t); setUser(JSON.parse(u)); }
  }, []);

  const setAuth = (t: string, u: User) => {
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(t); setUser(u);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null); setUser(null);
  };

  return <Ctx.Provider value={{ user, token, setAuth, logout }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
