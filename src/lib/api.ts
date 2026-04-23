// API Service Layer — base URL must end with /api (see getApiBaseUrl).

import { getBrowserDeviceId } from "./browserDeviceId";

function stripEnvQuotes(s: string): string {
  let t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    t = t.slice(1, -1).trim();
  }
  return t;
}

/** Ensures base ends with `/api` (no trailing slash). */
function normalizeToApiBase(raw: string): string {
  let b = raw.replace(/\/+$/, "");
  if (!b.endsWith("/api")) b = `${b}/api`;
  return b;
}

/**
 * API origin for `fetch`. Call at request time (not only at module load).
 *
 * - **Dev:** Use relative `/api` so Vite proxies to the backend. A `.env` value like
 *   `http://localhost:5000/api` is treated as loopback and ignored in dev — calling port 5000
 *   directly skips the proxy and often causes CORS / “404” on admin panels.
 * - **Production:** Use `VITE_API_URL` if set; else same-origin `/api` when not on loopback (nginx proxy).
 */
export function getApiBaseUrl(): string {
  const raw = stripEnvQuotes(import.meta.env.VITE_API_URL ?? "");

  if (import.meta.env.DEV) {
    if (raw) {
      const b = normalizeToApiBase(raw);
      const isLoopbackApi = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\/api$/i.test(b);
      if (!isLoopbackApi) return b;
    }
    return "/api";
  }

  if (raw) return normalizeToApiBase(raw);

  if (typeof window !== "undefined" && window.location?.origin) {
    const host = window.location.hostname;
    const onLoopback = host === "localhost" || host === "127.0.0.1" || host === "[::1]";
    if (!onLoopback) {
      return `${window.location.origin.replace(/\/$/, "")}/api`;
    }
  }

  return "http://localhost:5000/api";
}

// ─── Token Management ───────────────────────────────────────────────
function getToken(): string | null {
  return localStorage.getItem("token");
}

export function setToken(token: string) {
  localStorage.setItem("token", token);
}

export function removeToken() {
  localStorage.removeItem("token");
}

// ─── Base Fetch Helper ──────────────────────────────────────────────
export class ApiRequestError extends Error {
  status: number;
  block_reason?: string;
  access_expired?: boolean;
  device_mismatch?: boolean;
  password_change_required?: boolean;
  constructor(
    message: string,
    opts?: {
      status?: number;
      block_reason?: string;
      access_expired?: boolean;
      device_mismatch?: boolean;
      password_change_required?: boolean;
    }
  ) {
    super(message);
    this.name = "ApiRequestError";
    this.status = opts?.status ?? 0;
    this.block_reason = opts?.block_reason;
    this.access_expired = opts?.access_expired;
    this.device_mismatch = opts?.device_mismatch;
    this.password_change_required = opts?.password_change_required;
  }
}

async function request<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const devId = getBrowserDeviceId();
  if (devId) headers["X-Browser-Device-Id"] = devId;

  const res = await fetch(`${getApiBaseUrl()}${endpoint}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const msg = data?.error || data?.message || `Request failed (${res.status})`;
    throw new ApiRequestError(msg, {
      status: res.status,
      block_reason: typeof data?.block_reason === "string" ? data.block_reason : undefined,
      access_expired: Boolean(data?.access_expired),
      device_mismatch: Boolean(data?.device_mismatch),
      password_change_required: Boolean(data?.password_change_required),
    });
  }
  return data as T;
}

// ─── AUTH ────────────────────────────────────────────────────────────
export const authApi = {
  register: (body: { full_name: string; email: string; password: string }) =>
    request<{ token: string; user: any }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ ...body, device_id: getBrowserDeviceId() }),
    }),

  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: any }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ ...body, device_id: getBrowserDeviceId() }),
    }),

  getMe: () => request<{ user: any }>("/auth/me"),

  updateProfile: (body: Record<string, any>) =>
    request("/auth/profile", { method: "PUT", body: JSON.stringify(body) }),

  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    request("/auth/change-password", { method: "PUT", body: JSON.stringify(body) }),
};

function encUserId(id: string): string {
  return encodeURIComponent(String(id).trim());
}

// ─── USERS (Admin) ──────────────────────────────────────────────────
export const usersApi = {
  getAll: (params?: string) => request<any[]>(`/users${params ? `?${params}` : ""}`),
  getById: (id: string) => request(`/users/${encUserId(id)}`),
  create: (body: {
    full_name: string;
    email: string;
    password: string;
    role?: "student" | "admin";
    password_expires_at?: string | null;
  }) => request("/users", { method: "POST", body: JSON.stringify(body) }),
  changeRole: (id: string, role: "student" | "admin") =>
    request(`/users/${encUserId(id)}/role`, { method: "PUT", body: JSON.stringify({ role }) }),
  /** Student only: ISO date string or null to remove limit. Access ends at end of calendar day for `YYYY-MM-DD`. */
  setAccessExpiry: (id: string, body: { access_expires_at: string | null }) =>
    request(`/users/${encUserId(id)}/access-expiry`, { method: "PUT", body: JSON.stringify(body) }),
  block: (id: string, reason: string) =>
    request(`/users/${encUserId(id)}/block`, { method: "PUT", body: JSON.stringify({ block_reason: reason }) }),
  unblock: (id: string) =>
    request(`/users/${encUserId(id)}/unblock`, { method: "PUT", body: JSON.stringify({}) }),
  updateProfileAdmin: (
    id: string,
    body: {
      full_name?: string;
      email?: string;
      phone?: string;
      notification_sound_enabled?: boolean;
      avatar_url?: string;
    }
  ) =>
    request(`/users/${encUserId(id)}/profile-admin`, { method: "PUT", body: JSON.stringify(body) }),
  clearBrowserLock: (id: string) =>
    request(`/users/${encUserId(id)}/clear-browser`, { method: "PUT", body: JSON.stringify({}) }),
  /** Admin: set student password and/or login password expiry (end of selected UTC day for YYYY-MM-DD). Uses POST for broader proxy compatibility. */
  setLoginCredentials: (
    id: string,
    body: { password?: string; password_expires_at?: string | null }
  ) => {
    const raw = String(id ?? "").trim();
    if (!/^[a-fA-F0-9]{24}$/.test(raw)) {
      return Promise.reject(new Error("Invalid user id — refresh Users & access and try again."));
    }
    return request(`/users/${encodeURIComponent(raw)}/login-credentials`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },
  delete: (id: string) => request(`/users/${encUserId(id)}`, { method: "DELETE" }),
};

// ─── COURSES ────────────────────────────────────────────────────────
export const coursesApi = {
  getAll: (params?: string) => request<any[]>(`/courses${params ? `?${params}` : ""}`),
  getById: (id: string) => request(`/courses/${id}`),
  create: (body: Record<string, any>) =>
    request("/courses", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, any>) =>
    request(`/courses/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => request(`/courses/${id}`, { method: "DELETE" }),
  getAllAdmin: () => request<any[]>("/courses/admin/all"),
  getFeatured: () => request<any[]>("/courses/featured"),
};

// ─── LESSONS ────────────────────────────────────────────────────────
export const lessonsApi = {
  getByCourse: (courseId: string) => request<any[]>(`/lessons/course/${courseId}`),
  getById: (id: string) => request(`/lessons/${id}`),
  create: (courseId: string, body: Record<string, any>) =>
    request(`/lessons/course/${courseId}`, { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, any>) =>
    request(`/lessons/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => request(`/lessons/${id}`, { method: "DELETE" }),
  complete: (body: { lesson_id: string; course_id: string }) =>
    request("/lessons/complete", { method: "POST", body: JSON.stringify(body) }),
  getCompletions: (courseId: string) => request<any[]>(`/lessons/completions/${courseId}`),
};

// ─── ENROLLMENTS ────────────────────────────────────────────────────
export const enrollmentsApi = {
  getMy: () => request<any[]>("/enrollments/my"),
  getAll: () => request<any[]>("/enrollments/all"),
  enroll: (body: { course_id: string; coupon_code?: string }) =>
    request("/enrollments", { method: "POST", body: JSON.stringify(body) }),
  adminEnroll: (body: { user_id: string; course_id: string }) =>
    request("/enrollments/admin/enroll", { method: "POST", body: JSON.stringify(body) }),
  adminRemove: (enrollmentId: string) =>
    request(`/enrollments/admin/${enrollmentId}`, { method: "DELETE" }),
  updateProgress: (courseId: string, progress: number) =>
    request(`/enrollments/${courseId}/progress`, { method: "PUT", body: JSON.stringify({ progress }) }),
};

// ─── QUIZZES ────────────────────────────────────────────────────────
export const quizzesApi = {
  getByCourse: (courseId: string) => request<any[]>(`/quizzes/course/${courseId}`),
  getAllAdmin: () => request<any[]>("/quizzes/admin/all"),
  getById: (id: string) => request(`/quizzes/${id}`),
  create: (body: Record<string, any>) =>
    request("/quizzes", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, any>) =>
    request(`/quizzes/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => request(`/quizzes/${id}`, { method: "DELETE" }),
  submitAttempt: (body: { quiz_id: string; answers: any[] }) =>
    request("/quizzes/attempt", { method: "POST", body: JSON.stringify(body) }),
  /** Current user's attempts (filter by quiz/course on the client if needed) */
  getMyAttempts: () => request<any[]>("/quizzes/attempts/my"),
};

// ─── CERTIFICATES ───────────────────────────────────────────────────
export const certificatesApi = {
  getMy: () => request<any[]>("/certificates/my"),
  generate: (body: { course_id: string }) =>
    request("/certificates", { method: "POST", body: JSON.stringify(body) }),
  verify: (certId: string) => request(`/certificates/verify/${certId}`),
  getAll: () => request<any[]>("/certificates/all"),
  delete: (id: string) => request(`/certificates/${id}`, { method: "DELETE" }),
};

// ─── REVIEWS ────────────────────────────────────────────────────────
export const reviewsApi = {
  getByCourse: (courseId: string) => request<any[]>(`/reviews/course/${courseId}`),
  getAll: () => request<any[]>("/reviews/all"),
  create: (body: { course_id: string; rating: number; review?: string }) =>
    request("/reviews", { method: "POST", body: JSON.stringify(body) }),
  approve: (id: string) => request(`/reviews/${id}/approve`, { method: "PUT" }),
  delete: (id: string) => request(`/reviews/${id}`, { method: "DELETE" }),
};

// ─── COUPONS ────────────────────────────────────────────────────────
export const couponsApi = {
  getAll: () => request<any[]>("/coupons"),
  /** Cart preview — does not consume the coupon (checkout should call apply if you record usage there). */
  validate: (code: string, courseId?: string, cartTotal?: number) =>
    request("/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code, course_id: courseId, total: cartTotal ?? 0 }),
    }),
  create: (body: Record<string, any>) =>
    request("/coupons", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, any>) =>
    request(`/coupons/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => request(`/coupons/${id}`, { method: "DELETE" }),
};

// ─── DISCUSSIONS ────────────────────────────────────────────────────
export const discussionsApi = {
  getByCourse: (courseId: string) => request<any[]>(`/discussions/course/${courseId}`),
  getReplies: (postId: string) => request<any[]>(`/discussions/${postId}/replies`),
  create: (body: { course_id: string; title?: string; content: string; parent_id?: string | null }) =>
    request("/discussions", { method: "POST", body: JSON.stringify(body) }),
  reply: (body: { parent_id: string; course_id: string; content: string }) =>
    request("/discussions", { method: "POST", body: JSON.stringify({ ...body, title: null }) }),
  upvote: (id: string) => request(`/discussions/${id}/upvote`, { method: "PUT" }),
  togglePin: (id: string) => request(`/discussions/${id}/pin`, { method: "PUT" }),
  toggleResolved: (id: string) => request(`/discussions/${id}/resolve`, { method: "PUT" }),
};

// ─── CHAT ───────────────────────────────────────────────────────────
export const chatApi = {
  getRecentHeads: () => request<{ heads: Record<string, string | null> }>("/chat/recent-heads"),
  getMessages: (channel: string, courseId?: string) =>
    request<any[]>(`/chat?channel=${channel}${courseId ? `&course_id=${courseId}` : ""}`),
  send: (body: { message: string; channel: string; course_id?: string }) =>
    request("/chat", { method: "POST", body: JSON.stringify(body) }),
};

// ─── PRESENCE (online status) ────────────────────────────────────────
export const presenceApi = {
  heartbeat: () => request<{ ok: boolean }>("/presence/heartbeat", { method: "POST", body: JSON.stringify({}) }),
  getOnline: () => request<{ online: any[]; window_ms: number }>("/presence/online"),
  /** Admin: online/offline + last seen for every student. */
  getAllStatusesAdmin: () => request<{ students: any[]; window_ms: number }>("/presence/admin/statuses"),
};

// ─── LIVE SESSIONS ──────────────────────────────────────────────────
export const liveSessionsApi = {
  getAll: () => request<any[]>("/live-sessions"),
  create: (body: Record<string, any>) =>
    request("/live-sessions", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: Record<string, any>) =>
    request(`/live-sessions/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  delete: (id: string) => request(`/live-sessions/${id}`, { method: "DELETE" }),
};

// ─── NOTIFICATIONS ──────────────────────────────────────────────────
export const notificationsApi = {
  getMy: () => request<any[]>("/notifications"),
  markRead: (id: string) => request(`/notifications/${id}/read`, { method: "PUT" }),
  markAllRead: () => request("/notifications/read-all", { method: "PUT" }),
  delete: (id: string) => request(`/notifications/${id}`, { method: "DELETE" }),
  deleteAll: () => request("/notifications/all", { method: "DELETE" }),
  create: (body: { user_id?: string; title: string; message: string; type?: string; link?: string; target?: string }) =>
    request("/notifications", { method: "POST", body: JSON.stringify(body) }),
  getSent: () => request<any[]>("/notifications/sent"),
  deleteBatch: (ids: string[]) => request("/notifications/batch", { method: "DELETE", body: JSON.stringify({ ids }) }),
};

// ─── ATTENDANCE ─────────────────────────────────────────────────────
export const attendanceApi = {
  getMy: () => request<any[]>("/attendance/my"),
  getByCourse: (courseId: string, date?: string) =>
    request<any[]>(`/attendance/course/${courseId}${date ? `?date=${encodeURIComponent(date)}` : ""}`),
  getAll: (params?: string) => request<any[]>(`/attendance${params ? `?${params}` : ""}`),
  getHistory: (courseId: string) => request<any[]>(`/attendance/history/${courseId}`),
  getCalendar: (courseId: string) => request<any[]>(`/attendance/calendar/${courseId}`),
  getStudents: (courseId: string, date: string) => request<any[]>(`/attendance/students/${courseId}?date=${encodeURIComponent(date)}`),
  mark: (body: { user_id: string; course_id: string; status: string; notes?: string; attendance_date?: string }) =>
    request("/attendance", { method: "POST", body: JSON.stringify(body) }),
  markSelf: (courseId: string) => request("/attendance/self", { method: "POST", body: JSON.stringify({ course_id: courseId }) }),
  saveBatch: (records: any[]) => request("/attendance/batch", { method: "POST", body: JSON.stringify({ records }) }),
  delete: (id: string) => request(`/attendance/${id}`, { method: "DELETE" }),
  clearAll: (courseId?: string) => request(`/attendance/clear${courseId ? `?course_id=${courseId}` : ""}`, { method: "DELETE" }),
};

// ─── SECURITY ───────────────────────────────────────────────────────
export const securityApi = {
  reportViolation: (body: { violation_type: string; violation_reason: string }) =>
    request("/security/violation", { method: "POST", body: JSON.stringify(body) }),
  getViolations: () => request<any[]>("/security/violations"),
  deleteViolation: (id: string) => request(`/security/violations/${id}`, { method: "DELETE" }),
  clearViolations: () => request("/security/violations/all", { method: "DELETE" }),
  getBlockedUsers: () => request<any[]>("/security/blocked-users"),
  registerDevice: (body: { fingerprint: string; device_name?: string; browser?: string; os?: string }) =>
    request("/security/device", { method: "POST", body: JSON.stringify(body) }),
  getDevices: () => request<any[]>("/security/devices"),
  createSession: (body: { device_fingerprint: string; session_token: string }) =>
    request("/security/session", { method: "POST", body: JSON.stringify(body) }),
};

/** Admin maintenance (Danger Zone). */
export const adminMaintenanceApi = {
  clearAllData: (confirmPhrase: string) =>
    request<{ ok: boolean; message?: string; summary?: Record<string, number> }>("/admin/clear-all-data", {
      method: "POST",
      body: JSON.stringify({ confirmPhrase }),
    }),
};

// ─── UPLOAD (Admin — lesson videos) ─────────────────────────────────
export const uploadsApi = {
  uploadVideo: async (file: File) => {
    const token = getToken();
    const form = new FormData();
    form.append("video", file);
    const res = await fetch(`${getApiBaseUrl()}/upload/video`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
      credentials: "include",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data?.error || data?.message || `Upload failed (${res.status})`;
      throw new Error(msg);
    }
    return data as { url: string; path: string; filename: string };
  },
  uploadPdf: async (file: File) => {
    const token = getToken();
    const form = new FormData();
    form.append("pdf", file);
    const res = await fetch(`${getApiBaseUrl()}/upload/pdf`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
      credentials: "include",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data?.error || data?.message || `Upload failed (${res.status})`;
      throw new Error(msg);
    }
    return data as { url: string; path: string; filename: string };
  },
  uploadImage: async (file: File) => {
    const token = getToken();
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(`${getApiBaseUrl()}/upload/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
      credentials: "include",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = data?.error || data?.message || `Upload failed (${res.status})`;
      throw new Error(msg);
    }
    return data as { url: string; path: string; filename: string };
  },
};

// ─── CMS (public GETs work without auth) ───────────────────────────
export const cmsApi = {
  /** Admin: all services, team, offers in one call (preferred for Website content panel). */
  getAdminContentBundle: () =>
    request<{ services: any[]; team: any[]; offers: any[]; testimonials: any[] }>("/cms/content-admin"),
  cmsPing: () => request<{ ok: boolean; scope?: string }>("/cms/ping"),
  getSiteSettings: () => request<any>("/cms/site-settings"),
  updateSiteSettings: (body: {
    site_name?: string;
    contact_email?: string;
    phone?: string;
    logo_url?: string;
    favicon_url?: string;
    address?: string;
    office_hours?: string;
    whatsapp_phone?: string;
    whatsapp_prefill_message?: string;
    chat_welcome_message?: string;
    whatsapp_group_invite_url?: string;
    site_theme?: "system" | "light" | "dark";
    font_heading?: string;
    font_body?: string;
    color_primary_hex?: string;
    color_accent_hex?: string;
    hide_chat_bar?: boolean;
    hide_home_offers?: boolean;
    hide_home_testimonials?: boolean;
    hide_nav_services?: boolean;
    hide_nav_about?: boolean;
    hide_about_team?: boolean;
  }) => request("/cms/site-settings", { method: "PUT", body: JSON.stringify(body) }),
  getServices: () => request<any[]>("/cms/services"),
  getService: (id: string) => request<any>(`/cms/services/${encodeURIComponent(id)}`),
  getTeam: () => request<any[]>("/cms/team"),
  getTeamMember: (id: string) => request<any>(`/cms/team/${encodeURIComponent(id)}`),
  getOffers: () => request<any[]>("/cms/offers"),
  getTestimonials: () => request<any[]>("/cms/testimonials"),
  manageServices: () => request<any[]>("/cms/manage/services"),
  createService: (body: Record<string, unknown>) =>
    request("/cms/manage/services", { method: "POST", body: JSON.stringify(body) }),
  updateService: (id: string, body: Record<string, unknown>) =>
    request(`/cms/manage/services/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteService: (id: string) => request(`/cms/manage/services/${id}`, { method: "DELETE" }),
  manageTeam: () => request<any[]>("/cms/manage/team"),
  createTeamMember: (body: Record<string, unknown>) =>
    request("/cms/manage/team", { method: "POST", body: JSON.stringify(body) }),
  updateTeamMember: (id: string, body: Record<string, unknown>) =>
    request(`/cms/manage/team/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteTeamMember: (id: string) => request(`/cms/manage/team/${id}`, { method: "DELETE" }),
  manageOffers: () => request<any[]>("/cms/manage/offers"),
  createOffer: (body: Record<string, unknown>) =>
    request("/cms/manage/offers", { method: "POST", body: JSON.stringify(body) }),
  updateOffer: (id: string, body: Record<string, unknown>) =>
    request(`/cms/manage/offers/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteOffer: (id: string) => request(`/cms/manage/offers/${id}`, { method: "DELETE" }),
  manageTestimonials: () => request<any[]>("/cms/manage/testimonials"),
  createTestimonial: (body: Record<string, unknown>) =>
    request("/cms/manage/testimonials", { method: "POST", body: JSON.stringify(body) }),
  updateTestimonial: (id: string, body: Record<string, unknown>) =>
    request(`/cms/manage/testimonials/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteTestimonial: (id: string) => request(`/cms/manage/testimonials/${id}`, { method: "DELETE" }),
};

// ─── ANALYTICS (Admin) ─────────────────────────────────────────────
export const analyticsApi = {
  getDashboard: () => request("/analytics/dashboard"),
  getStudentOverview: () =>
    request<{
      totalEnrollments: number;
      completedCourses: number;
      avgProgress: number;
      completionRate: number;
      attendanceRate7d: number;
      weeklyActivity: { date: string; count: number }[];
      courses: { course_id: string; title: string; progress: number; lesson_count: number | null }[];
    }>("/analytics/student/overview"),
};

// ─── PAYMENTS (Demo checkout — testing without Stripe) ──────────────
export const paymentsApi = {
  demoCheckout: (body: {
    items: { course_id: string; amount: number }[];
    total?: number;
    currency?: string;
    payment_method?: string;
  }) =>
    request<{ ok: boolean; payments: { course_id: string; reference: string }[]; message?: string }>(
      "/payments/demo-checkout",
      { method: "POST", body: JSON.stringify(body) }
    ),
  getMy: () => request<any[]>("/payments/my"),
};

// ─── CONTACT ────────────────────────────────────────────────────────
export const contactApi = {
  send: (body: { name: string; email: string; subject?: string; message: string }) =>
    request("/contact", { method: "POST", body: JSON.stringify(body) }),
  getAll: () => request<any[]>("/contact"),
  markRead: (id: string, read = true) =>
    request(`/contact/${id}/read`, { method: "PUT", body: JSON.stringify({ read }) }),
  delete: (id: string) => request(`/contact/${id}`, { method: "DELETE" }),
};
