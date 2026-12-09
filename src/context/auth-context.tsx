"use client";

import { clearStoredRunsForScope } from "@/components/features/sessions/engine/engine-core";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { apiFetch, ApiError } from "@/lib/api";
import { ANON_DOSHA_KEY } from "@/lib/dosha";
import { isDemoMode, endDemo } from "@/lib/demo-mode";

async function claimAnonymousDosha(token: string) {
  if (typeof window === "undefined") return;
  let id: string | null = null;
  try {
    id = localStorage.getItem(ANON_DOSHA_KEY);
  } catch {
    return;
  }
  if (!id) return;

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "";
    const fetchRes = await fetch(
      `${apiUrl}/data/dosha-test/anonymous?id=${encodeURIComponent(id)}`,
    );
    if (!fetchRes.ok) return;
    const result = await fetchRes.json();
    if (!result?.primary || !result?.secondary) return;

    await fetch(`${apiUrl}/data/user`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        doshaType: result.primary,
        doshaSecondary: result.secondary,
        doshaScores: result.scores,
        doshaAssessedAt: new Date().toISOString(),
      }),
    });
    try {
      localStorage.removeItem(ANON_DOSHA_KEY);
    } catch {
      // ignored
    }
  } catch {
    // Silent — claim failures don't block signup.
  }
}

interface User {
  id: string;
  email: string;
  name?: string;
  onboardingCompleted?: boolean;
  role?: "user" | "admin";
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password: string, name?: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: (credential: string) => Promise<{ success: boolean; error?: string; isNew?: boolean }>;
  logout: () => void;
  /** Merge a partial update into the in-memory user AND the localStorage
   *  cache. Route guards read the in-memory user, so any flow that flips
   *  user flags (e.g. onboarding completion) must go through this. */
  updateUser: (patch: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("vedic-token");
    const savedUser = localStorage.getItem("vedic-user");
    if (!savedToken || !savedUser) {
      setIsLoading(false);
      return;
    }

    // Hydrate the UI optimistically from cached values, then verify the token
    // against the server. If it's been revoked or has expired, the API returns
    // 401 and apiFetch clears localStorage — we then drop the in-memory state
    // so route guards stop rendering authenticated views.
    setToken(savedToken);
    try { setUser(JSON.parse(savedUser)); } catch { /* ignore */ }

    // Read-only demo (/demo): there is no server session to verify.
    if (isDemoMode()) {
      setIsLoading(false);
      return;
    }

    apiFetch("/auth/me", { token: savedToken })
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          localStorage.setItem("vedic-user", JSON.stringify(data.user));
          // If the user took the public dosha test in another tab/session
          // and only now opened the app while already signed in, attach
          // that result to their profile. Claim function no-ops if the
          // localStorage key is empty, so this is cheap to call every restore.
          void claimAnonymousDosha(savedToken);
        }
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          setUser(null);
          setToken(null);
        }
        // Network errors leave the optimistic state alone — better UX offline.
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setToken(data.token);
        endDemo();
        localStorage.setItem("vedic-token", data.token);
        localStorage.setItem("vedic-user", JSON.stringify(data.user));
        // Match register / Google flows: a returning user who took the
        // public dosha test before signing in shouldn't lose that result.
        void claimAnonymousDosha(data.token);
        return { success: true };
      }
      return { success: false, error: data.error || "Login failed" };
    } catch {
      return { success: false, error: "Network error" };
    }
  };

  const register = async (email: string, password: string, name?: string) => {
    try {
      // If the user arrived via a /refer/<code> link, the code is stashed in
      // the `vedic-ref` cookie — pass it so the backend credits the referrer.
      const refCode =
        typeof document !== "undefined"
          ? document.cookie
              .split(";")
              .map((c) => c.trim())
              .find((c) => c.startsWith("vedic-ref="))
              ?.split("=")[1]
          : undefined;
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, refCode }),
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setToken(data.token);
        endDemo();
        localStorage.setItem("vedic-token", data.token);
        localStorage.setItem("vedic-user", JSON.stringify(data.user));
        // Consume the referral cookie so it isn't re-applied.
        if (refCode) document.cookie = "vedic-ref=; max-age=0; path=/";

        // If the user took the public dosha test before signing up, claim
        // that result and attach it to their new profile. Fire-and-forget
        // so a failure here doesn't break the signup flow. (P0-4)
        void claimAnonymousDosha(data.token);

        return { success: true };
      }
      return { success: false, error: data.error || "Registration failed" };
    } catch {
      return { success: false, error: "Network error" };
    }
  };

  const loginWithGoogle = async (credential: string) => {
    try {
      const res = await fetch(`${API_URL}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setToken(data.token);
        endDemo();
        localStorage.setItem("vedic-token", data.token);
        localStorage.setItem("vedic-user", JSON.stringify(data.user));

        // If this Google account was created just now and the user had
        // taken the public dosha test, attach that result — same as the
        // password-register flow does.
        if (!data.user.onboardingCompleted) {
          void claimAnonymousDosha(data.token);
        }

        return { success: true, isNew: !data.user.onboardingCompleted };
      }
      return { success: false, error: data.error || "Google sign-in failed" };
    } catch {
      return { success: false, error: "Network error" };
    }
  };

  const logout = () => {
    // Private guided-session drafts (gratitude, intention, reflections)
    // are scoped to this user — remove them BEFORE the identity goes away
    // so the next account on this browser can never restore them.
    if (user?.id) clearStoredRunsForScope(user.id);
    setUser(null);
    setToken(null);
    localStorage.removeItem("vedic-token");
    localStorage.removeItem("vedic-user");
    endDemo();
  };

  // Cross-tab auth boundary: when another tab signs out or switches
  // accounts, the native storage event for our token key resolves THIS
  // tab's auth state too — consumers (like GuidedSessionEngine) react to
  // the resolved user change, never to raw storage. A same-user token
  // refresh keeps the same user id, so downstream state is preserved.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== "vedic-token") return;
      if (e.newValue === null) {
        // Remote sign-out.
        setUser(null);
        setToken(null);
        return;
      }
      // Token changed remotely — re-hydrate the user for that token.
      setToken(e.newValue);
      try {
        const rawUser = localStorage.getItem("vedic-user");
        setUser(rawUser ? JSON.parse(rawUser) : null);
      } catch {
        setUser(null);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const updateUser = (patch: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      localStorage.setItem("vedic-user", JSON.stringify(next));
      return next;
    });
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, loginWithGoogle, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
