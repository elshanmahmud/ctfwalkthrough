import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { apiRequest, getToken, setToken } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const refreshUser = useCallback(async () => {
    if (!getToken()) {
      return null;
    }
    try {
      const me = await apiRequest("/users/me", { auth: true });
      setUser(me);
      return me;
    } catch {
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getToken()) return undefined;
    let active = true;
    async function loadUser() {
      try {
        const me = await apiRequest("/users/me", { auth: true });
        if (active) setUser(me);
      } catch {
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadUser();
    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    setLoading(true);
    try {
      const data = await apiRequest("/token", {
        method: "POST",
        body: { email, password },
      });
      setToken(data.access_token);
      return await refreshUser();
    } catch (error) {
      setLoading(false);
      throw error;
    }
  }

  async function register(username, email, password) {
    await apiRequest("/users", {
      method: "POST",
      body: { username, email, password },
    });
    return login(email, password);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.role === "admin",
        login,
        register,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
