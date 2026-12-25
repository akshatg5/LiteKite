import axios from "axios";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import url from "./lib/url";

interface AuthContextType {
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  /** Exchanges a Google ID token (from the Google button) for a session. Resolves true for a brand-new account. */
  loginWithGoogle: (credential: string) => Promise<boolean>;
  register: (username: string, password: string, email: string) => Promise<void>;
  logout: () => void;
  /** null while checking. True for older accounts that never gave an email. */
  needsEmail: boolean | null;
  emailAdded: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Expiry (ms since epoch) from the JWT payload, or 0 if unreadable. */
const tokenExpiry = (token: string): number => {
  try {
    const payload = token.replace(/^Bearer /, "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).exp * 1000;
  } catch {
    return 0;
  }
};

/** Stored token if it is still valid, otherwise cleared. Read synchronously so a page refresh doesn't bounce to /login. */
const readStoredToken = (): string | null => {
  const stored = localStorage.getItem("token");
  if (stored && tokenExpiry(stored) > Date.now()) {
    axios.defaults.headers.common["Authorization"] = stored;
    return stored;
  }
  localStorage.removeItem("token");
  return null;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(readStoredToken);
  const [needsEmail, setNeedsEmail] = useState<boolean | null>(null);

  const startSession = (accessToken: string) => {
    // Pages send the stored value as-is in the Authorization header, so keep the "Bearer " prefix.
    const bearer = `Bearer ${accessToken}`;
    localStorage.setItem("token", bearer);
    axios.defaults.headers.common["Authorization"] = bearer;
    setToken(bearer);
  };

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    delete axios.defaults.headers.common["Authorization"];
    setToken(null);
  }, []);

  const login = async (username: string, password: string) => {
    const res = await axios.post(`${url}/login`, { username, password });
    startSession(res.data.access_token);
  };

  const loginWithGoogle = async (credential: string) => {
    const res = await axios.post(`${url}/auth/google`, { credential });
    startSession(res.data.access_token);
    return Boolean(res.data.is_new_user);
  };

  const register = async (username: string, password: string, email: string) => {
    const res = await axios.post(`${url}/register`, { username, password, email });
    startSession(res.data.access_token);
  };

  // An expired/invalid token on any API call ends the session. Failed logins are also 401s, so skip those.
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const requestUrl: string = error.config?.url ?? "";
        const isAuthRequest = requestUrl.endsWith("/login") || requestUrl.endsWith("/register") || requestUrl.endsWith("/auth/google");
        if (error.response?.status === 401 && !isAuthRequest) {
          logout();
        }
        return Promise.reject(error);
      }
    );
    return () => axios.interceptors.response.eject(interceptor);
  }, [logout]);

  // Older accounts have no email. Find out once per session so the app can ask for it.
  useEffect(() => {
    if (!token) { setNeedsEmail(null); return; }
    let cancelled = false;
    axios.get(`${url}/profile`, { headers: { Authorization: token } })
      .then((res) => { if (!cancelled) setNeedsEmail(!res.data.email); })
      .catch(() => { if (!cancelled) setNeedsEmail(false); }); // a failed check shouldn't lock anyone out
    return () => { cancelled = true; };
  }, [token]);

  // Log out when the token expires while the tab is open.
  useEffect(() => {
    if (!token) return;
    const msLeft = tokenExpiry(token) - Date.now();
    const timer = setTimeout(logout, Math.max(0, Math.min(msLeft, 2 ** 31 - 1)));
    return () => clearTimeout(timer);
  }, [token, logout]);

  return (
    <AuthContext.Provider
      value={{ isAuthenticated: token !== null, login, loginWithGoogle, register, logout, needsEmail, emailAdded: () => setNeedsEmail(false) }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const getAuthToken = () => localStorage.getItem("token");
