import { jsx } from "react/jsx-runtime";
import { createContext, useContext, useState, useEffect } from "react";
import { api, setAuthToken, clearAuthToken, getAuthToken } from "../services/api.js";
const AuthContext = createContext(void 0);
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const loadUser = async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.getMe();
      setUser(res.user);
    } catch (err) {
      console.warn("Failed to restore session:", err);
      clearAuthToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadUser();
    const handleExpired = () => {
      setUser(null);
    };
    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, []);
  const login = async (employeeId, pass) => {
    const res = await api.login(employeeId, pass);
    setAuthToken(res.token);
    setUser(res.user);
  };
  const logout = () => {
    clearAuthToken();
    setUser(null);
  };
  const hasRole = (roles) => {
    if (!user) return false;
    if (user.role === "Admin") return true;
    return roles.includes(user.role);
  };
  return /* @__PURE__ */ jsx(
    AuthContext.Provider,
    {
      value: {
        user,
        loading,
        login,
        logout,
        hasRole
      },
      children
    }
  );
};
function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
export {
  AuthProvider,
  useAuth
};
