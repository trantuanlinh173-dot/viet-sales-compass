import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];

export interface UserProfile {
  id: string;
  employee_code: string;
  full_name: string;
  initials: string;
  department_id: string | null;
  department_name: string | null;
  job_title: string;
  avatar_color: number;
  is_active: boolean;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  roles: AppRole[];
  primaryRole: AppRole | null;
  loading: boolean;
  isAuthenticated: boolean;
  isActive: boolean;
  hasRole: (role: AppRole) => boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function resolvePrimaryRole(roles: AppRole[]): AppRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("manager")) return "manager";
  if (roles.includes("employee")) return "employee";
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUserAndRoles = useCallback(async () => {
    try {
      const {
        data: { user: verifiedUser },
        error,
      } = await supabase.auth.getUser();

      if (error || !verifiedUser) {
        setUser(null);
        setProfile(null);
        setRoles([]);
        return;
      }

      setUser(verifiedUser);

      const [profileRes, rolesRes] = await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, employee_code, full_name, initials, department_id, job_title, avatar_color, is_active, departments(name)",
          )
          .eq("id", verifiedUser.id)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", verifiedUser.id),
      ]);

      if (profileRes.data) {
        const dept = profileRes.data.departments as { name: string } | null;
        setProfile({
          id: profileRes.data.id,
          employee_code: profileRes.data.employee_code,
          full_name: profileRes.data.full_name,
          initials: profileRes.data.initials,
          department_id: profileRes.data.department_id,
          department_name: dept?.name ?? null,
          job_title: profileRes.data.job_title,
          avatar_color: profileRes.data.avatar_color,
          is_active: profileRes.data.is_active,
        });
      } else {
        setProfile(null);
      }

      setRoles((rolesRes.data ?? []).map((r) => r.role));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUserAndRoles();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void loadUserAndRoles();
      void router.invalidate();
      if (event !== "SIGNED_OUT") {
        void queryClient.invalidateQueries();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadUserAndRoles, queryClient, router]);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setRoles([]);
    await navigate({ to: "/auth", replace: true });
  }, [navigate, queryClient]);

  const isActive = Boolean(profile?.is_active);
  const primaryRole = isActive ? resolvePrimaryRole(roles) : null;
  const hasRole = useCallback(
    (role: AppRole) => isActive && roles.includes(role),
    [isActive, roles],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        roles,
        primaryRole,
        loading,
        isAuthenticated: Boolean(user),
        isActive,
        hasRole,
        refreshAuth: loadUserAndRoles,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("AuthProvider is required");
  return ctx;
}

export function roleLabel(role: AppRole | null): string {
  if (role === "admin") return "Quản trị viên";
  if (role === "manager") return "Quản lý nhóm";
  if (role === "employee") return "Chuyên viên kinh doanh";
  return "Chưa phân quyền";
}