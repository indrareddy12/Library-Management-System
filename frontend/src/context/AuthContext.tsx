import React, { createContext, useContext, useState, useEffect } from 'react';

interface UserSession {
  token: string;
  role: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: UserSession | null;
  isAuthenticated: boolean;
  login: (session: UserSession, rememberMe: boolean) => void;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load session from localStorage or sessionStorage
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const role = localStorage.getItem('role') || sessionStorage.getItem('role');
    const name = localStorage.getItem('name') || sessionStorage.getItem('name');
    const email = localStorage.getItem('email') || sessionStorage.getItem('email');

    if (token && role && name && email) {
      setUser({ token, role, name, email });
    }
    setLoading(false);
  }, []);

  const login = (session: UserSession, rememberMe: boolean) => {
    setUser(session);
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('token', session.token);
    storage.setItem('role', session.role);
    storage.setItem('name', session.name);
    storage.setItem('email', session.email);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('name');
    localStorage.removeItem('email');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('role');
    sessionStorage.removeItem('name');
    sessionStorage.removeItem('email');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
