import { useState, useEffect, useCallback } from "react";
import { securityApi } from "@/lib/api";
import { generateDeviceFingerprint } from "@/lib/deviceFingerprint";
import type { AppUser } from "@/hooks/useAuth";

interface DeviceSecurityState {
  isDeviceVerified: boolean;
  isCheckingDevice: boolean;
  deviceBlocked: boolean;
  deviceInfo: { fingerprint: string; deviceName: string; browser: string; os: string } | null;
  activeSessionCount: number;
}

export function useDeviceSecurity(user: AppUser | null, isAdmin: boolean) {
  const [state, setState] = useState<DeviceSecurityState>({
    isDeviceVerified: false,
    isCheckingDevice: true,
    deviceBlocked: false,
    deviceInfo: null,
    activeSessionCount: 0,
  });

  const verifyAndRegisterDevice = useCallback(async () => {
    if (!user) {
      setState(s => ({ ...s, isCheckingDevice: false, isDeviceVerified: false }));
      return;
    }

    // Admins bypass device restrictions
    if (isAdmin) {
      setState(s => ({ ...s, isCheckingDevice: false, isDeviceVerified: true }));
      return;
    }

    try {
      const fp = await generateDeviceFingerprint();
      setState(s => ({ ...s, deviceInfo: fp }));

      // Check existing devices
      const existingDevices = await securityApi.getDevices();
      const hasThisDevice = existingDevices?.some((d: any) => d.fingerprint === fp.fingerprint);

      if (!existingDevices || existingDevices.length === 0) {
        // First login — register
        await securityApi.registerDevice({ fingerprint: fp.fingerprint, device_name: fp.deviceName, browser: fp.browser, os: fp.os });
        await securityApi.createSession({ device_fingerprint: fp.fingerprint, session_token: crypto.randomUUID() });
        setState(s => ({ ...s, isDeviceVerified: true, isCheckingDevice: false }));
      } else if (hasThisDevice) {
        await securityApi.createSession({ device_fingerprint: fp.fingerprint, session_token: crypto.randomUUID() });
        setState(s => ({ ...s, isDeviceVerified: true, isCheckingDevice: false }));
      } else {
        setState(s => ({
          ...s,
          isDeviceVerified: false,
          deviceBlocked: true,
          isCheckingDevice: false,
          activeSessionCount: existingDevices.length,
        }));
      }
    } catch (err) {
      console.error("Device verification error:", err);
      // If device security API not available, allow access
      setState(s => ({ ...s, isCheckingDevice: false, isDeviceVerified: true }));
    }
  }, [user, isAdmin]);

  useEffect(() => {
    verifyAndRegisterDevice();
  }, [verifyAndRegisterDevice]);

  const forceLogoutAndRegister = useCallback(async () => {
    if (!user || !state.deviceInfo) return;
    try {
      await securityApi.registerDevice({
        fingerprint: state.deviceInfo.fingerprint,
        device_name: state.deviceInfo.deviceName,
        browser: state.deviceInfo.browser,
        os: state.deviceInfo.os,
      });
      await securityApi.createSession({ device_fingerprint: state.deviceInfo.fingerprint, session_token: crypto.randomUUID() });
      setState(s => ({ ...s, isDeviceVerified: true, deviceBlocked: false }));
    } catch (err) {
      console.error("Force register error:", err);
    }
  }, [user, state.deviceInfo]);

  return { ...state, forceLogoutAndRegister };
}
