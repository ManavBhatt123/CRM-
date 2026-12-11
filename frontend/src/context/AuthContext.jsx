import { createContext, useEffect, useState } from "react";

import {
  loginUser as loginUserService,
  getCurrentUser,
} from "../services/auth.service";

// The context must stay here because this change is limited to this file.
// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore authentication when the application loads
  useEffect(() => {
    const restoreSession = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
      } catch {
        sessionStorage.removeItem("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Login
  const login = async (credentials) => {
    const result = await loginUserService(credentials);

    sessionStorage.setItem("token", result.token);
    setUser(result.user);

    return result.user;
  };

  // Logout
  const logout = () => {
    sessionStorage.removeItem("token");
    setUser(null);
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
