"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "./auth";
import { getAuthState, login as authLogin, logout as authLogout, saveAuthState } from "./auth";

type AuthContextType = {
  user: User | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => { success: boolean; error?: string };
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const state = getAuthState();
    setUser(state.user);
    setIsLoggedIn(state.isLoggedIn);
    setIsLoading(false);
  }, []);

  const login = (username: string, password: string) => {
    const result = authLogin(username, password);
    if (result.success && result.user) {
      setUser(result.user);
      setIsLoggedIn(true);
      return { success: true };
    }
    return { success: false, error: result.error };
  };

  const logout = () => {
    authLogout();
    setUser(null);
    setIsLoggedIn(false);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, isLoggedIn, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
