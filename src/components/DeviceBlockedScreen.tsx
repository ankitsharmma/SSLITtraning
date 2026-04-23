import { ShieldAlert, Monitor, LogOut } from "lucide-react";

interface DeviceBlockedScreenProps {
  onForceSwitch: () => void;
  onLogout: () => void;
  deviceName?: string;
}

export default function DeviceBlockedScreen({ onForceSwitch, onLogout, deviceName }: DeviceBlockedScreenProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="max-w-lg w-full text-center space-y-6">
        <div className="mx-auto w-24 h-24 rounded-full bg-destructive/10 flex items-center justify-center">
          <ShieldAlert size={48} className="text-destructive" />
        </div>
        <h1 className="font-heading text-3xl font-bold text-foreground">Device Not Authorized</h1>
        <p className="text-muted-foreground font-sans leading-relaxed">
          Your account is already active on another device. For security, only <strong>one device</strong> can access your account at a time.
        </p>
        
        <div className="bg-muted/50 rounded-xl p-4 border border-border">
          <div className="flex items-center gap-3 justify-center">
            <Monitor size={20} className="text-muted-foreground" />
            <span className="text-sm text-muted-foreground font-sans">
              Current device: <strong className="text-foreground">{deviceName || "Unknown"}</strong>
            </span>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <button
            onClick={onForceSwitch}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Monitor size={16} />
            Switch to This Device
          </button>
          <p className="text-xs text-muted-foreground font-sans">
            This will log out all other devices and sessions.
          </p>
          <button
            onClick={onLogout}
            className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-destructive transition-colors mx-auto"
          >
            <LogOut size={14} /> Sign Out Instead
          </button>
        </div>
      </div>
    </div>
  );
}
