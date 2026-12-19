import { createContext, useContext, useEffect, useState } from "react";
import * as api from "../api";

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True until we know whether a stored token still belongs to someone.
  const [loading, setLoading] = useState(() => !!localStorage.getItem("token"));

  const refresh = async () => setUser(await api.getMe());

  useEffect(() => {
    if (!localStorage.getItem("token")) return undefined;
    let active = true;
    api
      .getMe()
      .then((me) => active && setUser(me))
      .catch(() => {}) // An expired token is handled by "session-expired".
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const expire = () => {
      setUser(null);
      api.clearCache();
    };
    window.addEventListener("session-expired", expire);
    return () => window.removeEventListener("session-expired", expire);
  }, []);

  const login = async (username, password) => {
    const { access_token } = await api.login(username, password);
    localStorage.setItem("token", access_token);
    try {
      await refresh();
    } catch (error) {
      localStorage.removeItem("token");
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    api.clearCache();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}
