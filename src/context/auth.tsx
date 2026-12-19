import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  clearImpersonationToken,
  clearToken,
  getActiveToken,
  isImpersonating as hasImpersonationToken,
  setImpersonationToken,
  setToken,
} from "@/lib/api/client";
import { getProfile } from "@/lib/api/auth";
import { exitImpersonation } from "@/lib/api/impersonation";
import { IMPERSONATION_ENDED_PATH } from "@/config/impersonation";
import { clearCartStorage } from "@/context/cart";
import { clearOrderDraft } from "@/lib/orderDraftStorage";
import { clearPushSubscription } from "@/lib/pwa/pushSubscription";
import type { AuthUser } from "@/types/auth";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: AuthUser, token: string) => void;
  logout: () => void;
  // A super admin acting inside this organisation from the console.
  isImpersonating: boolean;
  enterImpersonation: (token: string) => void;
  leaveImpersonation: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(getActiveToken);
  const [impersonating, setImpersonating] = useState<boolean>(hasImpersonationToken);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => !!getActiveToken());
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!token) return;

    getProfile()
      .then((res) => setUser(res.data))
      .catch((err: Error & { status?: number }) => {
        // Only a genuine 401 ends the session; network errors/500s shouldn't.
        if (err.status !== 401) return;
        queryClient.clear();
        if (hasImpersonationToken()) {
          clearImpersonationToken();
          setImpersonating(false);
        } else {
          clearToken();
          clearCartStorage();
          clearOrderDraft();
        }
        setTokenState(getActiveToken());
      })
      .finally(() => setIsLoading(false));
    // Per session: on load, and again when an impersonation token arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const setAuth = useCallback(
    (user: AuthUser, token: string) => {
      // App-wide client: clear it or another tenant sees this tenant's cache.
      queryClient.clear();
      setToken(token);
      setTokenState(token);
      setUser(user);
    },
    [queryClient],
  );

  const enterImpersonation = useCallback(
    (next: string) => {
      // Shared client: another organisation's cache must not show through.
      queryClient.clear();
      setImpersonationToken(next);
      setTokenState(next);
      setUser(null);
      setIsLoading(true);
      setImpersonating(true);
    },
    [queryClient],
  );

  // Drops only this tab's impersonation; the stored real login is untouched.
  const leaveImpersonation = useCallback(() => {
    queryClient.clear();
    clearImpersonationToken();
    setImpersonating(false);
    setUser(null);
    setTokenState(null);
  }, [queryClient]);

  const logout = useCallback(() => {
    if (hasImpersonationToken()) {
      // Sign out here means exit: close the server session, keep real login.
      void exitImpersonation()
        .catch(() => {})
        .finally(() => {
          leaveImpersonation();
          window.location.replace(IMPERSONATION_ENDED_PATH);
        });
      return;
    }
    void clearPushSubscription();
    queryClient.clear();
    clearToken();
    clearCartStorage();
    clearOrderDraft();
    setTokenState(null);
    setUser(null);
  }, [queryClient, leaveImpersonation]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: !!token,
      isLoading,
      setAuth,
      logout,
      isImpersonating: impersonating,
      enterImpersonation,
      leaveImpersonation,
    }),
    [user, token, isLoading, setAuth, logout, impersonating, enterImpersonation, leaveImpersonation],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}
