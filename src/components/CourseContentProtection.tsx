import { useEffect, useCallback, useState, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { securityApi } from "@/lib/api";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";

interface CourseContentProtectionProps {
  children: React.ReactNode;
  watermarkText?: string;
  enabled?: boolean;
}

const INACTIVITY_TIMEOUT = 10 * 60 * 1000;

export default function CourseContentProtection({ children, watermarkText, enabled = true }: CourseContentProtectionProps) {
  const { profile, user, signOut } = useAuth();
  const [timedOut, setTimedOut] = useState(false);
  const [screenRecordingWarning, setScreenRecordingWarning] = useState(false);
  const isLoggingOut = useRef(false);

  const email = watermarkText || profile?.email || user?.email || "Protected";

  const notifyAdminViolation = useCallback(async (reason: string) => {
    if (!user) return;
    try {
      await securityApi.reportViolation({ violation_type: "content_protection", violation_reason: reason });
    } catch (err) {
      console.error("Failed to report violation:", err);
    }
  }, [user]);

  const forceSecurityLogout = useCallback(async (reason: string) => {
    if (isLoggingOut.current) return;
    isLoggingOut.current = true;
    console.warn(`Security violation detected: ${reason}`);
    toast.error(`Security Violation: ${reason}. You are being logged out.`, { duration: 5000 });
    notifyAdminViolation(reason);
    setTimeout(async () => { await signOut(); }, 1500);
  }, [signOut, notifyAdminViolation]);

  const handleContextMenu = useCallback((e: MouseEvent) => { if (enabled) e.preventDefault(); }, [enabled]);
  const handleCopyPaste = useCallback((e: ClipboardEvent) => { if (enabled) e.preventDefault(); }, [enabled]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!enabled) return;
    if ((e.ctrlKey || e.metaKey) && ["c", "v", "x", "s", "p", "a", "u"].includes(e.key.toLowerCase())) e.preventDefault();
    if (e.key === "PrintScreen") { e.preventDefault(); forceSecurityLogout("Screenshot attempt detected (PrintScreen)"); }
    if ((e.metaKey || e.key === "Meta") && e.shiftKey && e.key.toLowerCase() === "s") { e.preventDefault(); forceSecurityLogout("Screenshot attempt detected (Snipping Tool)"); }
  }, [enabled, forceSecurityLogout]);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => { setTimedOut(false); clearTimeout(timer); timer = setTimeout(() => setTimedOut(true), INACTIVITY_TIMEOUT); };
    const events = ["mousedown", "mousemove", "keypress", "scroll", "touchstart"];
    events.forEach(e => document.addEventListener(e, resetTimer));
    resetTimer();
    return () => { clearTimeout(timer); events.forEach(e => document.removeEventListener(e, resetTimer)); };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleCopyPaste as EventListener);
    document.addEventListener("cut", handleCopyPaste as EventListener);
    document.addEventListener("paste", handleCopyPaste as EventListener);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleCopyPaste as EventListener);
      document.removeEventListener("cut", handleCopyPaste as EventListener);
      document.removeEventListener("paste", handleCopyPaste as EventListener);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled, handleContextMenu, handleCopyPaste, handleKeyDown]);

  if (timedOut) {
    return (
      <div className="fixed inset-0 z-[9999] bg-background/95 flex items-center justify-center">
        <div className="text-center max-w-md space-y-4 p-8">
          <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto"><ShieldAlert size={32} className="text-destructive" /></div>
          <h2 className="font-heading text-2xl font-bold text-foreground">Session Timed Out</h2>
          <p className="text-muted-foreground text-sm font-sans">Your session has been paused due to inactivity.</p>
          <button onClick={() => setTimedOut(false)} className="btn-primary">Resume Session</button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative select-none" style={{ WebkitUserSelect: "none", userSelect: "none" }}>
      {screenRecordingWarning && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] bg-destructive text-destructive-foreground px-6 py-3 rounded-xl shadow-lg font-sans text-sm font-medium animate-in fade-in zoom-in">
          ⚠️ Screen capture detected! This activity has been logged.
        </div>
      )}
      {enabled && (
        <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden opacity-[0.04]" aria-hidden="true">
          <div className="absolute inset-0">
            {Array.from({ length: 60 }).map((_, i) => (
              <div key={i} className="absolute font-mono text-xs text-foreground whitespace-nowrap" style={{
                top: `${Math.floor(i / 6) * 180 + 40}px`, left: `${(i % 6) * 320 + (Math.floor(i / 6) % 2 === 0 ? 0 : 160)}px`,
                transform: "rotate(-30deg)", fontSize: "11px", letterSpacing: "2px",
              }}>{email}</div>
            ))}
          </div>
        </div>
      )}
      <style>{`video::-internal-media-controls-download-button { display: none !important; } video::-webkit-media-controls-enclosure { overflow: hidden !important; } video { -webkit-touch-callout: none !important; } video::-webkit-media-controls-picture-in-picture-button { display: none !important; }`}</style>
      {children}
    </div>
  );
}
