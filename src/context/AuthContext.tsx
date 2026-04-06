import React, { createContext, useContext, useState, ReactNode } from "react";

interface AuthContextType {
  isLoggedIn: boolean;
  userName: string;
  login: (email: string, password: string) => void;
  signup: (name: string, email: string, password: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");

  const login = (email: string, _password: string) => {
    setUserName(email.split("@")[0]);
    setIsLoggedIn(true);
  };

  const signup = (name: string, _email: string, _password: string) => {
    setUserName(name);
    setIsLoggedIn(true);
  };

  const logout = () => { setIsLoggedIn(false); setUserName(""); };

  return (
    <AuthContext.Provider value={{ isLoggedIn, userName, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
