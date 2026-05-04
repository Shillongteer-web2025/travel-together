/**
 * Compatibility shim for pages that previously used Internet Identity.
 * Returns a Principal-compatible identity derived from the custom auth session.
 * Pages can check `identity` truthy/falsy for auth state.
 */
import { Principal } from "@dfinity/principal";
import { useAuth } from "../contexts/AuthContext";

interface FakeIdentity {
  getPrincipal(): Principal;
}

interface UseInternetIdentityReturn {
  identity: FakeIdentity | null;
  isAuthenticated: boolean;
  login: () => void;
  clear: () => void;
  loginStatus: "anonymous" | "logging-in" | "logged-in";
}

export function useInternetIdentity(): UseInternetIdentityReturn {
  const { currentUser, isLoggedIn, logout } = useAuth();

  const identity: FakeIdentity | null =
    isLoggedIn && currentUser
      ? {
          getPrincipal: () => {
            try {
              return Principal.fromText(currentUser.principal);
            } catch {
              return Principal.anonymous();
            }
          },
        }
      : null;

  return {
    identity,
    isAuthenticated: isLoggedIn,
    login: () => {
      window.location.href = "/login";
    },
    clear: () => {
      void logout();
    },
    loginStatus: isLoggedIn ? "logged-in" : "anonymous",
  };
}
