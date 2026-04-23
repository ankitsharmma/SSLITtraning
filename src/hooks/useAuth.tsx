import { useState, useEffect, createContext, useContext } from "react";
import { authApi, setToken, removeToken, ApiRequestError } from "@/lib/api";

export interface AppUser {
  id: string;
  email: string;
  name: string;
  role: string;
  is_blocked?: boolean;
  block_reason?: string;
  phone?: string;
  notification_sound_enabled?: boolean;
  avatar_url?: string;
  access_expires_at?: string | null;
  password_expires_at?: string | null;
  password_change_required?: boolean;
}

interface AuthContextType {
  user: AppUser | null;
  session: string | null;
  loading: boolean;
  isAdmin: boolean;
  profile: {
    full_name: string;
    email: string;
    phone: string;
    notification_sound_enabled: boolean;
    avatar_url: string;
    access_expires_at?: string | null;
    password_expires_at?: string | null;
    password_change_required?: boolean;
  } | null;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [session, setSession] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<AuthContextType["profile"]>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setSession(token);
      fetchMe();
    } else {
      setLoading(false);
    }
  }, []);

  async function fetchMe() {
    try {
      const { user: userData } = await authApi.getMe();
      if (userData) {
        const appUser: AppUser = {
          id: userData._id || userData.id,
          email: userData.email,
          name: userData.full_name || userData.name,
          role: userData.role,
          is_blocked: userData.is_blocked,
          block_reason: userData.block_reason,
          phone: userData.phone,
          notification_sound_enabled: userData.notification_sound_enabled !== false,
          avatar_url: userData.avatar_url,
          access_expires_at: userData.access_expires_at ?? null,
          password_expires_at: userData.password_expires_at ?? null,
          password_change_required: Boolean(userData.password_change_required),
        };
        setUser(appUser);
        setIsAdmin(userData.role === "admin");
        setProfile({
          full_name: userData.full_name || userData.name || "",
          email: userData.email || "",
          phone: userData.phone || "",
          notification_sound_enabled: userData.notification_sound_enabled !== false,
          avatar_url: userData.avatar_url || "",
          access_expires_at: userData.access_expires_at ?? null,
          password_expires_at: userData.password_expires_at ?? null,
          password_change_required: Boolean(userData.password_change_required),
        });
      }
    } catch {
      removeToken();
      setUser(null);
      setSession(null);
    }
    setLoading(false);
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const { token, user: userData } = await authApi.register({ full_name: fullName, email, password });
      setToken(token);
      setSession(token);
      const appUser: AppUser = {
        id: userData._id || userData.id,
        email: userData.email,
        name: userData.full_name || userData.name,
        role: userData.role,
        phone: userData.phone,
        notification_sound_enabled: userData.notification_sound_enabled !== false,
        avatar_url: userData.avatar_url,
        access_expires_at: userData.access_expires_at ?? null,
        password_expires_at: userData.password_expires_at ?? null,
        password_change_required: Boolean(userData.password_change_required),
      };
      setUser(appUser);
      setIsAdmin(userData.role === "admin");
      setProfile({
        full_name: userData.full_name || userData.name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        notification_sound_enabled: userData.notification_sound_enabled !== false,
        avatar_url: userData.avatar_url || "",
        access_expires_at: userData.access_expires_at ?? null,
        password_expires_at: userData.password_expires_at ?? null,
        password_change_required: Boolean(userData.password_change_required),
      });
      return { error: null };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Registration failed";
      return { error: { message } };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { token, user: userData } = await authApi.login({ email, password });
      setToken(token);
      setSession(token);
      const appUser: AppUser = {
        id: userData._id || userData.id,
        email: userData.email,
        name: userData.full_name || userData.name,
        role: userData.role,
        is_blocked: userData.is_blocked,
        block_reason: userData.block_reason,
        phone: userData.phone,
        notification_sound_enabled: userData.notification_sound_enabled !== false,
        avatar_url: userData.avatar_url,
        access_expires_at: userData.access_expires_at ?? null,
        password_expires_at: userData.password_expires_at ?? null,
        password_change_required: Boolean(userData.password_change_required),
      };
      setUser(appUser);
      setIsAdmin(userData.role === "admin");
      setProfile({
        full_name: userData.full_name || userData.name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        notification_sound_enabled: userData.notification_sound_enabled !== false,
        avatar_url: userData.avatar_url || "",
        access_expires_at: userData.access_expires_at ?? null,
        password_expires_at: userData.password_expires_at ?? null,
        password_change_required: Boolean(userData.password_change_required),
      });
      return { error: null };
    } catch (err: unknown) {
      if (err instanceof ApiRequestError) {
        let message = err.message;
        if (err.access_expired) {
          message = err.message;
        } else if (err.device_mismatch) {
          message = err.message;
        } else if (err.block_reason) {
          message = `${err.message}\n\nReason: ${err.block_reason}`;
        } else if (err.status === 401) {
          message =
            "No account found with this email, or the password is incorrect. Ask your administrator if you need a new account.";
        }
        return {
          error: {
            message,
            block_reason: err.block_reason,
            access_expired: err.access_expired,
            device_mismatch: err.device_mismatch,
            password_change_required: err.password_change_required,
          },
        };
      }
      const message = err instanceof Error ? err.message : "Sign in failed";
      return { error: { message } };
    }
  };

  const signOut = async () => {
    removeToken();
    setUser(null);
    setSession(null);
    setProfile(null);
    setIsAdmin(false);
  };

  const refreshProfile = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    await fetchMe();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAdmin,
        profile,
        signUp,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
