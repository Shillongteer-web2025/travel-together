import type { SessionInfo } from "../backend.d.ts";

const SESSION_KEY = "tt_session";

export interface StoredSession {
  token: string;
  username: string;
  name: string;
  principal: string;
  expiresAt: string; // ISO string from bigint
}

/** Hash password using SHA-256 (returns hex string) */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Save session to localStorage */
export function saveSession(session: SessionInfo): void {
  const stored: StoredSession = {
    token: session.token,
    username: session.username,
    name: session.name,
    principal: session.principal.toString(),
    expiresAt: session.expiresAt.toString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(stored));
}

/** Read session from localStorage */
export function getStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as StoredSession;
    // Check if expired
    const expiresAt = BigInt(session.expiresAt);
    const nowNs = BigInt(Date.now()) * BigInt(1_000_000);
    if (expiresAt > 0n && nowNs > expiresAt) {
      clearSession();
      return null;
    }
    return session;
  } catch {
    clearSession();
    return null;
  }
}

/** Clear session from localStorage */
export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

/** Check if user is logged in based on localStorage */
export function isLoggedIn(): boolean {
  return getStoredSession() !== null;
}
