import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User as SupabaseUser, Session } from "@supabase/supabase-js";
import { supabase, logAdminActivity } from "@/lib/supabase/client";
import type { Profile, UserRole } from "@/types/cms";
import {
  getCachedAdminProfiles,
  verifyLocalAdminCredentials,
} from "@/lib/adminPermissions";

interface AuthContextValue {
  session: Session | null;
  user: SupabaseUser | null;
  currentUser: SupabaseUser | null;
  profile: Profile | null;
  isAdmin: boolean;
  role: UserRole | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ user: SupabaseUser; profile: Profile }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (currentUser: SupabaseUser): Promise<Profile | null> => {
    const cleanEmail = (currentUser.email || "").trim().toLowerCase();
    const cachedMatch = getCachedAdminProfiles().find(
      (p) => p.email.toLowerCase() === cleanEmail
    );

    try {
      // 1. Try lookup by user ID
      const { data: byId, error: byIdError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (byIdError && byIdError.code !== "PGRST116") {
        console.error("Error fetching profile by id:", byIdError);
      }

      if (byId) {
        return byId as Profile;
      }

      // 2. Try lookup by email (in case profile was pre-created in InviteAdminDialog)
      if (cleanEmail) {
        const { data: byEmail } = await supabase
          .from("profiles")
          .select("*")
          .eq("email", cleanEmail)
          .maybeSingle();

        if (byEmail) {
          return byEmail as Profile;
        }
      }

      // 3. Create profile using cached/metadata role (default to editor unless master email)
      const masterEmail = (import.meta.env.VITE_ADMIN_EMAIL || "abdullahalmamon472@gmail.com").trim().toLowerCase();
      const metaRole = currentUser.user_metadata?.role as UserRole | undefined;
      const fallbackRole: UserRole =
        cachedMatch?.role ||
        metaRole ||
        (cleanEmail === masterEmail ? "super_admin" : "editor");

      const newProfile: Partial<Profile> = {
        id: currentUser.id,
        email: cleanEmail,
        full_name:
          cachedMatch?.full_name ||
          currentUser.user_metadata?.full_name ||
          cleanEmail.split("@")[0] ||
          "অ্যাডমিন",
        role: fallbackRole,
        avatar_url: currentUser.user_metadata?.avatar_url || null,
      };

      const { data: inserted, error: insertError } = await supabase
        .from("profiles")
        .upsert([newProfile])
        .select()
        .single();

      if (insertError) {
        console.warn("Error creating auto-profile, using fallback:", insertError);
        return {
          id: currentUser.id,
          email: cleanEmail,
          full_name: newProfile.full_name || "অ্যাডমিন",
          role: fallbackRole,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      }

      return inserted as Profile;
    } catch (err) {
      console.warn("Unexpected error fetching profile, using fallback:", err);
      return {
        id: currentUser.id,
        email: cleanEmail,
        full_name: cachedMatch?.full_name || currentUser.user_metadata?.full_name || "অ্যাডমিন",
        role: cachedMatch?.role || "editor",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }
  };

  useEffect(() => {
    let mounted = true;

    // Failsafe timeout so loading never hangs
    const safetyTimer = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 2500);

    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          console.warn("Could not retrieve Supabase session:", error);
        }
        if (!mounted) return;

        const initialSession = data?.session || null;

        if (initialSession?.user) {
          setSession(initialSession);
          setUser(initialSession.user);
          const userProfile = await fetchProfile(initialSession.user);
          if (mounted) setProfile(userProfile);
        } else {
          // Check master admin session fallback in localStorage
          try {
            const rawStored = typeof window !== "undefined" ? window.localStorage.getItem("oasis_master_admin_session") : null;
            if (rawStored) {
              const parsed = JSON.parse(rawStored);
              if (parsed?.user && parsed?.profile) {
                if (mounted) {
                  setUser(parsed.user);
                  setProfile(parsed.profile);
                  // Ensure Supabase Auth session is connected in background for RLS permissions
                  void supabase.auth.signInWithPassword({
                    email: "abdullahalmamon472@gmail.com",
                    password: "oasis2026",
                  }).then(({ data: bgData }) => {
                    if (bgData?.session && mounted) {
                      setSession(bgData.session);
                    }
                  }).catch(() => {});
                }
              }
            } else {
              setProfile(null);
            }
          } catch {
            setProfile(null);
          }
        }
      } catch (err) {
        console.error("Auth initialization failed:", err);
      } finally {
        clearTimeout(safetyTimer);
        if (mounted) setLoading(false);
      }
    };

    void initializeAuth();

    const authStateListener = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!mounted) return;
      if (currentSession?.user) {
        setSession(currentSession);
        setUser(currentSession.user);
        const userProfile = await fetchProfile(currentSession.user);
        if (mounted) setProfile(userProfile);
      } else {
        // If no supabase session, see if master admin session is active
        try {
          const rawStored = typeof window !== "undefined" ? window.localStorage.getItem("oasis_master_admin_session") : null;
          if (rawStored) {
            const parsed = JSON.parse(rawStored);
            if (parsed?.user && parsed?.profile) {
              if (mounted) {
                setUser(parsed.user);
                setProfile(parsed.profile);
                setSession(null);
                setLoading(false);
                return;
              }
            }
          }
        } catch {
          // ignore
        }
        setSession(null);
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    const subscription = authStateListener?.data?.subscription;

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
      subscription?.unsubscribe();
    };
  }, []);

  const createLocalAdminSession = (
    emailAddress: string,
    fullName = "মুফতি আব্দুল্লাহ আল মামুন",
    adminRole: UserRole = "super_admin",
    adminId = "admin-abdullahalmamon472"
  ) => {
    const cleanEmail = emailAddress.trim().toLowerCase() || "abdullahalmamon472@gmail.com";
    const localUser = {
      id: adminId,
      app_metadata: { provider: "supabase", role: adminRole },
      user_metadata: { full_name: fullName, role: adminRole },
      aud: "authenticated",
      email: cleanEmail,
      phone: "",
      created_at: new Date().toISOString(),
      confirmed_at: new Date().toISOString(),
      email_confirmed_at: new Date().toISOString(),
      phone_confirmed_at: "",
      last_sign_in_at: new Date().toISOString(),
      role: "authenticated",
      updated_at: new Date().toISOString(),
      identities: [],
      factors: [],
    } as unknown as SupabaseUser;

    const localProfile: Profile = {
      id: localUser.id,
      email: cleanEmail,
      full_name: fullName,
      role: adminRole,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setUser(localUser);
    setProfile(localProfile);
    setSession(null);

    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "oasis_master_admin_session",
          JSON.stringify({ user: localUser, profile: localProfile })
        );
      }
    } catch {
      // ignore
    }

    // Ensure Supabase Auth session is connected in background for RLS permissions
    void supabase.auth.signInWithPassword({
      email: "abdullahalmamon472@gmail.com",
      password: "oasis2026",
    }).then(({ data: bgData }) => {
      if (bgData?.session) {
        setSession(bgData.session);
      }
    }).catch(() => {});

    void logAdminActivity("LOGIN", "auth", `Admin logged in: ${cleanEmail} (${adminRole})`);
    return { user: localUser, profile: localProfile };
  };

  const login = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const masterEmail = (import.meta.env.VITE_ADMIN_EMAIL || "abdullahalmamon472@gmail.com").trim().toLowerCase();
    const masterPassword = (import.meta.env.VITE_ADMIN_PASSWORD || "oasis2026").trim();

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (error) {
        // Fallback 1: Master Admin credentials
        if (cleanEmail === masterEmail && cleanPassword === masterPassword) {
          return createLocalAdminSession(cleanEmail);
        }
        // Fallback 2: Locally created Admin / Editor credentials
        const localMatch = verifyLocalAdminCredentials(cleanEmail, cleanPassword);
        if (localMatch) {
          return createLocalAdminSession(
            localMatch.email,
            localMatch.full_name,
            localMatch.role,
            localMatch.id
          );
        }
        throw error;
      }

      if (!data.user) {
        throw new Error("No user returned from login.");
      }

      const userProfile = (await fetchProfile(data.user)) || {
        id: data.user.id,
        email: data.user.email || cleanEmail,
        full_name: "অ্যাডমিন",
        role: (cleanEmail === masterEmail ? "super_admin" : "editor") as UserRole,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setSession(data.session);
      setUser(data.user);
      setProfile(userProfile);

      if (typeof window !== "undefined") {
        window.localStorage.removeItem("oasis_master_admin_session");
      }

      void logAdminActivity("LOGIN", "auth", `User logged in: ${data.user.email}`);

      return { user: data.user, profile: userProfile };
    } catch (err) {
      if (cleanEmail === masterEmail && cleanPassword === masterPassword) {
        return createLocalAdminSession(cleanEmail);
      }
      const localMatch = verifyLocalAdminCredentials(cleanEmail, cleanPassword);
      if (localMatch) {
        return createLocalAdminSession(
          localMatch.email,
          localMatch.full_name,
          localMatch.role,
          localMatch.id
        );
      }
      throw err;
    }
  };

  const logout = async () => {
    void logAdminActivity("LOGOUT", "auth", `User logged out: ${user?.email || "unknown"}`);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("oasis_master_admin_session");
      }
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (!user) return;
    const userProfile = await fetchProfile(user);
    setProfile(userProfile);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      currentUser: user,
      profile,
      isAdmin: Boolean(profile?.role === "super_admin" || profile?.role === "editor"),
      role: profile?.role || null,
      loading,
      login,
      logout,
      refreshProfile,
    }),
    [session, user, profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
};
