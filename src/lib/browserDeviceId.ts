const STORAGE_KEY = "sslcloud_browser_device_v1";

/** Stable ID per browser profile (Chrome profile, Firefox profile, etc.). Used to bind student accounts. */
export function getBrowserDeviceId(): string {
  try {
    if (typeof window === "undefined" || !window.localStorage) return "";
    let id = localStorage.getItem(STORAGE_KEY);
    if (!id || id.length < 16) {
      id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 18)}`;
      localStorage.setItem(STORAGE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}
