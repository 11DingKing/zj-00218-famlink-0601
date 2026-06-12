import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { AuthPayload, UserRole } from "../types";
import * as api from "../api";

interface AuthContextType {
  user: AuthPayload | null;
  token: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthPayload | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initAuth();
  }, []);

  async function initAuth() {
    // #region debug-point H2:auth-effect-start
    fetch("http://127.0.0.1:7777/event", {
      method: "POST",
      body: JSON.stringify({
        sessionId: "parent-auth-crash",
        runId: "post-fix",
        hypothesisId: "H2",
        location: "context/AuthContext.tsx:20",
        msg: "[DEBUG] AuthContext initAuth started",
        data: { ts: Date.now() },
        ts: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    // #region debug-point H2:auth-effect-localstorage
    fetch("http://127.0.0.1:7777/event", {
      method: "POST",
      body: JSON.stringify({
        sessionId: "parent-auth-crash",
        runId: "post-fix",
        hypothesisId: "H2",
        location: "context/AuthContext.tsx:23",
        msg: "[DEBUG] AuthContext localStorage read",
        data: {
          hasToken: !!savedToken,
          hasUser: !!savedUser,
          tokenFirst10: savedToken?.slice(0, 10),
        },
        ts: Date.now(),
      }),
    }).catch(() => {});
    // #endregion

    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      // #region debug-point H2:auth-effect-call-validate
      fetch("http://127.0.0.1:7777/event", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "parent-auth-crash",
          runId: "post-fix",
          hypothesisId: "H2",
          location: "context/AuthContext.tsx:27",
          msg: "[DEBUG] AuthContext calling validateToken",
          data: {},
          ts: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      await validateToken();
    }
    // #region debug-point H2:auth-effect-set-loading
    fetch("http://127.0.0.1:7777/event", {
      method: "POST",
      body: JSON.stringify({
        sessionId: "parent-auth-crash",
        runId: "post-fix",
        hypothesisId: "H2",
        location: "context/AuthContext.tsx:30",
        msg: "[DEBUG] AuthContext setLoading(false) - AFTER validateToken completes",
        data: {},
        ts: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    setLoading(false);
  }

  async function validateToken() {
    // #region debug-point H1,H2,H4:validate-token-start
    fetch("http://127.0.0.1:7777/event", {
      method: "POST",
      body: JSON.stringify({
        sessionId: "parent-auth-crash",
        runId: "post-fix",
        hypothesisId: "H1",
        location: "context/AuthContext.tsx:45",
        msg: "[DEBUG] validateToken started",
        data: {},
        ts: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    try {
      const result = await api.getCurrentUser();
      // #region debug-point H1,H2,H4:validate-token-success
      fetch("http://127.0.0.1:7777/event", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "parent-auth-crash",
          runId: "post-fix",
          hypothesisId: "H1",
          location: "context/AuthContext.tsx:47",
          msg: "[DEBUG] validateToken success",
          data: { user: result.user },
          ts: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      setUser(result.user);
      localStorage.setItem("user", JSON.stringify(result.user));
    } catch (err: any) {
      // #region debug-point H1,H2,H4:validate-token-error
      fetch("http://127.0.0.1:7777/event", {
        method: "POST",
        body: JSON.stringify({
          sessionId: "parent-auth-crash",
          runId: "post-fix",
          hypothesisId: "H1",
          location: "context/AuthContext.tsx:50",
          msg: "[DEBUG] validateToken failed, calling logout",
          data: { error: err?.message, status: err?.response?.status },
          ts: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
      logout();
    }
  }

  async function login(username: string, password: string) {
    const result = await api.login(username, password);
    setToken(result.token);
    setUser(result.user);
    localStorage.setItem("token", result.token);
    localStorage.setItem("user", JSON.stringify(result.user));
  }

  function logout() {
    // #region debug-point H2,H4:logout-called
    fetch("http://127.0.0.1:7777/event", {
      method: "POST",
      body: JSON.stringify({
        sessionId: "parent-auth-crash",
        runId: "post-fix",
        hypothesisId: "H2",
        location: "context/AuthContext.tsx:55",
        msg: "[DEBUG] logout called",
        data: { stack: new Error().stack },
        ts: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-xl text-gray-600">加载中...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{ user, token, login, logout, isAuthenticated: !!token }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function hasRole(role: UserRole, allowedRoles: UserRole[]) {
  return allowedRoles.includes(role);
}
