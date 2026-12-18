import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "@/features/auth/authContext";
import { apiRequest, clearApiCache, clearAuthToken, getAuthToken, setAuthToken } from "@/lib/api";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(getAuthToken()));

  const logout = useCallback(() => {
    clearAuthToken();
    clearApiCache();
    setToken(null);
    setUser(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    window.addEventListener("dashboard:unauthorized", logout);
    return () => window.removeEventListener("dashboard:unauthorized", logout);
  }, [logout]);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;
    apiRequest("/auth/me")
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch(() => {
        if (active) logout();
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [logout, token]);

  const login = useCallback(async (email, password) => {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(result.accessToken);
    setToken(result.accessToken);
    setUser(result.user);
    setIsLoading(false);
    return result.user;
  }, []);

  const value = useMemo(() => ({
    isAuthenticated: Boolean(token && user),
    isLoading,
    login,
    logout,
    user,
  }), [isLoading, login, logout, token, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
