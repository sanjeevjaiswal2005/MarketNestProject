import { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

/**
 * AuthProvider: Global authentication state management.
 *
 * Persists user + access token in localStorage.
 * On app mount, attempts to restore session from stored token or refresh.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // True during initial session restoration

  // Restore session on app load
  useEffect(() => {
    const restoreSession = async () => {
      const storedUser = localStorage.getItem("user");
      const storedToken = localStorage.getItem("accessToken");

      if (storedUser && storedToken) {
        setUser(JSON.parse(storedUser));
      } else {
        // Try refreshing the token from the httpOnly cookie
        try {
          const response = await api.post("/auth/refresh");
          const { user: refreshedUser, accessToken } = response.data.data;
          localStorage.setItem("accessToken", accessToken);
          localStorage.setItem("user", JSON.stringify(refreshedUser));
          setUser(refreshedUser);
        } catch {
          // No valid session — user needs to log in
        }
      }
      setLoading(false);
    };

    restoreSession();
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    const { user: loggedInUser, accessToken } = response.data.data;
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const signup = useCallback(async (name, email, password, role) => {
    const response = await api.post("/auth/signup", { name, email, password, role });
    const { user: newUser, accessToken } = response.data.data;
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("user", JSON.stringify(newUser));
    setUser(newUser);
    return newUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      setUser(null);
    }
  }, []);

  const isBrand = user?.role === "brand";
  const isCustomer = user?.role === "customer";

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, isBrand, isCustomer }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
