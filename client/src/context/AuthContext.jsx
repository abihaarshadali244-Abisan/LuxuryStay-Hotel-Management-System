import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, pickUser, setToken } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore an existing session (cookie or stored token) on first load.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!getToken()) {
        // No stored session — nothing to restore (avoids a noisy 401 probe).
        setLoading(false);
        return;
      }

      try {
        const res = await api("/auth/me");
        if (!cancelled) setUser(pickUser(res));
      } catch {
        setToken("");
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    if (res?.token) setToken(res.token);
    const nextUser = pickUser(res);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await api("/auth/register", { method: "POST", body: payload });
    return pickUser(res);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* clearing the local session is enough */
    }
    setToken("");
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
