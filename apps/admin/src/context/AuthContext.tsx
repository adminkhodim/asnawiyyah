"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  clearSession,
  getStoredAccessToken,
  getStoredRefreshToken,
  getStoredUser,
  loginAdmin,
  loginWithGoogleSso,
  logoutAdmin,
  refreshSessionToken,
  saveSession,
  verifyAdminOtp,
  verifySession,
} from "@/lib/api";
import { DEFAULT_ROLE_PERMISSIONS, hasRouteAccess } from "@/lib/rbac";
import { getSupabaseClient } from "@/lib/supabase";
import type { AdminUser, LoginPayload } from "@/types/admin";

interface AuthContextValue {
  user: AdminUser | null;
  permissions: string[];
  canAccessRoute: (href: string) => boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  loginWithOtp: (email: string, otp: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: (logoutAll?: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadRolePermissions = useCallback(async (role: string | undefined) => {
    const normalizedRole = (role || "").toUpperCase();
    if (!normalizedRole) {
      setPermissions([]);
      return;
    }
    if (normalizedRole === "SUPER_ADMIN") {
      setPermissions(DEFAULT_ROLE_PERMISSIONS.SUPER_ADMIN);
      return;
    }

    const fallback = DEFAULT_ROLE_PERMISSIONS[normalizedRole] || [];
    const supabase = getSupabaseClient();
    if (!supabase) {
      setPermissions(fallback);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("roles_permissions")
        .select("active_permissions_json")
        .eq("role_key", normalizedRole)
        .maybeSingle();

      if (!error && data && Array.isArray(data.active_permissions_json)) {
        setPermissions(data.active_permissions_json.map(String));
      } else {
        setPermissions(fallback);
      }
    } catch {
      setPermissions(fallback);
    }
  }, []);

  const canAccessRoute = useCallback(
    (href: string) => hasRouteAccess(user?.role, permissions, href),
    [user?.role, permissions]
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      void loadRolePermissions(user?.role);
    });
    return () => cancelAnimationFrame(id);
  }, [user?.role, loadRolePermissions]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const token = getStoredAccessToken();
      const storedUser = getStoredUser();

      if (!token) {
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      if (storedUser && active) {
        setUser(storedUser);
      }

      try {
        const verifiedUser = await verifySession();
        if (active) {
          setUser(verifiedUser);
        }
      } catch {
        const refreshToken = getStoredRefreshToken();
        if (refreshToken) {
          try {
            const refreshed = await refreshSessionToken(refreshToken);
            saveSession(
              {
                accessToken: refreshed.accessToken,
                refreshToken: refreshed.refreshToken,
                expiresIn: refreshed.expiresIn,
              },
              refreshed.user,
              "jwt"
            );
            if (active) {
              setUser(refreshed.user);
            }
            return;
          } catch {
            clearSession();
            if (active) setUser(null);
          }
        } else {
          clearSession();
          if (active) setUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const result = await loginAdmin(payload);
      saveSession(
        {
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
          expiresIn: result.expiresIn,
        },
        result.user,
        "jwt"
      );
      setUser(result.user);
      router.replace("/");
    },
    [router]
  );

  const loginWithOtp = useCallback(
    async (email: string, otp: string) => {
      const result = await verifyAdminOtp(email, otp);
      saveSession(
        { accessToken: result.token, refreshToken: "" },
        result.user,
        "gas"
      );
      setUser(result.user);
      router.replace("/");
    },
    [router]
  );

  const loginWithGoogle = useCallback(
    async (credential: string) => {
      const result = await loginWithGoogleSso(credential);
      saveSession(
        { accessToken: result.token, refreshToken: "" },
        result.user,
        "gas"
      );
      setUser(result.user);
      router.replace("/");
    },
    [router]
  );

  const logout = useCallback(
    async (logoutAll = false) => {
      await logoutAdmin(logoutAll);
      setUser(null);
      router.replace("/login");
    },
    [router]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        canAccessRoute,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        loginWithOtp,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider");
  }
  return ctx;
}
