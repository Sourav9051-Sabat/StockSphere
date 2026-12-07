import { createContext, useContext, useEffect, useState } from "react";

import {
  getCurrentUser,
  getToken,
  login as loginUser,
  register as registerUser,
  removeToken,
  saveToken,
} from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the existing login session when the app opens.
  useEffect(() => {
    const restoreSession = async () => {
      const token = getToken();

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser();
        setUser(response.user);
      } catch (error) {
        removeToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Log in and save the returned JWT token.
  const login = async (credentials) => {
    const response = await loginUser(credentials);

    saveToken(response.token);
    setUser(response.user);

    return response;
  };

  // Register a new account and start its session.
  const register = async (userData) => {
    const response = await registerUser(userData);

    saveToken(response.token);
    setUser(response.user);

    return response;
  };

  // End the current login session.
  const logout = () => {
    removeToken();
    setUser(null);
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Access authentication details from any component.
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }

  return context;
};
