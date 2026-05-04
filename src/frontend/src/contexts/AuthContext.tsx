import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useActor } from "../hooks/useActor";
import {
  type StoredSession,
  clearSession,
  getStoredSession,
  hashPassword,
  saveSession,
} from "../lib/auth";

interface AuthContextValue {
  currentUser: StoredSession | null;
  isLoggedIn: boolean;
  loading: boolean;
  login: (username: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  register: (
    username: string,
    name: string,
    password: string,
  ) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { actor } = useActor();
  const [currentUser, setCurrentUser] = useState<StoredSession | null>(null);
  const [loading, setLoading] = useState(true);

  // Load session from localStorage on mount
  useEffect(() => {
    const session = getStoredSession();
    setCurrentUser(session);
    setLoading(false);
  }, []);

  const login = useCallback(
    async (username: string, password: string): Promise<string | null> => {
      if (!actor) return "Actor not ready. Please try again.";
      try {
        const passwordHash = await hashPassword(password);
        const result = await actor.login(username, passwordHash);
        if (result.__kind__ === "ok") {
          saveSession(result.ok);
          setCurrentUser({
            token: result.ok.token,
            username: result.ok.username,
            name: result.ok.name,
            principal: result.ok.principal.toString(),
            expiresAt: result.ok.expiresAt.toString(),
          });
          return null;
        }
        const errMap: Record<string, string> = {
          userNotFound: "User not found. Please check your username.",
          invalidCredentials: "Incorrect password. Please try again.",
          sessionExpired: "Session expired. Please log in again.",
          sessionNotFound: "Session not found. Please log in again.",
          usernameAlreadyTaken: "Username is already taken.",
        };
        return errMap[result.err] ?? "Login failed. Please try again.";
      } catch (e) {
        console.error("Login error:", e);
        return "Something went wrong. Please try again.";
      }
    },
    [actor],
  );

  const register = useCallback(
    async (
      username: string,
      name: string,
      password: string,
    ): Promise<string | null> => {
      if (!actor) return "Actor not ready. Please try again.";
      try {
        const passwordHash = await hashPassword(password);
        const result = await actor.register(username, name, passwordHash);
        if (result.__kind__ === "ok") {
          saveSession(result.ok);
          setCurrentUser({
            token: result.ok.token,
            username: result.ok.username,
            name: result.ok.name,
            principal: result.ok.principal.toString(),
            expiresAt: result.ok.expiresAt.toString(),
          });
          return null;
        }
        const regErrMap: Record<string, string> = {
          usernameAlreadyTaken: "Username is already taken. Choose another.",
          userNotFound: "Registration failed.",
          invalidCredentials: "Invalid credentials.",
          sessionExpired: "Session expired.",
          sessionNotFound: "Session not found.",
        };
        return (
          regErrMap[result.err] ?? "Registration failed. Please try again."
        );
      } catch (e) {
        console.error("Register error:", e);
        return "Something went wrong. Please try again.";
      }
    },
    [actor],
  );

  const logout = useCallback(async () => {
    const session = getStoredSession();
    if (session && actor) {
      try {
        await actor.logout(session.token);
      } catch {
        // Ignore backend errors on logout
      }
    }
    clearSession();
    setCurrentUser(null);
  }, [actor]);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isLoggedIn: !!currentUser,
        loading,
        login,
        logout,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
