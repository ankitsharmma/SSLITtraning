import { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useDeviceSecurity } from "@/hooks/useDeviceSecurity";
import { ShieldAlert, Lock, Ban } from "lucide-react";
import DeviceBlockedScreen from "@/components/DeviceBlockedScreen";
import { authApi } from "@/lib/api";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "admin" | "student";
}

export default function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, loading, isAdmin, signOut } = useAuth();
  const { isDeviceVerified, isCheckingDevice, deviceBlocked, deviceInfo, forceLogoutAndRegister } = useDeviceSecurity(user, isAdmin);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockReason, setBlockReason] = useState("");
  const [checkingBlocked, setCheckingBlocked] = useState(true);

  useEffect(() => {
    if (!user || isAdmin) {
      setCheckingBlocked(false);
      return;
    }
    async function checkBlocked() {
      try {
        const { user: userData } = await authApi.getMe();
        if (userData && userData.is_blocked) {
          setIsBlocked(true);
          setBlockReason(userData.block_reason || "Security violation detected");
        }
      } catch {}
      setCheckingBlocked(false);
    }
    checkBlocked();
  }, [user, isAdmin]);

  if (loading || isCheckingDevice || checkingBlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground font-sans text-sm">Verifying access & device...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (isBlocked && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="max-w-lg w-full text-center space-y-6">
          <div className="mx-auto w-24 h-24 rounded-full bg-destructive/10 flex items-center justify-center">
            <Ban size={48} className="text-destructive" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-foreground">Account Blocked</h1>
          <p className="text-muted-foreground font-sans leading-relaxed">
            Your account has been blocked due to a security violation. Please contact your administrator to resolve this issue.
          </p>
          <div className="bg-destructive/5 rounded-xl p-4 border border-destructive/20">
            <p className="font-sans text-sm text-destructive font-medium">Reason: {blockReason}</p>
          </div>
          <button onClick={signOut} className="btn-primary">Sign Out</button>
        </div>
      </div>
    );
  }

  if (deviceBlocked && !isAdmin) {
    return (
      <DeviceBlockedScreen
        onForceSwitch={forceLogoutAndRegister}
        onLogout={signOut}
        deviceName={deviceInfo?.deviceName}
      />
    );
  }

  if (requiredRole === "admin" && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-6">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mx-auto w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
            <ShieldAlert size={40} className="text-destructive" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-foreground">Access Denied</h1>
          <p className="text-muted-foreground font-sans">
            You don't have permission to access the Admin Dashboard.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <a href="/dashboard" className="btn-primary text-sm px-6 py-3 text-center">Go to My Dashboard</a>
            <a href="/" className="btn-outline text-sm px-6 py-3 text-center">Back to Home</a>
          </div>
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/60 pt-4">
            <Lock size={12} />
            <span>If you believe this is an error, contact support.</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
