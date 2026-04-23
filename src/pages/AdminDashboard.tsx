import { useState, useEffect } from "react";
import WebsiteContentManager from "@/components/WebsiteContentManager";
import { CmsImageUpload } from "@/components/CmsImageUpload";
import { useAuth } from "@/hooks/useAuth";
import { UserAvatar } from "@/components/UserAvatar";
import { Navigate, Link } from "react-router-dom";
import { coursesApi, contactApi, liveSessionsApi, usersApi, securityApi, notificationsApi, enrollmentsApi, attendanceApi, lessonsApi, certificatesApi, uploadsApi, cmsApi, authApi, adminMaintenanceApi, presenceApi, ApiRequestError } from "@/lib/api";
import {
  LayoutDashboard, BookOpen, Users, MessageSquare, Settings, LogOut, Globe,
  Plus, Edit, Trash2, Eye, EyeOff, Search, BarChart3, TrendingUp,
  DollarSign, UserCheck, ChevronRight, Mail, MailOpen, Video,
  Bell, Send, Calendar, Clock, X, Check, ClipboardCheck, UserX, CheckCircle2, ShieldAlert, ShieldCheck, Ban, Unlock, HelpCircle, Tag, Star, Award, Download, FileText, UserPlus, RefreshCw, Loader2
} from "lucide-react";
import QuizManager from "@/components/QuizManager";
import CouponManager from "@/components/CouponManager";
import AnalyticsDashboard from "@/components/AnalyticsDashboard";
import CourseReviews from "@/components/CourseReviews";
import { toast } from "@/hooks/use-toast";
import { Seo } from "@/components/Seo";
import { CMS_FALLBACK_SITE } from "@/data/cmsFallback";
import { SITE_SETTINGS_UPDATED_EVENT } from "@/hooks/useSiteSettings";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Calendar grid expects per-user rows with string user_id and YYYY-MM-DD dates (not aggregated buckets). */
function normalizeAttendanceCalendarRows(records: any[]) {
  return (records || [])
    .map((r: any) => {
      const uidObj = r.user_id;
      const uid =
        uidObj && typeof uidObj === "object"
          ? String(uidObj._id ?? uidObj.id ?? "")
          : String(uidObj ?? "");
      const full_name =
        uidObj && typeof uidObj === "object" && uidObj.full_name
          ? uidObj.full_name
          : r.full_name || "Unknown";
      const d = r.attendance_date ? new Date(r.attendance_date) : new Date();
      const attendance_date = Number.isNaN(d.getTime())
        ? new Date().toISOString().slice(0, 10)
        : d.toISOString().slice(0, 10);
      return {
        user_id: uid,
        full_name,
        attendance_date,
        status: String(r.status || "absent").toLowerCase(),
      };
    })
    .filter((r) => r.user_id);
}

/** Group broadcast notifications that share title/message/type and the same second timestamp. */
function groupSentNotifications(rows: any[]): any[] {
  if (!rows?.length) return [];
  const map = new Map<string, { ids: string[]; sample: any; recipientCount: number; readCount: number }>();
  for (const n of rows) {
    const ts = new Date(n.createdAt || n.created_at).getTime();
    const key = `${n.title}\0${n.message}\0${n.type}\0${Math.floor(ts / 1000)}`;
    const id = String(n._id || n.id);
    if (!map.has(key)) {
      map.set(key, { ids: [], sample: n, recipientCount: 0, readCount: 0 });
    }
    const g = map.get(key)!;
    g.ids.push(id);
    g.recipientCount++;
    if (n.is_read) g.readCount++;
  }
  return Array.from(map.values()).map((g) => ({
    ...g.sample,
    recipientCount: g.recipientCount,
    readCount: g.readCount,
    allRecipientIds: g.ids,
  }));
}

const sidebarItems = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "quizzes", label: "Quizzes", icon: HelpCircle },
  { id: "coupons", label: "Coupons", icon: Tag },
  { id: "reviews", label: "Reviews", icon: Star },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "live-sessions", label: "Live Sessions", icon: Video },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
  { id: "security", label: "Security", icon: ShieldAlert },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "students", label: "Students", icon: Users },
  { id: "users-access", label: "Users & access", icon: UserPlus },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "website", label: "Website content", icon: Globe },
  { id: "settings", label: "Settings", icon: Settings },
];

const demoStats = [
  { label: "Total Revenue", value: "$48,250", icon: DollarSign, change: "+12.5%", color: "bg-green-500/10 text-green-600" },
  { label: "Total Students", value: "1,284", icon: Users, change: "+8.3%", color: "bg-primary/10 text-primary" },
  { label: "Active Courses", value: "10", icon: BookOpen, change: "+2", color: "bg-cyan/10 text-cyan" },
  { label: "Enrollments", value: "3,540", icon: UserCheck, change: "+15.2%", color: "bg-accent/10 text-accent" },
];


const recentEnrollments = [
  { student: "Rahul Patel", course: "Full-Stack Web Development", date: "2 hours ago", amount: "$499" },
  { student: "Sarah Kim", course: "AWS Cloud Practitioner", date: "5 hours ago", amount: "$399" },
  { student: "New Student", course: "Python for Data Science", date: "1 day ago", amount: "$449" },
  { student: "Marcus Johnson", course: "Ethical Hacking", date: "2 days ago", amount: "$549" },
];

function accessExpiryToDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatAccessExpiryLabel(iso: string | null | undefined): string {
  if (!iso) return "Unlimited";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { dateStyle: "medium" });
}

/** Stable Mongo _id string for API paths (handles `$oid`, `id` vs `_id`). */
function mongoUserId(doc: { _id?: unknown; id?: unknown } | null | undefined): string {
  if (!doc) return "";
  const raw = doc._id ?? doc.id;
  if (raw == null) return "";
  if (typeof raw === "string" || typeof raw === "number") return String(raw).trim();
  if (typeof raw === "object" && raw !== null && "$oid" in (raw as object)) {
    return String((raw as { $oid: string }).$oid).trim();
  }
  try {
    return String(raw).trim();
  } catch {
    return "";
  }
}

function isLikelyMongoObjectId(s: string): boolean {
  return /^[a-f0-9]{24}$/i.test(s);
}

function formatDurationShort(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

function formatAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export default function AdminDashboard() {
  const { user, loading, isAdmin, signOut, profile } = useAuth();
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messages, setMessages] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Course form state
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [courseForm, setCourseForm] = useState({
    title: "", slug: "", description: "", long_description: "", category: "general",
    level: "beginner", price: 0, original_price: 0, instructor: "", duration: "",
    image_url: "", lessons: 0, published: false, featured: false,
  });
  const [syllabusList, setSyllabusList] = useState<string[]>([""]);

  // Live sessions state
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [editingSession, setEditingSession] = useState<any>(null);
  const [sessionForm, setSessionForm] = useState({
    title: "", description: "", course_id: "", instructor_name: "",
    session_url: "", scheduled_at: "", duration_minutes: 60,
  });

  // Notification sending state
  const [notifForm, setNotifForm] = useState({ title: "", message: "", type: "info", target: "all" });
  const [notifSending, setNotifSending] = useState(false);
  const [notifSuccess, setNotifSuccess] = useState(false);

  // Attendance state
  const [attCourseId, setAttCourseId] = useState("");
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attEnrolledStudents, setAttEnrolledStudents] = useState<any[]>([]);
  const [attRecords, setAttRecords] = useState<Record<string, string>>({});
  const [attSaving, setAttSaving] = useState(false);
  const [attSaved, setAttSaved] = useState(false);
  const [attHistory, setAttHistory] = useState<any[]>([]);
  const [attViewMode, setAttViewMode] = useState<"mark" | "history" | "calendar">("mark");
  const [attCalendarData, setAttCalendarData] = useState<any[]>([]);
  const [realStudents, setRealStudents] = useState<any[]>([]);
  const [presenceByStudentId, setPresenceByStudentId] = useState<Record<string, any>>({});
  const [presenceWindowMs, setPresenceWindowMs] = useState<number>(90_000);
  
  // Security state
  const [securityViolations, setSecurityViolations] = useState<any[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [unblocking, setUnblocking] = useState<string | null>(null);

  const [accessUsers, setAccessUsers] = useState<any[]>([]);
  const [accessEnrollments, setAccessEnrollments] = useState<any[]>([]);
  const [accessPanelLoading, setAccessPanelLoading] = useState(false);
  const [accessPanelError, setAccessPanelError] = useState<string | null>(null);
  const [createUserForm, setCreateUserForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "student" as "student" | "admin",
    password_expires_at: "" as string,
  });
  const [adminPwdForm, setAdminPwdForm] = useState({ current: "", next: "", confirm: "" });
  const [adminPwdSaving, setAdminPwdSaving] = useState(false);
  const [clearDataOpen, setClearDataOpen] = useState(false);
  const [clearDataPhrase, setClearDataPhrase] = useState("");
  const [clearDataBusy, setClearDataBusy] = useState(false);
  const [pwdRevealId, setPwdRevealId] = useState<string | null>(null);
  const [passwordExpiryDraft, setPasswordExpiryDraft] = useState<Record<string, string>>({});
  const [passwordExpirySavingUid, setPasswordExpirySavingUid] = useState<string | null>(null);
  const [resetCredUser, setResetCredUser] = useState<any | null>(null);
  const [resetCredPwd, setResetCredPwd] = useState("");
  const [resetCredExpiry, setResetCredExpiry] = useState("");
  const [resetCredSaving, setResetCredSaving] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [grantUserId, setGrantUserId] = useState("");
  const [grantCourseId, setGrantCourseId] = useState("");
  const [grantingAccess, setGrantingAccess] = useState(false);
  const [removingEnrollId, setRemovingEnrollId] = useState<string | null>(null);
  const [roleUpdatingId, setRoleUpdatingId] = useState<string | null>(null);
  const [accessDateDraft, setAccessDateDraft] = useState<Record<string, string>>({});
  const [accessSavingUid, setAccessSavingUid] = useState<string | null>(null);
  const [adminEditUser, setAdminEditUser] = useState<any | null>(null);
  const [adminEditForm, setAdminEditForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    avatar_url: "",
  });
  const [adminEditSaving, setAdminEditSaving] = useState(false);
  const [clearBrowserUid, setClearBrowserUid] = useState<string | null>(null);

  // Sent notifications state
  const [sentNotifications, setSentNotifications] = useState<any[]>([]);
  const [notifLoading, setNotifLoading] = useState(false);

  const [siteSettings, setSiteSettings] = useState({
    site_name: "",
    contact_email: "",
    phone: "",
    logo_url: "",
    favicon_url: "",
    address: "",
    office_hours: "",
    whatsapp_phone: "",
    whatsapp_prefill_message: "",
    chat_welcome_message: "",
    whatsapp_group_invite_url: "",
    site_theme: "system" as "system" | "light" | "dark",
    font_heading: "",
    font_body: "",
    color_primary_hex: "",
    color_accent_hex: "",
    hide_chat_bar: false,
    hide_home_offers: false,
    hide_home_testimonials: false,
    hide_nav_services: false,
    hide_nav_about: false,
    hide_about_team: false,
  });
  const [siteSettingsSaving, setSiteSettingsSaving] = useState(false);
  const [waBroadcastDraft, setWaBroadcastDraft] = useState("");

  // Certificates state
  const [certificates, setCertificates] = useState<any[]>([]);
  const [certLoading, setCertLoading] = useState(false);

  // Lesson management state
  const [managingCourseLessons, setManagingCourseLessons] = useState<string | null>(null);
  const [courseLessonsList, setCourseLessonsList] = useState<any[]>([]);
  const [lessonForm, setLessonForm] = useState({
    title: "",
    video_url: "",
    notes_pdf_url: "",
    duration: "",
    content: "",
    description: "",
    is_free: false,
  });
  const [editingLesson, setEditingLesson] = useState<any>(null);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [lessonVideoUploading, setLessonVideoUploading] = useState(false);
  const [lessonPdfUploading, setLessonPdfUploading] = useState(false);

  useEffect(() => {
    if (user && isAdmin) {
      fetchCourses();
      fetchMessages();
      fetchLiveSessions();
      fetchRealStudents();
      fetchSecurityData();
      fetchSentNotifications();
      fetchCertificates();
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (activeSection !== "users-access" || !user || !isAdmin) return;
    loadUsersAccessPanel();
  }, [activeSection, user, isAdmin]);

  useEffect(() => {
    if (activeSection !== "settings" || !user || !isAdmin) return;
    (async () => {
      try {
        const s = await cmsApi.getSiteSettings();
        setSiteSettings({
          site_name: s.site_name ?? "",
          contact_email: s.contact_email ?? "",
          phone: s.phone ?? "",
          logo_url: s.logo_url ?? "",
          favicon_url: s.favicon_url ?? "",
          address: s.address ?? "",
          office_hours: s.office_hours ?? "",
          whatsapp_phone: typeof s.whatsapp_phone === "string" ? s.whatsapp_phone : "",
          whatsapp_prefill_message: typeof s.whatsapp_prefill_message === "string" ? s.whatsapp_prefill_message : "",
          chat_welcome_message: typeof s.chat_welcome_message === "string" ? s.chat_welcome_message : "",
          whatsapp_group_invite_url: typeof s.whatsapp_group_invite_url === "string" ? s.whatsapp_group_invite_url : "",
          site_theme: s.site_theme === "light" || s.site_theme === "dark" || s.site_theme === "system" ? s.site_theme : "system",
          font_heading: typeof s.font_heading === "string" ? s.font_heading : "",
          font_body: typeof s.font_body === "string" ? s.font_body : "",
          color_primary_hex: typeof s.color_primary_hex === "string" ? s.color_primary_hex : "",
          color_accent_hex: typeof s.color_accent_hex === "string" ? s.color_accent_hex : "",
          hide_chat_bar: Boolean(s.hide_chat_bar),
          hide_home_offers: Boolean(s.hide_home_offers),
          hide_home_testimonials: Boolean(s.hide_home_testimonials),
          hide_nav_services: Boolean(s.hide_nav_services),
          hide_nav_about: Boolean(s.hide_nav_about),
          hide_about_team: Boolean(s.hide_about_team),
        });
      } catch (e) {
        console.error(e);
        toast({
          title: "Could not load site settings",
          description: e instanceof Error ? e.message : "Check API URL and login.",
          variant: "destructive",
        });
        setSiteSettings({
          site_name: CMS_FALLBACK_SITE.site_name,
          contact_email: CMS_FALLBACK_SITE.contact_email,
          phone: CMS_FALLBACK_SITE.phone,
          logo_url: CMS_FALLBACK_SITE.logo_url,
          favicon_url: CMS_FALLBACK_SITE.favicon_url,
          address: CMS_FALLBACK_SITE.address,
          office_hours: CMS_FALLBACK_SITE.office_hours,
          whatsapp_phone: "",
          whatsapp_prefill_message: "",
          chat_welcome_message: "",
          whatsapp_group_invite_url: "",
          site_theme: "system",
          font_heading: "",
          font_body: "",
          color_primary_hex: "",
          color_accent_hex: "",
          hide_chat_bar: false,
          hide_home_offers: false,
          hide_home_testimonials: false,
          hide_nav_services: false,
          hide_nav_about: false,
          hide_about_team: false,
        });
      }
    })();
  }, [activeSection, user, isAdmin]);

  /** Refresh users, enrollments, security (after mutations). Does not reload course list. */
  async function refreshAccessPanelData() {
    const [usersResult, enrollResult] = await Promise.allSettled([
      usersApi.getAll(),
      enrollmentsApi.getAll(),
    ]);
    const u = usersResult.status === "fulfilled" && Array.isArray(usersResult.value) ? usersResult.value : [];
    const en = enrollResult.status === "fulfilled" && Array.isArray(enrollResult.value) ? enrollResult.value : [];
    setAccessUsers(u);
    setAccessEnrollments(en);
    const parts: string[] = [];
    if (usersResult.status === "rejected") {
      const r = usersResult.reason;
      parts.push(`Users (${r instanceof Error ? r.message : String(r)})`);
    }
    if (enrollResult.status === "rejected") {
      const r = enrollResult.reason;
      parts.push(`Enrollments (${r instanceof Error ? r.message : String(r)})`);
    }
    if (parts.length) {
      const msg = parts.join(" · ");
      setAccessPanelError(msg);
      toast({ title: "Could not refresh data", description: msg, variant: "destructive" });
    } else {
      setAccessPanelError(null);
    }
    await fetchSecurityData();
  }

  async function saveUserLoginPasswordExpiry(uid: string, isoDateOrNull: string | null) {
    setPasswordExpirySavingUid(uid);
    try {
      await usersApi.setLoginCredentials(uid, { password_expires_at: isoDateOrNull });
      setPasswordExpiryDraft((d) => {
        const next = { ...d };
        delete next[uid];
        return next;
      });
      toast({ title: "Login password expiry saved" });
      await refreshAccessPanelData();
    } catch (e) {
      const extra = e instanceof ApiRequestError && e.status ? ` (HTTP ${e.status})` : "";
      toast({
        title: "Could not save expiry",
        description: (e instanceof Error ? e.message : "Request failed") + extra,
        variant: "destructive",
      });
    }
    setPasswordExpirySavingUid(null);
  }

  async function submitAdminPasswordChange() {
    if (adminPwdForm.next.length < 6) {
      toast({ title: "Too short", description: "Use at least 6 characters.", variant: "destructive" });
      return;
    }
    if (adminPwdForm.next !== adminPwdForm.confirm) {
      toast({ title: "Mismatch", description: "New password and confirmation do not match.", variant: "destructive" });
      return;
    }
    setAdminPwdSaving(true);
    try {
      await authApi.changePassword({
        currentPassword: adminPwdForm.current,
        newPassword: adminPwdForm.next,
      });
      setAdminPwdForm({ current: "", next: "", confirm: "" });
      toast({ title: "Admin password updated" });
    } catch (e) {
      toast({
        title: "Could not update password",
        description: e instanceof Error ? e.message : "",
        variant: "destructive",
      });
    }
    setAdminPwdSaving(false);
  }

  const CLEAR_ALL_PHRASE = "DELETE ALL DATA";

  async function submitClearAllData() {
    if (clearDataPhrase.trim() !== CLEAR_ALL_PHRASE) {
      toast({
        title: "Phrase does not match",
        description: `Type exactly: ${CLEAR_ALL_PHRASE}`,
        variant: "destructive",
      });
      return;
    }
    setClearDataBusy(true);
    try {
      await adminMaintenanceApi.clearAllData(clearDataPhrase.trim());
      toast({
        title: "Data cleared",
        description: "Admin accounts and site settings were preserved. Reloading…",
      });
      setClearDataOpen(false);
      setClearDataPhrase("");
      window.setTimeout(() => window.location.reload(), 600);
    } catch (e) {
      const msg =
        e instanceof ApiRequestError ? e.message : e instanceof Error ? e.message : "Request failed";
      toast({ title: "Clear failed", description: msg, variant: "destructive" });
    } finally {
      setClearDataBusy(false);
    }
  }

  async function submitResetUserCredentials() {
    if (!resetCredUser) return;
    const pwd = resetCredPwd.trim();
    if (!pwd || pwd.length < 8) {
      toast({ title: "Password required", description: "At least 8 characters (no leading/trailing spaces).", variant: "destructive" });
      return;
    }
    const uid = mongoUserId(resetCredUser);
    if (!uid || !isLikelyMongoObjectId(uid)) {
      toast({
        title: "Invalid user id",
        description: "Refresh the page, then open Users & access again.",
        variant: "destructive",
      });
      return;
    }
    setResetCredSaving(true);
    try {
      const body: { password: string; password_expires_at?: string | null } = { password: pwd };
      const role = String(resetCredUser.role || "").toLowerCase();
      if (role === "student" && resetCredExpiry.trim()) {
        body.password_expires_at = resetCredExpiry.trim();
      }
      await usersApi.setLoginCredentials(uid, body);
      toast({ title: "Password reset", description: "Stored password is visible in the table for your records." });
      setResetCredUser(null);
      setResetCredPwd("");
      setResetCredExpiry("");
      await refreshAccessPanelData();
    } catch (e) {
      const extra = e instanceof ApiRequestError && e.status ? ` (HTTP ${e.status})` : "";
      toast({
        title: "Reset failed",
        description: (e instanceof Error ? e.message : "Request failed") + extra,
        variant: "destructive",
      });
    }
    setResetCredSaving(false);
  }

  /** Initial load + Refresh button: courses first so Grant dropdowns populate. */
  async function loadUsersAccessPanel() {
    setAccessPanelLoading(true);
    setAccessPanelError(null);
    try {
      await fetchCourses();
      const [usersResult, enrollResult] = await Promise.allSettled([
        usersApi.getAll(),
        enrollmentsApi.getAll(),
      ]);
      const u = usersResult.status === "fulfilled" && Array.isArray(usersResult.value) ? usersResult.value : [];
      const en = enrollResult.status === "fulfilled" && Array.isArray(enrollResult.value) ? enrollResult.value : [];
      setAccessUsers(u);
      setAccessEnrollments(en);

      const parts: string[] = [];
      if (usersResult.status === "rejected") {
        const r = usersResult.reason;
        const m = r instanceof Error ? r.message : String(r);
        parts.push(`GET /users: ${m}`);
      }
      if (enrollResult.status === "rejected") {
        const r = enrollResult.reason;
        const m = r instanceof Error ? r.message : String(r);
        parts.push(`GET /enrollments/all: ${m}`);
      }
      if (parts.length) {
        let msg = parts.join(" | ");
        const any404 =
          (usersResult.status === "rejected" && usersResult.reason instanceof ApiRequestError && usersResult.reason.status === 404) ||
          (enrollResult.status === "rejected" && enrollResult.reason instanceof ApiRequestError && enrollResult.reason.status === 404);
        if (any404) {
          msg +=
            " — Local dev: leave VITE_API_URL unset (or remove localhost:5000) so the app uses /api and Vite proxies to the backend. Production: set VITE_API_URL to your API base ending in /api, or serve /api from the same host.";
        }
        setAccessPanelError(msg);
        toast({ title: "Could not load Users & access", description: msg, variant: "destructive" });
      }

      await fetchSecurityData();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load";
      setAccessPanelError(msg);
      toast({ title: "Could not load Users & access", description: msg, variant: "destructive" });
    } finally {
      setAccessPanelLoading(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!createUserForm.full_name?.trim() || !createUserForm.email?.trim() || !createUserForm.password) {
      toast({ title: "Name, email, and password are required", variant: "destructive" });
      return;
    }
    if (createUserForm.password.length < 8) {
      toast({ title: "Password too short", description: "Use at least 8 characters.", variant: "destructive" });
      return;
    }
    setCreatingUser(true);
    try {
      const payload: Parameters<typeof usersApi.create>[0] = {
        full_name: createUserForm.full_name.trim(),
        email: createUserForm.email.trim(),
        password: createUserForm.password,
        role: createUserForm.role,
      };
      if (createUserForm.role === "student" && createUserForm.password_expires_at?.trim()) {
        payload.password_expires_at = createUserForm.password_expires_at.trim();
      }
      await usersApi.create(payload);
      toast({ title: "User created", description: "They can sign in with the email and password you set." });
      setCreateUserForm({ full_name: "", email: "", password: "", role: "student", password_expires_at: "" });
      await fetchRealStudents();
      await refreshAccessPanelData();
    } catch (err) {
      toast({
        title: "Could not create user",
        description: err instanceof Error ? err.message : "Error",
        variant: "destructive",
      });
    }
    setCreatingUser(false);
  }

  async function handleGrantCourseAccess() {
    if (!grantUserId || !grantCourseId) {
      toast({ title: "Select a student and a course", variant: "destructive" });
      return;
    }
    setGrantingAccess(true);
    try {
      await enrollmentsApi.adminEnroll({ user_id: grantUserId, course_id: grantCourseId });
      toast({ title: "Manual enrollment done", description: "Student can open the course from their dashboard." });
      setGrantCourseId("");
      await fetchRealStudents();
      await refreshAccessPanelData();
    } catch (err) {
      toast({
        title: "Could not enroll",
        description: err instanceof Error ? err.message : "Error",
        variant: "destructive",
      });
    }
    setGrantingAccess(false);
  }

  async function handleRemoveEnrollment(enrollmentId: string) {
    if (!confirm("Remove this user's access to this course?")) return;
    setRemovingEnrollId(enrollmentId);
    try {
      await enrollmentsApi.adminRemove(enrollmentId);
      toast({ title: "Course access removed" });
      await fetchRealStudents();
      await refreshAccessPanelData();
    } catch (err) {
      toast({
        title: "Could not remove access",
        description: err instanceof Error ? err.message : "Error",
        variant: "destructive",
      });
    }
    setRemovingEnrollId(null);
  }

  async function handleRoleChange(userId: string, role: "student" | "admin") {
    if (String(userId) === String(user?.id)) {
      toast({ title: "You cannot change your own role from here", variant: "destructive" });
      return;
    }
    setRoleUpdatingId(userId);
    try {
      await usersApi.changeRole(userId, role);
      toast({ title: "Role updated" });
      await refreshAccessPanelData();
      await fetchRealStudents();
    } catch (err) {
      toast({
        title: "Role update failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "destructive",
      });
    }
    setRoleUpdatingId(null);
  }

  // Fetch enrolled students / history when attendance course or date changes
  useEffect(() => {
    if (attCourseId === "all") {
      setAttViewMode((prev) => (prev === "mark" ? "history" : prev));
      fetchAllAttendanceHistory();
    } else if (attCourseId) {
      fetchAttendanceStudents();
      fetchAttendanceHistory();
    }
  }, [attCourseId, attDate]);

  useEffect(() => {
    if (attViewMode !== "calendar") return;
    if (attCourseId === "all") fetchAllAttendanceCalendar();
    else if (attCourseId) fetchAttendanceCalendar();
  }, [attViewMode, attCourseId]);

  async function fetchCourses() {
    try {
      const data = await coursesApi.getAllAdmin();
      setCourses((data || []).map((c: any) => ({ ...c, id: String(c._id || c.id) })));
    } catch(err) { console.error(err); }
  }

  async function fetchCertificates() {
    setCertLoading(true);
    try {
      const data = await certificatesApi.getAll();
      setCertificates(data);
    } catch(err) { console.error(err); }
    setCertLoading(false);
  }
  async function fetchMessages() {
    try {
      const data = await contactApi.getAll();
      setMessages(data);
    } catch (err) { console.error(err); }
  }

  async function fetchRealStudents() {
    try {
      const data = await usersApi.getAll("role=student");
      const students = data.map((p: any) => ({
        id: mongoUserId(p) || "",
        name: p.full_name || p.name || "Unknown",
        email: p.email,
        avatar_url: p.avatar_url || "",
        phone: p.phone || "",
        access_expires_at: p.access_expires_at || null,
        courses: typeof p.enrollment_count === "number" ? p.enrollment_count : p.enrollments?.length ?? 0,
        joinedAt: new Date(p.createdAt || p.created_at || Date.now()).toLocaleDateString("en-IN", { dateStyle: "medium" }),
        status: (p as any).is_active ? "active" : "registered",
        is_blocked: Boolean(p.is_blocked),
        block_reason: p.block_reason || "",
      }));
      setRealStudents(students);
    } catch(err) { console.error(err); }
  }

  async function fetchPresenceAdminStatuses() {
    try {
      const { students, window_ms } = await presenceApi.getAllStatusesAdmin();
      const map: Record<string, any> = {};
      for (const s of students || []) {
        const id = String(s.user_id || s._id || s.id || "").trim();
        if (!id) continue;
        map[id] = s;
      }
      setPresenceByStudentId(map);
      if (typeof window_ms === "number" && window_ms > 0) setPresenceWindowMs(window_ms);
    } catch {
      // ignore: presence is non-critical
    }
  }

  useEffect(() => {
    if (!user || !isAdmin) return;
    if (activeSection !== "students" && activeSection !== "overview") return;
    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      await fetchPresenceAdminStatuses();
    };
    tick();
    const interval = setInterval(tick, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user, isAdmin, activeSection]);

  // ========= SECURITY =========
  async function fetchSecurityData() {
    try {
      const [violations, blocked] = await Promise.all([
        securityApi.getViolations(),
        securityApi.getBlockedUsers(),
      ]);
      setSecurityViolations(violations || []);
      setBlockedUsers(blocked || []);
    } catch(err) { console.error(err); }
  }

  function openAdminEditUser(u: any) {
    setAdminEditUser(u);
    setAdminEditForm({
      full_name: u.full_name || "",
      email: u.email || "",
      phone: u.phone || "",
      avatar_url: u.avatar_url || "",
    });
  }

  async function saveAdminEditProfile() {
    if (!adminEditUser) return;
    const uid = mongoUserId(adminEditUser);
    setAdminEditSaving(true);
    try {
      await usersApi.updateProfileAdmin(uid, {
        full_name: adminEditForm.full_name.trim(),
        email: adminEditForm.email.trim().toLowerCase(),
        phone: adminEditForm.phone.trim(),
        avatar_url: adminEditForm.avatar_url.trim(),
      });
      toast({ title: "Profile updated" });
      setAdminEditUser(null);
      await refreshAccessPanelData();
      await fetchRealStudents();
    } catch (e) {
      toast({
        title: "Update failed",
        description: e instanceof Error ? e.message : "Request failed",
        variant: "destructive",
      });
    }
    setAdminEditSaving(false);
  }

  async function clearStudentBrowserLock(userId: string) {
    if (!confirm("Clear browser lock? The student can sign in once from a new browser to bind it again.")) return;
    setClearBrowserUid(userId);
    try {
      await usersApi.clearBrowserLock(userId);
      toast({ title: "Browser lock cleared" });
      await refreshAccessPanelData();
      await fetchRealStudents();
    } catch (e) {
      toast({
        title: "Failed",
        description: e instanceof Error ? e.message : "Request failed",
        variant: "destructive",
      });
    }
    setClearBrowserUid(null);
  }

  async function saveUserAccessExpiry(userId: string, dateStr: string | null) {
    setAccessSavingUid(userId);
    try {
      await usersApi.setAccessExpiry(userId, { access_expires_at: dateStr });
      toast({ title: "Panel access updated", description: dateStr ? `Until ${formatAccessExpiryLabel(dateStr)}` : "Unlimited access" });
      setAccessDateDraft((d) => {
        const next = { ...d };
        delete next[userId];
        return next;
      });
      await refreshAccessPanelData();
      await fetchRealStudents();
    } catch (err) {
      toast({
        title: "Could not update access",
        description: err instanceof Error ? err.message : "Request failed",
        variant: "destructive",
      });
    }
    setAccessSavingUid(null);
  }

  async function unblockUser(userId: string) {
    setUnblocking(userId);
    try {
      await usersApi.unblock(userId);
      toast({ title: "User unblocked" });
      await refreshAccessPanelData();
      await fetchRealStudents();
    } catch (err) {
      console.error(err);
      toast({
        title: "Unblock failed",
        description: err instanceof Error ? err.message : "Request failed",
        variant: "destructive",
      });
    }
    setUnblocking(null);
  }

  async function blockUser(userId: string, reason: string) {
    try {
      await usersApi.block(userId, reason);
      await refreshAccessPanelData();
      await fetchRealStudents();
    } catch (err) { console.error(err); }
  }

  async function deleteViolation(id: string) {
    try {
      await securityApi.deleteViolation(id);
      setSecurityViolations((prev) =>
        prev.filter((v) => String(v._id || v.id) !== String(id))
      );
    } catch (err) { console.error(err); }
  }

  async function clearAllViolations() {
    if (!confirm("Are you sure you want to delete ALL violation records?")) return;
    try {
      await securityApi.clearViolations();
      setSecurityViolations([]);
    } catch(err) { console.error(err); }
  }

  async function deleteAttendance(id: string) {
    if (!confirm("Delete this attendance record?")) return;
    try {
      await attendanceApi.delete(id);
      if (attCourseId === "all") {
        fetchAllAttendanceHistory();
        if (attViewMode === "calendar") fetchAllAttendanceCalendar();
      } else if (attCourseId) {
        fetchAttendanceHistory();
        if (attViewMode === "calendar") fetchAttendanceCalendar();
      }
    } catch(err) { console.error(err); }
  }

  async function clearAllAttendance() {
    if (!attCourseId || attCourseId === "all") {
      toast({
        title: "Select one course",
        description: "Clear-all is only available for a single course to avoid wiping every course by mistake.",
        variant: "destructive",
      });
      return;
    }
    if (!confirm("Delete ALL attendance records for this course only? This cannot be undone.")) return;
    try {
      await attendanceApi.clearAll(attCourseId);
      setAttHistory([]);
      setAttCalendarData([]);
      fetchAttendanceHistory();
      if (attViewMode === "calendar") fetchAttendanceCalendar();
      toast({ title: "Attendance cleared", description: "All records for this course were removed." });
    } catch (err) {
      console.error(err);
      toast({
        title: "Could not clear attendance",
        description: err instanceof Error ? err.message : "Request failed",
        variant: "destructive",
      });
    }
  }

  function resetCourseForm() {
    setShowCourseForm(false);
    setEditingCourse(null);
    setCourseForm({
      title: "", slug: "", description: "", long_description: "", category: "general",
      level: "beginner", price: 0, original_price: 0, instructor: "", duration: "",
      image_url: "", lessons: 0, published: false, featured: false,
    });
    setSyllabusList([""]);
  }

  function editCourse(course: any) {
    setEditingCourse(course);
    setCourseForm({
      title: course.title || "", slug: course.slug || "", description: course.description || "",
      long_description: course.long_description || "", category: course.category || "general",
      level: course.level || "beginner", price: course.price || 0, original_price: course.original_price || 0,
      instructor: course.instructor || "", duration: course.duration || "",
      image_url: course.image_url || "", lessons: course.lessons || 0,
      published: course.published ?? false, featured: course.featured ?? false,
    });
    const syl = Array.isArray(course.syllabus) ? course.syllabus.map((s: any) => (typeof s === "string" ? s : s?.title || "")) : [];
    setSyllabusList(syl.length > 0 ? syl : [""]);
    setShowCourseForm(true);
  }

  async function saveCourse() {
    if (!courseForm.title || !courseForm.slug) return;
    const filteredSyllabus = syllabusList.filter(s => s.trim() !== "");
    const payload = {
      title: courseForm.title, slug: courseForm.slug, description: courseForm.description,
      long_description: courseForm.long_description, category: courseForm.category,
      level: courseForm.level, price: courseForm.price, original_price: courseForm.original_price,
      instructor: courseForm.instructor, duration: courseForm.duration,
      image_url: courseForm.image_url, lessons: courseForm.lessons,
      published: courseForm.published, featured: courseForm.featured,
      syllabus: filteredSyllabus,
    };
    if (editingCourse) {
      await coursesApi.update(editingCourse.id, payload);
    } else {
      await coursesApi.create(payload);
    }
    resetCourseForm();
    fetchCourses();
  }

  async function deleteCourse(id: string) {
    if (!confirm("Delete this course? This will also delete all related enrollments, lessons, and attendance.")) return;
    try {
      await coursesApi.delete(id);
    } catch(err) { console.error(err); }
    fetchCourses();
  }

  async function togglePublish(course: any) {
    try {
      await coursesApi.update(course.id, { published: !course.published });
      fetchCourses();
    } catch(err) { console.error(err); }
  }

  async function fetchLiveSessions() {
    try {
      const data = await liveSessionsApi.getAll();
      const rows = Array.isArray(data) ? data : [];
      setLiveSessions(
        rows.map((s: any) => ({
          ...s,
          id: String(s._id || s.id || ""),
        }))
      );
    } catch (err) {
      console.error(err);
    }
  }

  async function toggleMessageRead(id: string, currentlyRead: boolean) {
    try {
      await contactApi.markRead(id, !currentlyRead);
      fetchMessages();
    } catch (err) { console.error(err); }
  }

  async function deleteContactMessage(id: string) {
    if (!confirm("Delete this message permanently?")) return;
    try {
      await contactApi.delete(id);
      fetchMessages();
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Delete failed");
    }
  }

  // ========= ATTENDANCE FUNCTIONS =========
  async function fetchAttendanceStudents() {
    if (!attCourseId) return;
    try {
      const students = await attendanceApi.getStudents(attCourseId, attDate);
      setAttEnrolledStudents(students);
      const records: Record<string, string> = {};
      students.forEach((s: any) => {
        const uid = String(s.user_id?._id ?? s.user_id);
        records[uid] = s.status || "absent";
      });
      setAttRecords(records);
    } catch(err) { console.error(err); }
  }

  async function fetchAttendanceHistory() {
    if (!attCourseId) return;
    try {
      const data = await attendanceApi.getHistory(attCourseId);
      setAttHistory(data);
    } catch(err) { console.error(err); }
  }

  async function fetchAttendanceCalendar() {
    if (!attCourseId) return;
    try {
      const raw = await attendanceApi.getAll(`course_id=${encodeURIComponent(attCourseId)}`);
      setAttCalendarData(normalizeAttendanceCalendarRows(raw));
    } catch(err) { console.error(err); }
  }

  async function fetchAllAttendanceHistory() {
    try {
      const data = await attendanceApi.getAll();
      setAttHistory(data);
    } catch(err) { console.error(err); }
  }

  async function fetchAllAttendanceCalendar() {
    try {
      const raw = await attendanceApi.getAll();
      setAttCalendarData(normalizeAttendanceCalendarRows(raw));
    } catch(err) { console.error(err); }
  }

  async function saveAttendance() {
    if (!attCourseId || !user) return;
    setAttSaving(true);

    const records = Object.entries(attRecords).map(([userId, status]) => ({
      user_id: userId,
      course_id: attCourseId,
      attendance_date: attDate,
      status,
    }));

    try {
      await attendanceApi.saveBatch(records);
      setAttSaved(true);
      setTimeout(() => setAttSaved(false), 3000);
      fetchAttendanceHistory();
      if (attViewMode === "calendar") fetchAttendanceCalendar();
    } catch (err) { console.error(err); }
    setAttSaving(false);
  }

  function markAll(status: string) {
    const updated: Record<string, string> = {};
    attEnrolledStudents.forEach((s: any) => {
      updated[String(s.user_id?._id ?? s.user_id)] = status;
    });
    setAttRecords(updated);
  }

  // ========= LIVE SESSION CRUD =========
  async function saveSession() {
    if (!sessionForm.title || !sessionForm.scheduled_at || !sessionForm.course_id) return;
    
    const payload = {
      title: sessionForm.title,
      description: sessionForm.description,
      course_id: sessionForm.course_id,
      instructor_name: sessionForm.instructor_name,
      session_url: sessionForm.session_url,
      scheduled_at: sessionForm.scheduled_at,
      duration_minutes: sessionForm.duration_minutes,
    };

    if (editingSession) {
      const sid = String(editingSession._id || editingSession.id || "");
      if (!sid) {
        toast({ title: "Cannot update", description: "Missing session id.", variant: "destructive" });
        return;
      }
      await liveSessionsApi.update(sid, payload);
    } else {
      await liveSessionsApi.create(payload);
    }

    await sendSessionNotification(payload);
    resetSessionForm();
    fetchLiveSessions();
  }

  async function sendSessionNotification(session: any) {
    const allEnrollments = await enrollmentsApi.getAll();
    const enrollments = allEnrollments.filter((e: any) => String(e.course_id?._id || e.course_id) === String(session.course_id));

    if (!enrollments || enrollments.length === 0) return;

    const courseName = courses.find(c => c.id === session.course_id)?.title || "Course";
    const scheduledDate = new Date(session.scheduled_at).toLocaleString("en-IN", {
      dateStyle: "medium", timeStyle: "short"
    });

    await Promise.all(
      enrollments.map((e: any) =>
        notificationsApi.create({
          user_id: e.user_id?._id || e.user_id,
          title: `🔴 Live Session: ${session.title}`,
          message: `Live class for "${courseName}" scheduled on ${scheduledDate}. Duration: ${session.duration_minutes} min. Don't miss it!`,
          type: "live",
        })
      )
    );
  }

  async function deleteSession(id: string) {
    if (!id || !confirm("Delete this live session?")) return;
    try {
      await liveSessionsApi.delete(id);
      toast({ title: "Session deleted" });
      fetchLiveSessions();
    } catch (e) {
      toast({
        title: "Delete failed",
        description: e instanceof Error ? e.message : "Could not delete session",
        variant: "destructive",
      });
    }
  }

  function editSession(session: any) {
    setEditingSession({ ...session, id: String(session._id || session.id || "") });
    const cid = session.course_id;
    const courseIdStr =
      cid && typeof cid === "object" && cid !== null && "_id" in cid
        ? String((cid as { _id?: string })._id)
        : String(cid ?? "");
    setSessionForm({
      title: session.title,
      description: session.description || "",
      course_id: courseIdStr,
      instructor_name: session.instructor_name || "",
      session_url: session.session_url || "",
      scheduled_at: session.scheduled_at ? new Date(session.scheduled_at).toISOString().slice(0, 16) : "",
      duration_minutes: session.duration_minutes || 60,
    });
    setShowSessionForm(true);
  }

  function resetSessionForm() {
    setShowSessionForm(false);
    setEditingSession(null);
    setSessionForm({ title: "", description: "", course_id: "", instructor_name: "", session_url: "", scheduled_at: "", duration_minutes: 60 });
  }

  // Send notification
  async function sendNotification() {
    if (!notifForm.title || !notifForm.message) return;
    setNotifSending(true);

    try {
      await notificationsApi.create({
        title: notifForm.title,
        message: notifForm.message,
        type: notifForm.type,
        target: notifForm.target
      });
      setNotifSuccess(true);
      setNotifForm({ title: "", message: "", type: "info", target: "all" });
      setTimeout(() => setNotifSuccess(false), 3000);
      fetchSentNotifications();
    } catch (err) { console.error(err); }

    setNotifSending(false);
  }

  async function fetchSentNotifications() {
    setNotifLoading(true);
    try {
      const data = await notificationsApi.getSent();
      setSentNotifications(groupSentNotifications(data || []));
    } catch(err) { console.error(err); }
    setNotifLoading(false);
  }

  async function saveSiteSettings() {
    setSiteSettingsSaving(true);
    try {
      await cmsApi.updateSiteSettings(siteSettings);
      toast({ title: "Saved", description: "Site settings updated." });
      window.dispatchEvent(new Event(SITE_SETTINGS_UPDATED_EVENT));
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Could not save settings",
        variant: "destructive",
      });
    }
    setSiteSettingsSaving(false);
  }

  async function deleteNotificationBatch(ids: string[]) {
    if (ids.length === 0) return;
    if (!confirm(`Delete this notification for ${ids.length} recipient(s)? This cannot be undone.`)) return;
    try {
      await notificationsApi.deleteBatch(ids);
      fetchSentNotifications();
    } catch (err) {
      console.error(err);
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete notifications",
        variant: "destructive",
      });
    }
  }

  const unreadMessages = messages.filter(m => !m.read).length;

  return (
    <>
      <Seo title="Admin" path="/admin" noindex />
      <div className="min-h-screen bg-muted/30 flex pt-16">
      {/* Sidebar */}
      <aside className={`fixed left-0 top-16 bottom-0 z-30 bg-card border-r border-border transition-all duration-300 ${sidebarOpen ? "w-64" : "w-16"}`}>
        <div className="flex flex-col h-full py-6">
          <div className="px-4 mb-6">
            {sidebarOpen && (
              <div className="flex items-center gap-3">
                <UserAvatar src={profile?.avatar_url} name={profile?.full_name} className="h-10 w-10 shrink-0" />
                <div className="min-w-0">
                  <p className="font-heading text-sm font-semibold text-foreground">Admin Panel</p>
                  <p className="font-sans text-xs text-muted-foreground truncate">{profile?.full_name || "Admin"}</p>
                </div>
              </div>
            )}
          </div>
          <nav className="flex-1 space-y-1 px-2 overflow-y-auto">
            {sidebarItems.map(item => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-sans transition-all ${
                  activeSection === item.id
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <item.icon size={18} />
                {sidebarOpen && <span>{item.label}</span>}
                {sidebarOpen && item.id === "messages" && unreadMessages > 0 && (
                  <span className="ml-auto bg-accent text-accent-foreground text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">{unreadMessages}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="px-2 space-y-1">
            <Link to="/dashboard" className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-all">
              <Eye size={18} />{sidebarOpen && <span>Student View</span>}
            </Link>
            <button onClick={signOut} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-destructive hover:bg-destructive/10 transition-all">
              <LogOut size={18} />{sidebarOpen && <span>Sign Out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className={`flex-1 transition-all duration-300 ${sidebarOpen ? "ml-64" : "ml-16"}`}>
        <div className="p-6 md:p-8">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="mb-4 text-muted-foreground hover:text-foreground transition-colors">
            <ChevronRight size={20} className={`transition-transform ${sidebarOpen ? "rotate-180" : ""}`} />
          </button>

          {/* Overview */}
          {activeSection === "overview" && (
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6">Dashboard Overview</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {demoStats.map((stat, i) => (
                  <div key={i} className="bg-card rounded-xl p-5 border border-border shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.color}`}>
                        <stat.icon size={20} />
                      </div>
                      <span className="font-sans text-xs font-semibold text-green-600 bg-green-500/10 px-2 py-0.5 rounded-full">{stat.change}</span>
                    </div>
                    <p className="font-heading text-2xl font-bold text-foreground">{stat.value}</p>
                    <p className="font-sans text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="bg-card rounded-xl border border-border p-6 mb-6">
                <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Recent Enrollments</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left pb-3">Student</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left pb-3">Course</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left pb-3">Date</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-right pb-3">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentEnrollments.map((e, i) => (
                        <tr key={i} className="border-b border-border/50 last:border-0">
                          <td className="font-sans text-sm text-foreground py-3">{e.student}</td>
                          <td className="font-sans text-sm text-muted-foreground py-3">{e.course}</td>
                          <td className="font-sans text-xs text-muted-foreground py-3">{e.date}</td>
                          <td className="font-sans text-sm font-semibold text-foreground py-3 text-right">{e.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <TrendingUp size={18} className="text-primary" /> Revenue Trend
                  </h3>
                  <div className="h-48 flex items-end gap-2">
                    {[30, 45, 60, 35, 70, 55, 80, 65, 90, 75, 85, 95].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full bg-primary/20 rounded-t-sm overflow-hidden" style={{ height: `${h}%` }}>
                          <div className="w-full h-full bg-primary/60 rounded-t-sm" />
                        </div>
                        <span className="text-[9px] text-muted-foreground">{["J","F","M","A","M","J","J","A","S","O","N","D"][i]}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <BarChart3 size={18} className="text-cyan" /> Popular Categories
                  </h3>
                  <div className="space-y-4">
                    {[
                      { name: "Web Development", pct: 40, color: "bg-primary" },
                      { name: "Cloud & DevOps", pct: 25, color: "bg-cyan" },
                      { name: "Data Science", pct: 20, color: "bg-accent" },
                      { name: "Cybersecurity", pct: 15, color: "bg-green-500" },
                    ].map((cat, i) => (
                      <div key={i}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-foreground font-sans">{cat.name}</span>
                          <span className="text-muted-foreground font-sans">{cat.pct}%</span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full ${cat.color} rounded-full transition-all`} style={{ width: `${cat.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Analytics */}
          {activeSection === "analytics" && <AnalyticsDashboard />}

          {/* Courses */}
          {activeSection === "courses" && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h1 className="font-heading text-2xl font-bold text-foreground">Manage Courses</h1>
                <button onClick={() => { resetCourseForm(); setShowCourseForm(true); }} className="btn-accent flex items-center gap-2 text-sm"><Plus size={16} /> Add Course</button>
              </div>

              {/* Course Create/Edit Form */}
              {showCourseForm && (
                <div className="bg-card rounded-xl border border-border p-6 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      {editingCourse ? "Edit Course" : "Create New Course"}
                    </h3>
                    <button onClick={resetCourseForm} className="p-1 hover:bg-muted rounded-lg"><X size={16} className="text-muted-foreground" /></button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Title *</label>
                      <input className="input-field" placeholder="e.g., Full-Stack Web Development" value={courseForm.title}
                        onChange={e => setCourseForm(f => ({ ...f, title: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Slug *</label>
                      <input className="input-field" placeholder="full-stack-web-development" value={courseForm.slug}
                        onChange={e => setCourseForm(f => ({ ...f, slug: e.target.value }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Category</label>
                      <select className="input-field" value={courseForm.category} onChange={e => setCourseForm(f => ({ ...f, category: e.target.value }))}>
                        <option value="general">General</option>
                        <option value="web-development">Web Development</option>
                        <option value="cloud-devops">Cloud & DevOps</option>
                        <option value="data-science">Data Science</option>
                        <option value="cybersecurity">Cybersecurity</option>
                        <option value="mobile-development">Mobile Development</option>
                        <option value="ai-ml">AI & Machine Learning</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Level</label>
                      <select className="input-field" value={courseForm.level} onChange={e => setCourseForm(f => ({ ...f, level: e.target.value }))}>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Instructor</label>
                      <input className="input-field" placeholder="Instructor name" value={courseForm.instructor}
                        onChange={e => setCourseForm(f => ({ ...f, instructor: e.target.value }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Duration</label>
                      <input className="input-field" placeholder="e.g., 40 hours" value={courseForm.duration}
                        onChange={e => setCourseForm(f => ({ ...f, duration: e.target.value }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Price (₹)</label>
                      <input type="number" className="input-field" value={courseForm.price}
                        onChange={e => setCourseForm(f => ({ ...f, price: parseFloat(e.target.value) || 0 }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Original Price (₹)</label>
                      <input type="number" className="input-field" value={courseForm.original_price}
                        onChange={e => setCourseForm(f => ({ ...f, original_price: parseFloat(e.target.value) || 0 }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Total Lessons</label>
                      <input type="number" className="input-field" value={courseForm.lessons}
                        onChange={e => setCourseForm(f => ({ ...f, lessons: parseInt(e.target.value) || 0 }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Image URL</label>
                      <input className="input-field" placeholder="https://..." value={courseForm.image_url}
                        onChange={e => setCourseForm(f => ({ ...f, image_url: e.target.value }))} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Short Description</label>
                      <textarea className="input-field min-h-[60px]" placeholder="Brief course overview..." value={courseForm.description}
                        onChange={e => setCourseForm(f => ({ ...f, description: e.target.value }))} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Long Description</label>
                      <textarea className="input-field min-h-[100px]" placeholder="Detailed course content..." value={courseForm.long_description}
                        onChange={e => setCourseForm(f => ({ ...f, long_description: e.target.value }))} />
                    </div>
                    {/* Syllabus Items */}
                    <div className="md:col-span-2">
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Syllabus / What You'll Learn</label>
                      <div className="space-y-2">
                        {syllabusList.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="font-sans text-xs text-muted-foreground w-6 text-center">{idx + 1}.</span>
                            <input
                              className="input-field flex-1 text-sm"
                              placeholder={`Syllabus item ${idx + 1}...`}
                              value={item}
                              onChange={e => {
                                const updated = [...syllabusList];
                                updated[idx] = e.target.value;
                                setSyllabusList(updated);
                              }}
                            />
                            {syllabusList.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setSyllabusList(syllabusList.filter((_, i) => i !== idx))}
                                className="text-destructive hover:text-destructive/80 p-1"
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSyllabusList([...syllabusList, ""])}
                        className="mt-2 text-xs text-primary hover:text-primary/80 font-medium flex items-center gap-1"
                      >
                        <Plus size={14} /> Add Syllabus Item
                      </button>
                    </div>
                    <div className="flex items-center gap-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={courseForm.published} onChange={e => setCourseForm(f => ({ ...f, published: e.target.checked }))}
                          className="w-4 h-4 rounded border-border accent-primary" />
                        <span className="font-sans text-sm text-foreground">Published</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={courseForm.featured} onChange={e => setCourseForm(f => ({ ...f, featured: e.target.checked }))}
                          className="w-4 h-4 rounded border-border accent-primary" />
                        <span className="font-sans text-sm text-foreground">Featured</span>
                      </label>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-4">
                    <button onClick={saveCourse} className="btn-primary text-sm flex items-center gap-2">
                      <Check size={16} /> {editingCourse ? "Update Course" : "Create Course"}
                    </button>
                    <button onClick={resetCourseForm} className="btn-outline text-sm">Cancel</button>
                  </div>
                </div>
              )}

              <div className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="p-4 border-b border-border">
                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input placeholder="Search courses..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="input-field pl-9 text-sm" />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Course</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Category</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Price</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Status</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-right p-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courses.filter(c => c.title.toLowerCase().includes(searchTerm.toLowerCase())).map(course => (
                        <tr key={course.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              {course.image_url && <img src={course.image_url} alt="" className="w-10 h-10 rounded-lg object-cover" />}
                              <div>
                                <p className="font-sans text-sm font-medium text-foreground">{course.title}</p>
                                <p className="font-sans text-xs text-muted-foreground">{course.instructor}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 font-sans text-xs text-muted-foreground capitalize">{course.category.replace("-", " ")}</td>
                          <td className="p-4 font-sans text-sm font-semibold text-foreground">₹{course.price}</td>
                          <td className="p-4 text-center">
                            <button onClick={() => togglePublish(course)}
                              className={`text-xs font-semibold px-2.5 py-1 rounded-full cursor-pointer transition-colors ${course.published ? "bg-green-500/10 text-green-600 hover:bg-green-500/20" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
                              {course.published ? "Published" : "Draft"}
                            </button>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => editCourse(course)} className="p-1.5 text-muted-foreground hover:text-primary transition-colors"><Edit size={14} /></button>
                              <button
                                onClick={async () => {
                                  setManagingCourseLessons(course.id);
                                  const data = await lessonsApi.getByCourse(course.id);
                                  if (data) setCourseLessonsList(data.map((l: any) => ({ ...l, id: String(l._id || l.id) })));
                                  setShowLessonForm(false);
                                }}
                                className="p-1.5 text-muted-foreground hover:text-cyan transition-colors" title="Manage Lessons"
                              ><Video size={14} /></button>
                              <button onClick={() => deleteCourse(course.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {courses.length === 0 && (
                    <div className="p-12 text-center">
                      <BookOpen size={32} className="text-muted-foreground mx-auto mb-3" />
                      <p className="font-sans text-sm text-muted-foreground">No courses yet. Click "Add Course" to create one.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Lesson Management Panel */}
              {managingCourseLessons && (
                <div className="bg-card rounded-xl border border-primary/30 p-6 mt-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-heading text-base font-semibold text-foreground flex items-center gap-2">
                      <Video size={18} className="text-primary" /> Manage Lessons — {courses.find(c => c.id === managingCourseLessons)?.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      <button onClick={() => { setShowLessonForm(true); setEditingLesson(null); setLessonForm({ title: "", video_url: "", notes_pdf_url: "", duration: "", content: "", description: "", is_free: false }); }} className="btn-accent text-xs flex items-center gap-1"><Plus size={14} /> Add Lesson</button>
                      <button onClick={() => setManagingCourseLessons(null)} className="p-1 hover:bg-muted rounded-lg"><X size={16} className="text-muted-foreground" /></button>
                    </div>
                  </div>

                  {showLessonForm && (
                    <div className="bg-muted/30 rounded-lg p-4 mb-4 border border-border">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="font-sans text-xs text-muted-foreground uppercase block mb-1">Title *</label>
                          <input className="input-field text-sm" placeholder="Lesson title" value={lessonForm.title} onChange={e => setLessonForm(f => ({ ...f, title: e.target.value }))} />
                        </div>
                        <div className="md:col-span-2">
                          <label className="font-sans text-xs text-muted-foreground uppercase block mb-1">Video file</label>
                          <div className="flex flex-col sm:flex-row gap-2 items-start">
                            <label className="btn-accent text-xs px-4 py-2.5 cursor-pointer shrink-0 text-center">
                              {lessonVideoUploading ? "Uploading…" : "Upload video from computer"}
                              <input
                                type="file"
                                accept="video/*"
                                className="hidden"
                                disabled={lessonVideoUploading}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (!file) return;
                                  setLessonVideoUploading(true);
                                  try {
                                    const { url } = await uploadsApi.uploadVideo(file);
                                    setLessonForm((f) => ({ ...f, video_url: url }));
                                  } catch (err) {
                                    console.error(err);
                                    alert(err instanceof Error ? err.message : "Upload failed");
                                  }
                                  setLessonVideoUploading(false);
                                }}
                              />
                            </label>
                            {lessonForm.video_url ? (
                              <p className="font-sans text-[11px] text-muted-foreground break-all pt-2">
                                Linked: {lessonForm.video_url}
                              </p>
                            ) : (
                              <p className="font-sans text-[11px] text-muted-foreground pt-2">
                                Students only see lessons with a file uploaded here (MP4/WebM). External links are not
                                used in the student player.
                              </p>
                            )}
                          </div>
                        </div>
                        <div>
                          <label className="font-sans text-xs text-muted-foreground uppercase block mb-1">Duration</label>
                          <input className="input-field text-sm" placeholder="e.g. 20 min" value={lessonForm.duration} onChange={e => setLessonForm(f => ({ ...f, duration: e.target.value }))} />
                        </div>
                        <div className="flex items-end">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={lessonForm.is_free} onChange={e => setLessonForm(f => ({ ...f, is_free: e.target.checked }))} className="w-4 h-4 rounded border-border accent-primary" />
                            <span className="font-sans text-sm text-foreground">Free Preview</span>
                          </label>
                        </div>
                        <div className="md:col-span-2">
                          <label className="font-sans text-xs text-muted-foreground uppercase block mb-1">Description</label>
                          <input className="input-field text-sm" placeholder="Brief description" value={lessonForm.description} onChange={e => setLessonForm(f => ({ ...f, description: e.target.value }))} />
                        </div>
                        <div className="md:col-span-2">
                          <label className="font-sans text-xs text-muted-foreground uppercase block mb-1">Content / Notes (text)</label>
                          <textarea className="input-field text-sm min-h-[60px]" placeholder="Lesson content..." value={lessonForm.content} onChange={e => setLessonForm(f => ({ ...f, content: e.target.value }))} />
                        </div>
                        <div className="md:col-span-2">
                          <label className="font-sans text-xs text-muted-foreground uppercase block mb-1">Lesson notes (PDF)</label>
                          <div className="flex flex-col sm:flex-row gap-2 items-start flex-wrap">
                            <label className="btn-outline text-xs px-4 py-2 cursor-pointer shrink-0 text-center">
                              {lessonPdfUploading ? "Uploading…" : "Upload PDF"}
                              <input
                                type="file"
                                accept="application/pdf,.pdf"
                                className="hidden"
                                disabled={lessonPdfUploading}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (!file) return;
                                  setLessonPdfUploading(true);
                                  try {
                                    const { url } = await uploadsApi.uploadPdf(file);
                                    setLessonForm((f) => ({ ...f, notes_pdf_url: url }));
                                    toast({ title: "PDF uploaded", description: "Click Update / Add Lesson to save." });
                                  } catch (err) {
                                    console.error(err);
                                    toast({
                                      title: "PDF upload failed",
                                      description: err instanceof Error ? err.message : "Upload failed",
                                      variant: "destructive",
                                    });
                                  }
                                  setLessonPdfUploading(false);
                                }}
                              />
                            </label>
                            {lessonForm.notes_pdf_url ? (
                              <div className="flex flex-col gap-1 pt-1">
                                <p className="font-sans text-[11px] text-muted-foreground break-all">Linked: {lessonForm.notes_pdf_url}</p>
                                <button
                                  type="button"
                                  className="text-[11px] text-destructive font-medium self-start"
                                  onClick={() => setLessonForm((f) => ({ ...f, notes_pdf_url: "" }))}
                                >
                                  Remove PDF
                                </button>
                              </div>
                            ) : (
                              <p className="font-sans text-[11px] text-muted-foreground pt-2 max-w-md">
                                Students see an “Open notes (PDF)” link for this lesson on their dashboard (same access rules as the video).
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          onClick={async () => {
                            if (!lessonForm.title) return;
                            const payload = {
                              title: lessonForm.title,
                              video_url: lessonForm.video_url,
                              notes_pdf_url: lessonForm.notes_pdf_url || null,
                              duration: lessonForm.duration,
                              content: lessonForm.content,
                              description: lessonForm.description,
                              is_free: lessonForm.is_free,
                              order_index: editingLesson ? editingLesson.order_index : courseLessonsList.length,
                            };
                            if (editingLesson) {
                              await lessonsApi.update(editingLesson.id || editingLesson._id, payload);
                            } else {
                              await lessonsApi.create(managingCourseLessons, payload);
                            }
                            setShowLessonForm(false);
                            setEditingLesson(null);
                            setLessonForm({ title: "", video_url: "", notes_pdf_url: "", duration: "", content: "", description: "", is_free: false });
                            const data = await lessonsApi.getByCourse(managingCourseLessons);
                            if (data) setCourseLessonsList(data.map((l: any) => ({ ...l, id: String(l._id || l.id) })));
                            await fetchCourses();
                          }}
                          className="btn-primary text-xs flex items-center gap-1"
                        >
                          <Check size={14} /> {editingLesson ? "Update" : "Add"} Lesson
                        </button>
                        <button onClick={() => { setShowLessonForm(false); setEditingLesson(null); }} className="btn-outline text-xs">Cancel</button>
                      </div>
                    </div>
                  )}

                  {courseLessonsList.length === 0 && !showLessonForm ? (
                    <p className="font-sans text-sm text-muted-foreground text-center py-6">No lessons yet. Add lessons and upload video files.</p>
                  ) : (
                    <div className="space-y-2">
                      {courseLessonsList.map((lesson: any, idx: number) => (
                        <div key={lesson.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition-colors">
                          <span className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">{idx + 1}</span>
                          <div className="flex-1 min-w-0">
                            <p className="font-sans text-sm font-medium text-foreground truncate">{lesson.title}</p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              {lesson.duration && <span>{lesson.duration}</span>}
                              {lesson.video_url && <span className="text-primary flex items-center gap-0.5"><Video size={10} /> Video</span>}
                              {lesson.notes_pdf_url && <span className="text-cyan flex items-center gap-0.5"><FileText size={10} /> PDF</span>}
                              {lesson.is_free && <span className="text-green-600">Free</span>}
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setEditingLesson(lesson);
                              setLessonForm({
                                title: lesson.title || "",
                                video_url: lesson.video_url || "",
                                notes_pdf_url: lesson.notes_pdf_url || "",
                                duration: lesson.duration || "",
                                content: lesson.content || "",
                                description: lesson.description || "",
                                is_free: lesson.is_free || false,
                              });
                              setShowLessonForm(true);
                            }}
                            className="p-1.5 text-muted-foreground hover:text-primary transition-colors"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={async () => {
                              if (!confirm("Delete this lesson?")) return;
                              await lessonsApi.delete(lesson.id);
                              const data = await lessonsApi.getByCourse(managingCourseLessons!);
                              if (data) setCourseLessonsList(data.map((l: any) => ({ ...l, id: String(l._id || l.id) })));
                              await fetchCourses();
                            }}
                            className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Quizzes */}
          {activeSection === "quizzes" && <QuizManager courses={courses} />}

          {/* Coupons */}
          {activeSection === "coupons" && <CouponManager courses={courses} />}

          {/* Reviews Management */}
          {activeSection === "reviews" && (
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
                <Star size={24} className="text-accent" /> Course Reviews
              </h1>
              {courses.length === 0 ? (
                <p className="text-muted-foreground">No courses available.</p>
              ) : (
                <div className="space-y-6">
                  {courses.map(course => (
                    <div key={course.id} className="bg-card rounded-xl border border-border p-6">
                      <h3 className="font-heading text-base font-semibold text-foreground mb-4">{course.title}</h3>
                      <CourseReviews courseId={course.id} showForm={false} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========= CERTIFICATES LOG & ANALYTICS ========= */}
          {activeSection === "certificates" && (
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
                <Award size={24} className="text-primary" /> Issued Certificates
              </h1>

              {/* Stats */}
              {(() => {
                const total = certificates.length;
                const thisMonth = certificates.filter(c => {
                  const d = new Date(c.issued_at);
                  const now = new Date();
                  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                }).length;
                const uniqueCourses = new Set(certificates.map(c => c.course_id)).size;
                const uniqueStudents = new Set(certificates.map(c => c.user_id)).size;
                return (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    {[
                      { label: "Total Certificates", value: total, icon: Award, color: "bg-primary/10 text-primary" },
                      { label: "This Month", value: thisMonth, icon: Calendar, color: "bg-green-500/10 text-green-600" },
                      { label: "Unique Courses", value: uniqueCourses, icon: BookOpen, color: "bg-cyan/10 text-cyan" },
                      { label: "Certified Students", value: uniqueStudents, icon: Users, color: "bg-accent/10 text-accent" },
                    ].map((s, i) => (
                      <div key={i} className="bg-card rounded-xl border border-border p-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${s.color}`}>
                          <s.icon size={20} />
                        </div>
                        <p className="font-heading text-2xl font-bold text-foreground">{s.value}</p>
                        <p className="font-sans text-xs text-muted-foreground">{s.label}</p>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Certificates Table */}
              <div className="bg-card rounded-2xl border border-border overflow-hidden">
                <div className="p-5 border-b border-border flex items-center justify-between">
                  <h3 className="font-heading text-base font-semibold text-foreground">Certificate Log</h3>
                  <span className="font-sans text-xs text-muted-foreground">{certificates.length} records</span>
                </div>
                {certLoading ? (
                  <div className="p-12 text-center">
                    <p className="font-sans text-sm text-muted-foreground">Loading certificates...</p>
                  </div>
                ) : certificates.length === 0 ? (
                  <div className="p-12 text-center">
                    <Award size={32} className="text-muted-foreground mx-auto mb-3" />
                    <p className="font-sans text-sm text-muted-foreground">No certificates issued yet</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Cert ID</th>
                          <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Student</th>
                          <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Course</th>
                          <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Instructor</th>
                          <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Issued</th>
                          <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Verify</th>
                          <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {certificates.map((cert: any) => (
                          <tr key={cert.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                            <td className="p-4">
                              <span className="font-mono text-xs font-semibold text-primary bg-primary/10 px-2 py-1 rounded">{cert.cert_id}</span>
                            </td>
                            <td className="p-4 font-sans text-sm text-foreground">{cert.student_name}</td>
                            <td className="p-4 font-sans text-sm text-foreground">{cert.course_title}</td>
                            <td className="p-4 font-sans text-sm text-muted-foreground">{cert.instructor || "—"}</td>
                            <td className="p-4 font-sans text-xs text-muted-foreground">
                              {new Date(cert.issued_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                            </td>
                            <td className="p-4 text-center">
                              <a
                                href={`/verify?cert=${cert.cert_id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                              >
                                <ShieldCheck size={14} /> Verify
                              </a>
                            </td>
                            <td className="p-4 text-center">
                              <button
                                onClick={async () => {
                                  if (!confirm(`Delete certificate ${cert.cert_id}?`)) return;
                                  await certificatesApi.delete(cert.id);
                                  setCertificates(prev => prev.filter(c => c.id !== cert.id));
                                }}
                                className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                                title="Delete Certificate"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========= LIVE SESSIONS MANAGEMENT ========= */}
          {activeSection === "live-sessions" && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h1 className="font-heading text-2xl font-bold text-foreground">Live Sessions</h1>
                <button onClick={() => { resetSessionForm(); setShowSessionForm(true); }} className="btn-accent flex items-center gap-2 text-sm">
                  <Plus size={16} /> Schedule Session
                </button>
              </div>

              {showSessionForm && (
                <div className="bg-card rounded-xl border border-border p-6 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      {editingSession ? "Edit Session" : "Schedule New Live Session"}
                    </h3>
                    <button onClick={resetSessionForm} className="p-1 hover:bg-muted rounded-lg"><X size={16} className="text-muted-foreground" /></button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Title *</label>
                      <input className="input-field" placeholder="e.g., React Advanced Patterns" value={sessionForm.title} onChange={e => setSessionForm(f => ({ ...f, title: e.target.value }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Course *</label>
                      <select className="input-field" value={sessionForm.course_id} onChange={e => setSessionForm(f => ({ ...f, course_id: e.target.value }))}>
                        <option value="">Select Course</option>
                        {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Instructor Name</label>
                      <input className="input-field" placeholder="Instructor name" value={sessionForm.instructor_name} onChange={e => setSessionForm(f => ({ ...f, instructor_name: e.target.value }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Google Meet / Meeting URL *</label>
                      <input className="input-field" placeholder="https://meet.google.com/abc-defg-hij" value={sessionForm.session_url} onChange={e => setSessionForm(f => ({ ...f, session_url: e.target.value }))} />
                      <p className="font-sans text-[10px] text-muted-foreground mt-1">
                        📹 Paste your Google Meet link here. Students will use this to join live.
                        {sessionForm.session_url && sessionForm.session_url.includes("meet.google.com") && (
                          <span className="text-green-600 font-semibold ml-1">✓ Google Meet detected</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Scheduled Date & Time *</label>
                      <input type="datetime-local" className="input-field" value={sessionForm.scheduled_at} onChange={e => setSessionForm(f => ({ ...f, scheduled_at: e.target.value }))} />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Duration (minutes)</label>
                      <input type="number" className="input-field" value={sessionForm.duration_minutes} onChange={e => setSessionForm(f => ({ ...f, duration_minutes: parseInt(e.target.value) || 60 }))} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Description</label>
                      <textarea className="input-field min-h-[80px]" placeholder="What will be covered..." value={sessionForm.description} onChange={e => setSessionForm(f => ({ ...f, description: e.target.value }))} />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-4">
                    <button onClick={saveSession} className="btn-primary text-sm flex items-center gap-2">
                      <Check size={16} /> {editingSession ? "Update Session" : "Schedule & Notify Students"}
                    </button>
                    <button onClick={resetSessionForm} className="btn-outline text-sm">Cancel</button>
                  </div>
                  <p className="font-sans text-xs text-muted-foreground mt-2">
                    ⚡ All enrolled students get an in-app notification when you save. Students hear an alarm in the panel ~15–20 minutes before start (no server auto-messages).
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {liveSessions.length === 0 && !showSessionForm && (
                  <div className="bg-card rounded-xl border border-border p-12 text-center">
                    <Video size={32} className="text-muted-foreground mx-auto mb-3" />
                    <p className="font-sans text-sm text-muted-foreground">No live sessions scheduled yet.</p>
                    <button onClick={() => setShowSessionForm(true)} className="btn-primary text-sm mt-4">Schedule First Session</button>
                  </div>
                )}
                {liveSessions.map(session => {
                  const sessionId = String(session._id || session.id || "");
                  const now = new Date();
                  const start = new Date(session.scheduled_at);
                  const end = new Date(start.getTime() + session.duration_minutes * 60000);
                  const status = now >= start && now <= end ? "live" : now < start ? "upcoming" : "ended";
                  
                  return (
                    <div key={sessionId} className={`bg-card rounded-xl border p-5 ${
                      status === "live" ? "border-destructive/40" : status === "upcoming" ? "border-primary/20" : "border-border opacity-70"
                    }`}>
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-heading text-base font-semibold text-foreground">{session.title}</h4>
                            {status === "live" && <span className="bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Live</span>}
                            {status === "upcoming" && <span className="bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full">Upcoming</span>}
                            {status === "ended" && <span className="bg-muted text-muted-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">Ended</span>}
                          </div>
                          <p className="font-sans text-xs text-primary font-medium">
                            {(session.course_id && typeof session.course_id === "object" && (session.course_id as { title?: string }).title) ||
                              session.courses?.title ||
                              "—"}
                          </p>
                          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-2">
                            <span className="flex items-center gap-1"><Users size={12} /> {session.instructor_name}</span>
                            <span className="flex items-center gap-1"><Clock size={12} /> {session.duration_minutes} min</span>
                            <span className="flex items-center gap-1"><Calendar size={12} /> {new Date(session.scheduled_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => editSession(session)} className="p-2 text-muted-foreground hover:text-primary transition-colors"><Edit size={16} /></button>
                          <button type="button" onClick={() => deleteSession(sessionId)} className="p-2 text-muted-foreground hover:text-destructive transition-colors" title="Delete session"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ========= ATTENDANCE MANAGEMENT ========= */}
          {activeSection === "attendance" && (
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
                <ClipboardCheck size={24} className="text-primary" /> Student Attendance
              </h1>

              {/* Course & Date Selection */}
              <div className="bg-card rounded-xl border border-border p-6 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Select Course *</label>
                    <select className="input-field" value={attCourseId} onChange={e => setAttCourseId(e.target.value)}>
                      <option value="">Choose a course</option>
                      <option value="all">📊 All Courses — All Students</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Date</label>
                    <input type="date" className="input-field" value={attDate} onChange={e => setAttDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">View Mode</label>
                    <div className="flex gap-1.5">
                      {attCourseId !== "all" && (
                        <button onClick={() => setAttViewMode("mark")} className={`flex-1 text-xs py-2 rounded-lg font-sans font-medium transition-all ${attViewMode === "mark" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                          Mark
                        </button>
                      )}
                      <button onClick={() => setAttViewMode("history")} className={`flex-1 text-xs py-2 rounded-lg font-sans font-medium transition-all ${attViewMode === "history" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                        History
                      </button>
                      <button onClick={() => setAttViewMode("calendar")} className={`flex-1 text-xs py-2 rounded-lg font-sans font-medium transition-all ${attViewMode === "calendar" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                        Calendar
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {!attCourseId && (
                <div className="bg-card rounded-xl border border-border p-12 text-center">
                  <ClipboardCheck size={32} className="text-muted-foreground mx-auto mb-3" />
                  <p className="font-sans text-sm text-muted-foreground">Select a course to manage attendance</p>
                </div>
              )}

              {/* Mark Attendance - only for specific course */}
              {attCourseId && attCourseId !== "all" && attViewMode === "mark" && (
                <div className="bg-card rounded-xl border border-border overflow-hidden">
                  <div className="p-4 border-b border-border flex items-center justify-between flex-wrap gap-3">
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      Attendance for {attDate} — {attEnrolledStudents.length} students
                    </h3>
                    <div className="flex items-center gap-2">
                      <button onClick={() => markAll("present")} className="text-xs bg-green-500/10 text-green-600 px-3 py-1.5 rounded-lg hover:bg-green-500/20 transition-colors font-sans font-medium">
                        ✓ Mark All Present
                      </button>
                      <button onClick={() => markAll("absent")} className="text-xs bg-destructive/10 text-destructive px-3 py-1.5 rounded-lg hover:bg-destructive/20 transition-colors font-sans font-medium">
                        ✗ Mark All Absent
                      </button>
                    </div>
                  </div>

                  {attSaved && (
                    <div className="mx-4 mt-4 bg-green-500/10 border border-green-500/30 text-green-600 rounded-lg p-3 flex items-center gap-2 text-sm font-sans">
                      <CheckCircle2 size={16} /> Attendance saved successfully!
                    </div>
                  )}

                  {attEnrolledStudents.length === 0 ? (
                    <div className="p-12 text-center">
                      <UserX size={32} className="text-muted-foreground mx-auto mb-3" />
                      <p className="font-sans text-sm text-muted-foreground">No students enrolled in this course yet.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Student</th>
                            <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attEnrolledStudents.map((student: any) => (
                            <tr key={String(student.user_id?._id ?? student.user_id)} className="border-b border-border/50">
                              <td className="p-4">
                                <p className="font-sans text-sm font-medium text-foreground">{student.full_name || "Unknown"}</p>
                                <p className="font-sans text-xs text-muted-foreground">{student.email || "—"}</p>
                              </td>
                              <td className="p-4 text-center">
                                <div className="flex items-center justify-center gap-2">
                                  {["present", "absent", "late"].map(status => (
                                    <button
                                      key={status}
                                      onClick={() =>
                                        setAttRecords((prev) => ({
                                          ...prev,
                                          [String(student.user_id?._id ?? student.user_id)]: status,
                                        }))
                                      }
                                      className={`text-xs px-3 py-1.5 rounded-lg capitalize font-sans font-medium transition-colors ${
                                        attRecords[String(student.user_id?._id ?? student.user_id)] === status
                                          ? status === "present" ? "bg-green-500 text-white" : status === "absent" ? "bg-destructive text-destructive-foreground" : "bg-amber-500 text-white"
                                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                                      }`}
                                    >
                                      {status}
                                    </button>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="p-4 border-t border-border">
                    <button
                      onClick={saveAttendance}
                      disabled={attSaving || Object.keys(attRecords).length === 0}
                      className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50"
                    >
                      <Check size={16} /> {attSaving ? "Saving..." : "Save Attendance"}
                    </button>
                  </div>
                </div>
              )}

              {/* Attendance History */}
              {attCourseId && attViewMode === "history" && (
                <div className="bg-card rounded-xl border border-border overflow-hidden">
                  <div className="p-4 border-b border-border">
                    <h3 className="font-heading text-base font-semibold text-foreground">Attendance History</h3>
                  </div>
                  {attHistory.length === 0 ? (
                    <div className="p-12 text-center">
                      <ClipboardCheck size={32} className="text-muted-foreground mx-auto mb-3" />
                      <p className="font-sans text-sm text-muted-foreground">No attendance records found.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Student</th>
                            <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Status</th>
                            <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Date</th>
                            <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attHistory.map((rec: any) => (
                            <tr key={String(rec._id || rec.id)} className="border-b border-border/50">
                              <td className="p-4 font-sans text-sm text-foreground">
                                {typeof rec.user_id === "object" && rec.user_id?.full_name
                                  ? rec.user_id.full_name
                                  : "Unknown"}
                              </td>
                              <td className="p-4 text-center">
                                <span className={`text-xs px-2 py-1 rounded-full capitalize font-sans font-medium ${
                                  rec.status === "present" ? "bg-green-500/10 text-green-600" : rec.status === "absent" ? "bg-destructive/10 text-destructive" : "bg-amber-500/10 text-amber-600"
                                }`}>{rec.status}</span>
                              </td>
                              <td className="p-4 font-sans text-xs text-muted-foreground">
                                {rec.attendance_date
                                  ? new Date(rec.attendance_date).toLocaleDateString("en-IN", { dateStyle: "medium" })
                                  : "—"}
                              </td>
                              <td className="p-4 text-center">
                                <button
                                  onClick={() => deleteAttendance(String(rec._id || rec.id))}
                                  className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                  title="Delete this record"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {attHistory.length > 0 && attCourseId && attCourseId !== "all" && (
                    <div className="p-4 border-t border-border flex justify-end">
                      <button 
                        onClick={clearAllAttendance}
                        className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
                      >
                        <Trash2 size={13} /> Clear course records
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Calendar View */}
              {attCourseId && attViewMode === "calendar" && (
                <div className="bg-card rounded-xl border border-border overflow-hidden">
                  <div className="p-4 border-b border-border flex items-center justify-between">
                    <h3 className="font-heading text-base font-semibold text-foreground flex items-center gap-2">
                      <Calendar size={18} className="text-primary" /> 30-Day Attendance Calendar
                    </h3>
                    <span className="font-sans text-xs text-muted-foreground">
                      {attCalendarData.length} records found
                    </span>
                  </div>

                  {attCalendarData.length === 0 ? (
                    <div className="p-12 text-center">
                      <Calendar size={32} className="text-muted-foreground mx-auto mb-3" />
                      <p className="font-sans text-sm text-muted-foreground">No attendance data for the last 30 days.</p>
                    </div>
                  ) : (() => {
                    const today = new Date();
                    const days: string[] = [];
                    for (let i = 29; i >= 0; i--) {
                      const d = new Date(today);
                      d.setDate(d.getDate() - i);
                      days.push(d.toISOString().slice(0, 10));
                    }

                    const studentMap = new Map<string, string>();
                    attCalendarData.forEach((r: any) => {
                      if (!studentMap.has(r.user_id)) {
                        studentMap.set(r.user_id, r.full_name || "Unknown");
                      }
                    });
                    const students = Array.from(studentMap.entries());

                    const statusMap = new Map<string, string>();
                    attCalendarData.forEach((r: any) => {
                      statusMap.set(`${r.user_id}-${r.attendance_date}`, r.status);
                    });

                    const statusColors: Record<string, string> = {
                      present: "bg-green-500",
                      late: "bg-amber-500",
                      excused: "bg-blue-500",
                      absent: "bg-destructive",
                    };

                    return (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              <th className="font-sans text-xs text-muted-foreground uppercase text-left p-3 sticky left-0 bg-muted/30 min-w-[140px] z-10">
                                Student
                              </th>
                              {days.map(day => {
                                const d = new Date(day + "T00:00:00");
                                const isToday = day === today.toISOString().slice(0, 10);
                                const isSun = d.getDay() === 0;
                                return (
                                  <th
                                    key={day}
                                    className={`text-center p-1.5 min-w-[36px] font-sans font-medium ${
                                      isToday ? "bg-primary/10 text-primary" : isSun ? "text-destructive/60" : "text-muted-foreground"
                                    }`}
                                  >
                                    <div className="text-[10px] leading-tight">
                                      {d.toLocaleDateString("en-IN", { weekday: "narrow" })}
                                    </div>
                                    <div className={`text-[11px] leading-tight ${isToday ? "font-bold" : ""}`}>
                                      {d.getDate()}
                                    </div>
                                    {(d.getDate() === 1 || days.indexOf(day) === 0) && (
                                      <div className="text-[9px] text-muted-foreground/60 leading-tight">
                                        {d.toLocaleDateString("en-IN", { month: "short" })}
                                      </div>
                                    )}
                                  </th>
                                );
                              })}
                            </tr>
                          </thead>
                          <tbody>
                            {students.map(([userId, name]) => {
                              const presentCount = days.filter(d => {
                                const s = statusMap.get(`${userId}-${d}`);
                                return s === "present" || s === "late" || s === "excused";
                              }).length;
                              const totalMarked = days.filter(d => statusMap.has(`${userId}-${d}`)).length;
                              const pct = totalMarked > 0 ? Math.round((presentCount / totalMarked) * 100) : 0;

                              return (
                                <tr key={userId} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                                  <td className="p-3 sticky left-0 bg-card z-10 border-r border-border/30">
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="font-sans text-xs font-medium text-foreground truncate max-w-[100px]">{name}</p>
                                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                                        pct >= 75 ? "bg-green-500/10 text-green-600"
                                          : pct >= 50 ? "bg-amber-500/10 text-amber-600"
                                          : "bg-destructive/10 text-destructive"
                                      }`}>
                                        {pct}%
                                      </span>
                                    </div>
                                  </td>
                                  {days.map(day => {
                                    const status = statusMap.get(`${userId}-${day}`);
                                    const isToday = day === today.toISOString().slice(0, 10);
                                    return (
                                      <td key={day} className={`text-center p-1 ${isToday ? "bg-primary/5" : ""}`}>
                                        {status ? (
                                          <div
                                            className={`w-6 h-6 rounded-md mx-auto flex items-center justify-center ${statusColors[status] || "bg-muted"} text-white text-[10px] font-bold`}
                                            title={`${name} — ${day}: ${status}`}
                                          >
                                            {status === "present" ? "✓" : status === "absent" ? "✗" : status === "late" ? "L" : "E"}
                                          </div>
                                        ) : (
                                          <div className="w-6 h-6 rounded-md mx-auto bg-muted/40 border border-border/30" title={`${name} — ${day}: Not marked`} />
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        {/* Legend */}
                        <div className="p-4 border-t border-border flex flex-wrap items-center gap-4">
                          <span className="font-sans text-xs text-muted-foreground font-medium">Legend:</span>
                          {[
                            { label: "Present", color: "bg-green-500" },
                            { label: "Absent", color: "bg-destructive" },
                            { label: "Late", color: "bg-amber-500" },
                            { label: "Excused", color: "bg-blue-500" },
                            { label: "Not Marked", color: "bg-muted/40 border border-border/30" },
                          ].map(item => (
                            <span key={item.label} className="flex items-center gap-1.5 font-sans text-xs text-muted-foreground">
                              <span className={`w-4 h-4 rounded-sm ${item.color}`} />
                              {item.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
          {activeSection === "security" && (
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
                <ShieldAlert size={24} className="text-destructive" /> Security & Violations
              </h1>

              {/* Blocked Users */}
              <div className="mb-8">
                <h2 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Ban size={18} className="text-destructive" /> Blocked Users ({blockedUsers.length})
                </h2>
                {blockedUsers.length === 0 ? (
                  <div className="bg-card rounded-xl border border-border p-8 text-center">
                    <ShieldCheck size={32} className="text-green-600 mx-auto mb-3" />
                    <p className="font-sans text-sm text-muted-foreground">No blocked users. All clear!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {blockedUsers.map((bu: any) => (
                      <div key={String(bu._id || bu.id)} className="bg-card rounded-xl border border-destructive/30 p-4 flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="font-sans text-sm font-semibold text-foreground">{bu.full_name || "Unknown"}</p>
                          <p className="font-sans text-xs text-muted-foreground">{bu.email}</p>
                          <p className="font-sans text-xs text-destructive mt-1">Reason: {bu.block_reason}</p>
                          {bu.blocked_at && (
                            <p className="font-sans text-[10px] text-muted-foreground mt-0.5">
                              Blocked: {new Date(bu.blocked_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => unblockUser(String(bu._id || bu.id))}
                          disabled={unblocking === String(bu._id || bu.id)}
                          className="flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-colors disabled:opacity-50"
                        >
                          <Unlock size={14} /> {unblocking === String(bu._id || bu.id) ? "Unblocking..." : "Unblock"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Violation History */}
              <div>
                <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Violation History</h2>
                {securityViolations.length === 0 ? (
                  <div className="bg-card rounded-xl border border-border p-8 text-center">
                    <ShieldCheck size={32} className="text-green-600 mx-auto mb-3" />
                    <p className="font-sans text-sm text-muted-foreground">No security violations recorded.</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-muted-foreground">{securityViolations.length} records</span>
                      <button onClick={clearAllViolations} className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors">
                        <Trash2 size={13} /> Clear All
                      </button>
                    </div>
                    <div className="bg-card rounded-xl border border-border overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Student</th>
                              <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Email</th>
                              <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Violation</th>
                              <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Time</th>
                              <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {securityViolations.map((v: any) => (
                              <tr key={String(v._id || v.id)} className="border-b border-border/50 hover:bg-muted/20">
                                <td className="p-4 font-sans text-sm font-medium text-foreground">{v.user_name}</td>
                                <td className="p-4 font-sans text-sm text-muted-foreground">{v.user_email}</td>
                                <td className="p-4 font-sans text-xs text-destructive">{v.violation_reason}</td>
                                <td className="p-4 font-sans text-xs text-muted-foreground">
                                  {new Date(v.createdAt || v.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                                </td>
                                <td className="p-4 text-center">
                                  <button
                                    onClick={() => deleteViolation(String(v._id || v.id))}
                                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                    title="Delete this record"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ========= NOTIFICATIONS MANAGEMENT ========= */}
          {activeSection === "notifications" && (
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
                <Bell size={24} className="text-primary" /> Notifications
              </h1>

              {/* Blocked Users Quick Actions in Notifications */}
              {blockedUsers.length > 0 && (
                <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4 mb-6">
                  <h3 className="font-heading text-base font-semibold text-destructive mb-3 flex items-center gap-2">
                    <Ban size={16} /> Blocked Users ({blockedUsers.length}) — Quick Unblock
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {blockedUsers.slice(0, 5).map((bu: any) => (
                      <div key={String(bu._id || bu.id)} className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2">
                        <div className="min-w-0">
                          <p className="font-sans text-xs font-medium text-foreground truncate max-w-[120px]">{bu.full_name || "Unknown"}</p>
                          <p className="font-sans text-[10px] text-destructive truncate max-w-[120px]">{bu.block_reason?.slice(0, 30)}...</p>
                        </div>
                        <button
                          onClick={() => unblockUser(String(bu._id || bu.id))}
                          disabled={unblocking === String(bu._id || bu.id)}
                          className="shrink-0 text-[10px] font-semibold px-2 py-1 rounded bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-colors"
                        >
                          {unblocking === String(bu._id || bu.id) ? "..." : "Unblock"}
                        </button>
                      </div>
                    ))}
                    {blockedUsers.length > 5 && (
                      <button 
                        onClick={() => setActiveSection("security")}
                        className="text-xs text-primary hover:underline font-sans"
                      >
                        +{blockedUsers.length - 5} more → Go to Security
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div className="bg-card rounded-xl border border-border p-6 mb-6">
                <h3 className="font-heading text-base font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Send size={16} /> Send New Notification
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Title *</label>
                    <input className="input-field" placeholder="Notification title..." value={notifForm.title}
                      onChange={e => setNotifForm(f => ({ ...f, title: e.target.value }))} />
                  </div>
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Type</label>
                    <select className="input-field" value={notifForm.type} onChange={e => setNotifForm(f => ({ ...f, type: e.target.value }))}>
                      <option value="info">ℹ️ Info</option>
                      <option value="warning">⚠️ Warning</option>
                      <option value="success">✅ Success</option>
                      <option value="live">🔴 Live</option>
                      <option value="announcement">📢 Announcement</option>
                      <option value="urgent">🚨 Urgent</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Message *</label>
                    <textarea className="input-field min-h-[80px]" placeholder="Write your notification message..." value={notifForm.message}
                      onChange={e => setNotifForm(f => ({ ...f, message: e.target.value }))} />
                  </div>
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Send To</label>
                    <select className="input-field" value={notifForm.target} onChange={e => setNotifForm(f => ({ ...f, target: e.target.value }))}>
                      <option value="all">📢 All Users</option>
                      {courses.map(c => (
                        <option key={c.id} value={c.id}>📚 {c.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={sendNotification}
                      disabled={notifSending || !notifForm.title || !notifForm.message}
                      className="btn-accent flex items-center gap-2 text-sm disabled:opacity-50"
                    >
                      <Send size={14} /> {notifSending ? "Sending..." : "Send Notification"}
                    </button>
                  </div>
                </div>
                {notifSuccess && (
                  <div className="mt-3 flex items-center gap-2 text-sm font-sans text-green-600 bg-green-500/10 px-3 py-2 rounded-lg">
                    <CheckCircle2 size={16} /> Notification sent successfully!
                  </div>
                )}
              </div>

              {/* Sent Notifications History */}
              <div className="bg-card rounded-xl border border-border p-6">
                <h3 className="font-heading text-base font-semibold text-foreground mb-4">
                  Sent Notifications ({sentNotifications.length})
                </h3>
                {notifLoading ? (
                  <p className="text-muted-foreground font-sans text-sm">Loading...</p>
                ) : sentNotifications.length === 0 ? (
                  <p className="text-muted-foreground font-sans text-sm">No notifications sent yet.</p>
                ) : (
                  <div className="space-y-3">
                    {sentNotifications.map((n, i) => (
                      <div key={String(n.allRecipientIds?.[0] || n._id || n.id || i)} className="flex items-start justify-between gap-4 p-4 rounded-lg border border-border bg-muted/30 hover:bg-muted/50 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-sans font-medium ${
                              n.type === "announcement" ? "bg-accent/10 text-accent" : n.type === "urgent" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
                            }`}>
                              {n.type === "warning" ? "⚠️" : n.type === "success" ? "✅" : n.type === "live" ? "🔴" : n.type === "announcement" ? "📢" : n.type === "urgent" ? "🚨" : "ℹ️"} {n.type}
                            </span>
                            <span className="text-xs text-muted-foreground font-sans">
                              {new Date(n.createdAt || n.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                            </span>
                          </div>
                          <h4 className="font-sans text-sm font-semibold text-foreground truncate">{n.title}</h4>
                          <p className="font-sans text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground font-sans">
                            <span className="flex items-center gap-1"><Users size={12} /> {n.recipientCount} recipients</span>
                            <span className="flex items-center gap-1"><Eye size={12} /> {n.readCount} read</span>
                          </div>
                        </div>
                        <button
                          onClick={() => deleteNotificationBatch(n.allRecipientIds || [String(n._id || n.id)])}
                          className="p-1.5 hover:bg-destructive/10 rounded-lg text-muted-foreground hover:text-destructive transition-colors shrink-0"
                          title="Delete this notification for all listed recipients"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}


          {activeSection === "students" && (
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6">Students ({realStudents.length})</h1>
              <div className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4 w-14">Photo</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Student</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Email</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Online</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Panel access</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Courses</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Joined</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Status</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4 max-w-[180px]">Block reason</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {realStudents.map((student) => {
                        const isBlocked =
                          student.is_blocked ||
                          blockedUsers.some((bu: any) => String(bu._id || bu.id) === String(student.id));
                        const blockInfo = blockedUsers.find(
                          (bu: any) => String(bu._id || bu.id) === String(student.id)
                        );
                        const presence = presenceByStudentId[String(student.id)] || null;
                        const isOnline = Boolean(presence?.online) && !isBlocked;
                        const lastActiveAt = (presence?.last_active_at as string | null | undefined) ?? null;
                        const activeForSeconds = Number(presence?.active_for_seconds || 0);
                        const accessEnded =
                          student.access_expires_at &&
                          new Date(student.access_expires_at).getTime() < Date.now();
                        return (
                          <tr key={student.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                            <td className="p-4">
                              <UserAvatar src={student.avatar_url} name={student.name} className="h-10 w-10" />
                            </td>
                            <td className="p-4 font-sans text-sm font-medium text-foreground">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2 h-2 rounded-full ${isOnline ? "bg-green-500" : "bg-muted-foreground/30"}`}
                                  title={isOnline ? "Online" : "Offline"}
                                />
                                <span>{student.name}</span>
                              </div>
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                {isOnline
                                  ? `Active for ${formatDurationShort(activeForSeconds)}`
                                  : `Last seen ${formatAgo(lastActiveAt)}`}
                              </div>
                            </td>
                            <td className="p-4 font-sans text-sm text-muted-foreground">{student.email}</td>
                            <td className="p-4 font-sans text-xs text-muted-foreground">
                              {isOnline ? (
                                <span className="inline-flex items-center gap-2">
                                  <span className="w-2 h-2 bg-green-500 rounded-full" />
                                  Online
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-2">
                                  <span className="w-2 h-2 bg-muted-foreground/30 rounded-full" />
                                  Offline
                                </span>
                              )}
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                Window: {Math.round(presenceWindowMs / 1000)}s
                              </div>
                            </td>
                            <td className="p-4 font-sans text-xs text-muted-foreground max-w-[140px]">
                              <span className="block">{formatAccessExpiryLabel(student.access_expires_at)}</span>
                              {accessEnded ? (
                                <span className="text-destructive font-medium mt-0.5 inline-block">Access ended</span>
                              ) : null}
                            </td>
                            <td className="p-4 text-center font-sans text-sm font-semibold text-foreground">{student.courses}</td>
                            <td className="p-4 font-sans text-xs text-muted-foreground">{student.joinedAt}</td>
                            <td className="p-4 text-center">
                              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                                isBlocked ? "bg-destructive/10 text-destructive" :
                                student.status === "active" ? "bg-green-500/10 text-green-600" : "bg-muted text-muted-foreground"
                              }`}>{isBlocked ? "blocked" : student.status}</span>
                            </td>
                            <td className="p-4 font-sans text-xs text-muted-foreground max-w-[180px]">
                              {isBlocked && (blockInfo?.block_reason || student.block_reason) ? (
                                <span
                                  className="text-destructive line-clamp-2"
                                  title={blockInfo?.block_reason || student.block_reason}
                                >
                                  {blockInfo?.block_reason || student.block_reason}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center justify-center gap-1.5">
                                {isBlocked ? (
                                  <button
                                    onClick={() => unblockUser(student.id)}
                                    disabled={unblocking === student.id}
                                    className="text-[10px] font-semibold px-2.5 py-1.5 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-colors flex items-center gap-1"
                                  >
                                    <Unlock size={12} /> Unblock
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => {
                                      const reason = prompt("Block reason:");
                                      if (reason) blockUser(student.id, reason);
                                    }}
                                    className="text-[10px] font-semibold px-2.5 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors flex items-center gap-1"
                                  >
                                    <Ban size={12} /> Block
                                  </button>
                                )}
                                <button
                                  onClick={async () => {
                                    if (!confirm(`Remove "${student.name}" and all their enrollments?`)) return;
                                    try {
                                      await usersApi.delete(String(student.id));
                                      await fetchRealStudents();
                                      await refreshAccessPanelData();
                                    } catch (e) {
                                      console.error(e);
                                      alert(e instanceof Error ? e.message : "Could not delete user");
                                    }
                                  }}
                                  className="text-[10px] font-semibold px-2.5 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors flex items-center gap-1"
                                >
                                  <Trash2 size={12} /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {realStudents.length === 0 && (
                        <tr>
                          <td colSpan={10} className="p-12 text-center">
                            <Users size={32} className="text-muted-foreground mx-auto mb-3" />
                            <p className="font-sans text-sm text-muted-foreground">No students registered yet.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeSection === "users-access" && (
            <div className="space-y-8">
              <div>
                <h1 className="font-heading text-2xl font-bold text-foreground mb-2 flex items-center gap-2">
                  <UserPlus size={26} className="text-primary" /> Users &amp; access
                </h1>
                <p className="font-sans text-sm text-muted-foreground max-w-2xl">
                  Create accounts, assign roles, <strong className="text-foreground">manual enrollment</strong> (student + course, no payment), remove access, and unblock. Scroll down for create / manual enroll forms.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-sans text-muted-foreground">
                    <span>
                      <span className="font-semibold text-foreground">{accessUsers.length}</span> users
                    </span>
                    <span className="text-border">·</span>
                    <span>
                      <span className="font-semibold text-foreground">
                        {accessUsers.filter((u: any) => u.role === "student").length}
                      </span>{" "}
                      students
                    </span>
                    <span className="text-border">·</span>
                    <span>
                      <span className="font-semibold text-foreground">{courses.length}</span> courses
                    </span>
                    <span className="text-border">·</span>
                    <span>
                      <span className="font-semibold text-foreground">{accessEnrollments.length}</span> enrollments
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadUsersAccessPanel()}
                    disabled={accessPanelLoading}
                    className="inline-flex items-center gap-2 text-sm font-sans font-medium px-3 py-2 rounded-lg border border-border bg-card hover:bg-muted transition-colors disabled:opacity-50"
                  >
                    {accessPanelLoading ? (
                      <Loader2 className="animate-spin text-primary" size={16} />
                    ) : (
                      <RefreshCw size={16} className="text-muted-foreground" />
                    )}
                    Refresh
                  </button>
                </div>
                {accessPanelLoading && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground font-sans">
                    <Loader2 className="animate-spin" size={14} /> Loading users, courses, and enrollments…
                  </p>
                )}
                {accessPanelError && (
                  <div className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive font-sans">
                    <p className="font-medium text-foreground">{accessPanelError}</p>
                    <p className="mt-2 text-xs text-destructive/90">
                      Check: backend running on port 5000, you are logged in as admin, and API base is correct. In dev, prefer
                      no <code className="text-[10px] bg-destructive/10 px-1 rounded">VITE_API_URL</code> so requests use{" "}
                      <code className="text-[10px] bg-destructive/10 px-1 rounded">/api</code> (Vite proxy).
                    </p>
                  </div>
                )}
              </div>

              {blockedUsers.length > 0 && (
                <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-5">
                  <h2 className="font-heading text-base font-semibold text-destructive mb-3 flex items-center gap-2">
                    <Ban size={18} /> Blocked users — unblock
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {blockedUsers.map((bu: any) => (
                      <div
                        key={String(bu._id || bu.id)}
                        className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="font-sans text-xs font-medium text-foreground truncate max-w-[140px]">
                            {bu.full_name || "User"}
                          </p>
                          <p className="font-sans text-[10px] text-muted-foreground truncate max-w-[180px]">{bu.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => unblockUser(String(bu._id || bu.id))}
                          disabled={unblocking === String(bu._id || bu.id)}
                          className="shrink-0 flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20"
                        >
                          <Unlock size={12} /> {unblocking === String(bu._id || bu.id) ? "…" : "Unblock"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="p-4 border-b border-border">
                  <h2 className="font-heading text-lg font-semibold text-foreground">Course enrollments (remove access)</h2>
                  <p className="font-sans text-xs text-muted-foreground mt-1">
                    Removing a row revokes that user&apos;s access to the course only.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Student</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Course</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Enrolled</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accessEnrollments.map((row: any) => {
                        const eid = String(row._id || row.id);
                        const st = row.user_id;
                        const cr = row.course_id;
                        const stName =
                          typeof st === "object" && st?.full_name ? st.full_name : st?.email || "—";
                        const stEmail = typeof st === "object" ? st.email : "";
                        const ctitle = typeof cr === "object" && cr?.title ? cr.title : "—";
                        const enrolledAt = row.enrolled_at || row.createdAt;
                        return (
                          <tr key={eid} className="border-b border-border/50">
                            <td className="p-4 font-sans text-sm">
                              <span className="font-medium text-foreground">{stName}</span>
                              {stEmail && (
                                <span className="block text-xs text-muted-foreground">{stEmail}</span>
                              )}
                            </td>
                            <td className="p-4 font-sans text-sm text-foreground">{ctitle}</td>
                            <td className="p-4 font-sans text-xs text-muted-foreground">
                              {enrolledAt
                                ? new Date(enrolledAt).toLocaleDateString("en-IN", { dateStyle: "medium" })
                                : "—"}
                            </td>
                            <td className="p-4 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveEnrollment(eid)}
                                disabled={removingEnrollId === eid}
                                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20"
                              >
                                {removingEnrollId === eid ? "…" : "Remove access"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {accessEnrollments.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-10 text-center font-sans text-sm text-muted-foreground">
                            No enrollments yet. Use <strong className="text-foreground">Manual enrollment</strong> below or wait for checkout enrollments.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="p-4 border-b border-border">
                  <h2 className="font-heading text-lg font-semibold text-foreground">Accounts — role &amp; platform access</h2>
                  <p className="font-sans text-xs text-muted-foreground mt-1">
                    Change admin vs student, or open <span className="text-foreground font-medium">Students</span> to block / delete.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4 w-14">Photo</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Name</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Email</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4 min-w-[120px]">
                          Login password
                        </th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4 min-w-[200px]">
                          Password valid until
                        </th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Role</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4 min-w-[200px]">
                          Student panel access
                        </th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Manage</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accessUsers.map((u: any, accessRowIdx: number) => {
                        const uid = mongoUserId(u);
                        const rowKey =
                          uid && isLikelyMongoObjectId(uid) ? uid : `row-${accessRowIdx}-${String(u.email ?? "user")}`;
                        const isStudent = String(u.role || "").toLowerCase() === "student";
                        const roleSelect = String(u.role || "student").toLowerCase() === "admin" ? "admin" : "student";
                        const idOk = Boolean(uid && isLikelyMongoObjectId(uid));
                        const self = String(user?.id) === uid;
                        const blocked = u.is_blocked;
                        return (
                          <tr key={rowKey} className="border-b border-border/50">
                            <td className="p-4">
                              <UserAvatar src={u.avatar_url} name={u.full_name} className="h-9 w-9" />
                            </td>
                            <td className="p-4 font-sans text-sm font-medium text-foreground">{u.full_name || "—"}</td>
                            <td className="p-4 font-sans text-xs text-muted-foreground">{u.email}</td>
                            <td className="p-4 align-top">
                              <div className="flex items-center gap-2 max-w-[200px]">
                                <span className="font-mono text-[11px] text-foreground break-all">
                                  {u.password_plain_admin
                                    ? pwdRevealId === uid
                                      ? u.password_plain_admin
                                      : "••••••••"
                                    : "Not stored"}
                                </span>
                                {u.password_plain_admin ? (
                                  <button
                                    type="button"
                                    className="shrink-0 text-[10px] font-semibold text-primary hover:underline"
                                    onClick={() => setPwdRevealId((id) => (id === uid ? null : uid))}
                                  >
                                    {pwdRevealId === uid ? "Hide" : "Show"}
                                  </button>
                                ) : (
                                  <span className="text-[9px] text-muted-foreground leading-tight max-w-[120px]">
                                    Use <strong className="text-foreground">Reset password</strong> once — then it appears here.
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 align-top">
                              {isStudent ? (
                                <div className="flex flex-col gap-2 max-w-[240px]">
                                  <input
                                    type="date"
                                    className="input-field text-xs py-1.5"
                                    disabled={!idOk || passwordExpirySavingUid === uid || blocked}
                                    value={
                                      passwordExpiryDraft[uid] !== undefined
                                        ? passwordExpiryDraft[uid]
                                        : accessExpiryToDateInput(u.password_expires_at)
                                    }
                                    onChange={(e) =>
                                      setPasswordExpiryDraft((d) => ({ ...d, [uid]: e.target.value }))
                                    }
                                  />
                                  <div className="flex flex-wrap gap-1">
                                    <button
                                      type="button"
                                      className="text-[10px] font-semibold px-2 py-1 rounded-md bg-primary/10 text-primary hover:bg-primary/20"
                                      disabled={!idOk || passwordExpirySavingUid === uid || blocked}
                                      onClick={() => {
                                        if (!idOk) {
                                          toast({
                                            title: "Cannot save",
                                            description: "User id missing — click Refresh at the top of this section.",
                                            variant: "destructive",
                                          });
                                          return;
                                        }
                                        const v =
                                          passwordExpiryDraft[uid] !== undefined
                                            ? passwordExpiryDraft[uid]
                                            : accessExpiryToDateInput(u.password_expires_at);
                                        if (!v) {
                                          toast({
                                            title: "Choose a date",
                                            description: "Pick the last day this login password stays valid.",
                                            variant: "destructive",
                                          });
                                          return;
                                        }
                                        void saveUserLoginPasswordExpiry(uid, v);
                                      }}
                                    >
                                      {passwordExpirySavingUid === uid ? "…" : "Save"}
                                    </button>
                                    <button
                                      type="button"
                                      className="text-[10px] font-semibold px-2 py-1 rounded-md bg-muted hover:bg-muted/80"
                                      disabled={!idOk || passwordExpirySavingUid === uid || blocked}
                                      onClick={() => {
                                        if (!idOk) {
                                          toast({
                                            title: "Cannot clear",
                                            description: "User id missing — click Refresh at the top of this section.",
                                            variant: "destructive",
                                          });
                                          return;
                                        }
                                        void saveUserLoginPasswordExpiry(uid, null);
                                      }}
                                    >
                                      No expiry
                                    </button>
                                  </div>
                                  <p className="text-[10px] text-muted-foreground leading-snug">
                                    After this date the student must set a new password to open the dashboard.
                                    Current:{" "}
                                    {u.password_expires_at
                                      ? formatAccessExpiryLabel(u.password_expires_at)
                                      : "None"}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <select
                                className="input-field text-xs py-1.5 max-w-[130px] mx-auto"
                                value={roleSelect}
                                disabled={!idOk || self || roleUpdatingId === uid}
                                onChange={(e) =>
                                  handleRoleChange(uid, e.target.value as "student" | "admin")
                                }
                              >
                                <option value="student">Student</option>
                                <option value="admin">Admin</option>
                              </select>
                              {self && (
                                <p className="text-[10px] text-muted-foreground mt-1">You</p>
                              )}
                            </td>
                            <td className="p-4 align-top">
                              {isStudent ? (
                                <div className="flex flex-col gap-2 max-w-[240px]">
                                  <input
                                    type="date"
                                    className="input-field text-xs py-1.5"
                                    disabled={!idOk || accessSavingUid === uid || blocked}
                                    value={
                                      accessDateDraft[uid] !== undefined
                                        ? accessDateDraft[uid]
                                        : accessExpiryToDateInput(u.access_expires_at)
                                    }
                                    onChange={(e) =>
                                      setAccessDateDraft((d) => ({ ...d, [uid]: e.target.value }))
                                    }
                                  />
                                  <div className="flex flex-wrap gap-1">
                                    <button
                                      type="button"
                                      className="text-[10px] font-semibold px-2 py-1 rounded-md bg-primary/10 text-primary hover:bg-primary/20"
                                      disabled={!idOk || accessSavingUid === uid || blocked}
                                      onClick={() => {
                                        if (!idOk) {
                                          toast({
                                            title: "Cannot save",
                                            description: "User id missing — click Refresh at the top of this section.",
                                            variant: "destructive",
                                          });
                                          return;
                                        }
                                        const v =
                                          accessDateDraft[uid] !== undefined
                                            ? accessDateDraft[uid]
                                            : accessExpiryToDateInput(u.access_expires_at);
                                        if (!v) {
                                          toast({
                                            title: "Choose a date",
                                            description: "Select the last day this student can use the dashboard.",
                                            variant: "destructive",
                                          });
                                          return;
                                        }
                                        void saveUserAccessExpiry(uid, v);
                                      }}
                                    >
                                      {accessSavingUid === uid ? "…" : "Save"}
                                    </button>
                                    <button
                                      type="button"
                                      className="text-[10px] font-semibold px-2 py-1 rounded-md bg-muted hover:bg-muted/80"
                                      disabled={!idOk || accessSavingUid === uid || blocked}
                                      onClick={() => {
                                        if (!idOk) {
                                          toast({
                                            title: "Cannot clear",
                                            description: "User id missing — click Refresh at the top of this section.",
                                            variant: "destructive",
                                          });
                                          return;
                                        }
                                        void saveUserAccessExpiry(uid, null);
                                      }}
                                    >
                                      Unlimited
                                    </button>
                                  </div>
                                  <p className="text-[10px] text-muted-foreground leading-snug">
                                    Current: {formatAccessExpiryLabel(u.access_expires_at)}. Access ends end of selected
                                    day.
                                  </p>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="p-4 text-center align-top">
                              <div className="flex flex-col items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openAdminEditUser(u)}
                                  className="text-[10px] font-semibold px-2 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 w-full max-w-[120px]"
                                >
                                  <Edit size={12} className="inline mr-1" />
                                  Edit profile
                                </button>
                                <button
                                  type="button"
                                  disabled={!idOk}
                                  onClick={() => {
                                    const id = mongoUserId(u);
                                    if (!id || !isLikelyMongoObjectId(id)) {
                                      toast({
                                        title: "Cannot reset this row",
                                        description: "Missing user id — click Refresh above, then try again.",
                                        variant: "destructive",
                                      });
                                      return;
                                    }
                                    setResetCredUser(u);
                                    setResetCredPwd("");
                                    setResetCredExpiry(
                                      isStudent && u.password_expires_at
                                        ? accessExpiryToDateInput(u.password_expires_at)
                                        : ""
                                    );
                                  }}
                                  className="text-[10px] font-semibold px-2 py-1.5 rounded-lg bg-accent/15 text-accent w-full max-w-[120px] disabled:opacity-50"
                                >
                                  Reset password
                                </button>
                                {isStudent && (
                                  <button
                                    type="button"
                                    disabled={!idOk || clearBrowserUid === uid}
                                    onClick={() => {
                                      if (!idOk) {
                                        toast({
                                          title: "Cannot reset browser",
                                          description: "User id missing — click Refresh at the top of this section.",
                                          variant: "destructive",
                                        });
                                        return;
                                      }
                                      void clearStudentBrowserLock(uid);
                                    }}
                                    className="text-[10px] font-semibold px-2 py-1.5 rounded-lg bg-muted hover:bg-muted/80 w-full max-w-[120px] flex items-center justify-center gap-1"
                                  >
                                    <RefreshCw size={12} className={clearBrowserUid === uid ? "animate-spin" : ""} />
                                    Reset browser
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-center">
                              {blocked ? (
                                <div className="flex flex-col items-center gap-1">
                                  <span className="text-xs font-semibold text-destructive">Blocked</span>
                                  <button
                                    type="button"
                                    onClick={() => unblockUser(uid)}
                                    disabled={unblocking === uid}
                                    className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-green-500/10 text-green-600"
                                  >
                                    <Unlock size={12} className="inline mr-0.5" />
                                    {unblocking === uid ? "…" : "Unblock"}
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-green-600 font-medium">Active</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {accessUsers.length === 0 && (
                        <tr>
                          <td colSpan={9} className="p-10 text-center text-muted-foreground text-sm">
                            No users loaded.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-card rounded-xl border border-border p-6">
                  <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Create user</h2>
                  <form onSubmit={handleCreateUser} className="space-y-4">
                    <div>
                      <label className="font-sans text-xs font-medium text-muted-foreground">Full name</label>
                      <input
                        className="input-field mt-1"
                        value={createUserForm.full_name}
                        onChange={(e) => setCreateUserForm((p) => ({ ...p, full_name: e.target.value }))}
                        maxLength={120}
                        required
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs font-medium text-muted-foreground">Email</label>
                      <input
                        type="email"
                        className="input-field mt-1"
                        value={createUserForm.email}
                        onChange={(e) => setCreateUserForm((p) => ({ ...p, email: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs font-medium text-muted-foreground">Password (min 8 characters)</label>
                      <input
                        type="password"
                        className="input-field mt-1"
                        value={createUserForm.password}
                        onChange={(e) => setCreateUserForm((p) => ({ ...p, password: e.target.value }))}
                        minLength={8}
                        required
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs font-medium text-muted-foreground">Role</label>
                      <select
                        className="input-field mt-1"
                        value={createUserForm.role}
                        onChange={(e) =>
                          setCreateUserForm((p) => ({
                            ...p,
                            role: e.target.value as "student" | "admin",
                          }))
                        }
                      >
                        <option value="student">Student</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    {createUserForm.role === "student" && (
                      <div>
                        <label className="font-sans text-xs font-medium text-muted-foreground">
                          Login password valid until (optional)
                        </label>
                        <input
                          type="date"
                          className="input-field mt-1"
                          value={createUserForm.password_expires_at}
                          onChange={(e) =>
                            setCreateUserForm((p) => ({ ...p, password_expires_at: e.target.value }))
                          }
                        />
                        <p className="text-[10px] text-muted-foreground mt-1">
                          After this date the student must choose a new password before using the dashboard.
                        </p>
                      </div>
                    )}
                    <button type="submit" disabled={creatingUser || accessPanelLoading} className="btn-primary w-full sm:w-auto">
                      {creatingUser ? "Creating…" : "Create user"}
                    </button>
                  </form>
                </div>

                <div className="bg-card rounded-xl border border-border p-6">
                  <h2 className="font-heading text-lg font-semibold text-foreground mb-1">Manual enrollment</h2>
                  <p className="font-sans text-xs font-medium text-primary mb-3">Admin — enroll any student without payment</p>
                  <p className="font-sans text-xs text-muted-foreground mb-4">
                    Choose a student and a course, then confirm. This is the same as checkout enrollment, but you add it from the dashboard (no cart / no payment).
                  </p>
                  <div className="space-y-4">
                    <div>
                      <label className="font-sans text-xs font-medium text-muted-foreground">Student</label>
                      <select
                        className="input-field mt-1"
                        value={grantUserId}
                        onChange={(e) => setGrantUserId(e.target.value)}
                        disabled={accessPanelLoading}
                      >
                        <option value="">Select student…</option>
                        {accessUsers
                          .filter((u: any) => String(u.role || "").toLowerCase() === "student" && mongoUserId(u))
                          .map((u: any) => (
                            <option key={mongoUserId(u)} value={mongoUserId(u)}>
                              {u.full_name || u.email} ({u.email})
                            </option>
                          ))}
                      </select>
                      {accessUsers.filter((u: any) => u.role === "student").length === 0 && !accessPanelLoading && (
                        <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-500 font-sans">
                          No student accounts — create a user with role <strong>Student</strong> (left), or change role in the accounts table above.
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="font-sans text-xs font-medium text-muted-foreground">Course</label>
                      <select
                        className="input-field mt-1"
                        value={grantCourseId}
                        onChange={(e) => setGrantCourseId(e.target.value)}
                        disabled={accessPanelLoading}
                      >
                        <option value="">Select course…</option>
                        {courses.map((c: any) => (
                          <option key={c.id} value={c.id}>
                            {c.title || c.slug}
                          </option>
                        ))}
                      </select>
                      {courses.length === 0 && !accessPanelLoading && (
                        <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-500 font-sans">
                          No courses in the system — add courses under <strong>Courses</strong> in the sidebar first.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleGrantCourseAccess}
                      disabled={grantingAccess || accessPanelLoading}
                      className="btn-primary w-full sm:w-auto"
                    >
                      {grantingAccess ? "Enrolling…" : "Enroll manually"}
                    </button>
                  </div>
                </div>
              </div>

              <Dialog open={!!adminEditUser} onOpenChange={(open) => !open && setAdminEditUser(null)}>
                <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Edit user profile</DialogTitle>
                    <DialogDescription>Update name, email, phone, and photo. Students remain browser-locked unless you reset browser.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <CmsImageUpload
                      label="Profile photo"
                      value={adminEditForm.avatar_url}
                      onChange={(url) => setAdminEditForm((f) => ({ ...f, avatar_url: url }))}
                      previewSize={88}
                    />
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1">Full name</label>
                      <input
                        className="input-field"
                        value={adminEditForm.full_name}
                        onChange={(e) => setAdminEditForm((f) => ({ ...f, full_name: e.target.value }))}
                        maxLength={120}
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1">Email</label>
                      <input
                        type="email"
                        className="input-field"
                        value={adminEditForm.email}
                        onChange={(e) => setAdminEditForm((f) => ({ ...f, email: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1">Phone</label>
                      <input
                        className="input-field"
                        value={adminEditForm.phone}
                        onChange={(e) => setAdminEditForm((f) => ({ ...f, phone: e.target.value }))}
                        maxLength={32}
                      />
                    </div>
                  </div>
                  <DialogFooter className="gap-2 sm:gap-0">
                    <button type="button" className="btn-outline text-sm" onClick={() => setAdminEditUser(null)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-primary text-sm"
                      disabled={adminEditSaving}
                      onClick={() => void saveAdminEditProfile()}
                    >
                      {adminEditSaving ? "Saving…" : "Save"}
                    </button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={!!resetCredUser} onOpenChange={(open) => !open && setResetCredUser(null)}>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Reset login password</DialogTitle>
                    <DialogDescription>
                      Set a new password for {resetCredUser?.full_name || resetCredUser?.email || "this user"}. It will be
                      visible in the accounts table. Students cannot use &quot;forgot password&quot; on their own.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1">
                        New password
                      </label>
                      <input
                        type="password"
                        className="input-field"
                        value={resetCredPwd}
                        onChange={(e) => setResetCredPwd(e.target.value)}
                        minLength={8}
                        autoComplete="new-password"
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1">
                        Password valid until (optional)
                      </label>
                      <input
                        type="date"
                        className="input-field"
                        value={resetCredExpiry}
                        onChange={(e) => setResetCredExpiry(e.target.value)}
                      />
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Leave empty to keep the current expiry (or none). Filled only for students; ignored for admins.
                      </p>
                    </div>
                  </div>
                  <DialogFooter className="gap-2 sm:gap-0">
                    <button type="button" className="btn-outline text-sm" onClick={() => setResetCredUser(null)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-primary text-sm"
                      disabled={resetCredSaving}
                      onClick={() => void submitResetUserCredentials()}
                    >
                      {resetCredSaving ? "Saving…" : "Save password"}
                    </button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}

          {/* Messages */}
          {activeSection === "messages" && (
            <div>
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6">Contact Messages</h1>

              {/* Blocked Users Alert in Chat Section */}
              {blockedUsers.length > 0 && (
                <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4 mb-6">
                  <h3 className="font-heading text-sm font-semibold text-destructive mb-3 flex items-center gap-2">
                    <ShieldAlert size={16} /> {blockedUsers.length} Blocked User(s) — Screen Recording Detected
                  </h3>
                  <div className="space-y-2">
                    {blockedUsers.slice(0, 3).map((bu: any) => (
                      <div key={String(bu._id || bu.id)} className="flex items-center justify-between gap-3 bg-card border border-border rounded-lg px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-sans text-sm font-medium text-foreground">{bu.full_name || "Unknown"}</p>
                          <p className="font-sans text-xs text-muted-foreground">{bu.email}</p>
                          <p className="font-sans text-xs text-destructive mt-0.5">{bu.block_reason}</p>
                        </div>
                        <button
                          onClick={() => unblockUser(String(bu._id || bu.id))}
                          disabled={unblocking === String(bu._id || bu.id)}
                          className="shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-colors"
                        >
                          <Unlock size={12} /> {unblocking === String(bu._id || bu.id) ? "..." : "Unblock"}
                        </button>
                      </div>
                    ))}
                    {blockedUsers.length > 3 && (
                      <button 
                        onClick={() => setActiveSection("security")}
                        className="text-xs text-primary hover:underline font-sans mt-2"
                      >
                        View all {blockedUsers.length} blocked users →
                      </button>
                    )}
                  </div>
                </div>
              )}
              {messages.length === 0 ? (
                <div className="bg-card rounded-xl border border-border p-12 text-center">
                  <MessageSquare size={32} className="text-muted-foreground mx-auto mb-3" />
                  <p className="font-sans text-sm text-muted-foreground">No messages yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg: any) => {
                    const mid = String(msg._id || msg.id);
                    const sent = msg.createdAt || msg.created_at;
                    return (
                    <div key={mid} className={`bg-card rounded-xl border p-5 transition-all ${msg.read ? "border-border" : "border-primary/30 bg-primary/5"}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {!msg.read && <span className="w-2 h-2 bg-primary rounded-full" />}
                            <p className="font-sans text-sm font-semibold text-foreground">{msg.name}</p>
                            <span className="font-sans text-xs text-muted-foreground">• {msg.email}</span>
                          </div>
                          {msg.subject && <p className="font-sans text-sm font-medium text-foreground/80 mb-1">{msg.subject}</p>}
                          <p className="font-sans text-sm text-muted-foreground whitespace-pre-wrap">{msg.message}</p>
                          <p className="font-sans text-xs text-muted-foreground mt-2">
                            {sent && !Number.isNaN(new Date(sent).getTime())
                              ? new Date(sent).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
                              : "—"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" title={msg.read ? "Mark as unread" : "Mark as read"} onClick={() => toggleMessageRead(mid, !!msg.read)} className="p-2 text-muted-foreground hover:text-primary transition-colors">
                            {msg.read ? <MailOpen size={16} /> : <Mail size={16} />}
                          </button>
                          <button type="button" title="Delete" onClick={() => deleteContactMessage(mid)} className="p-2 text-muted-foreground hover:text-destructive transition-colors">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );})}
                </div>
              )}
            </div>
          )}

          {activeSection === "website" && <WebsiteContentManager />}

          {/* Settings */}
          {activeSection === "settings" && (
            <div className="max-w-2xl">
              <h1 className="font-heading text-2xl font-bold text-foreground mb-6">Settings</h1>
              <div className="bg-card rounded-xl border border-border p-6 space-y-6">
                <div>
                  <h3 className="font-heading text-base font-semibold text-foreground mb-3">Site Settings</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Site Name</label>
                      <input
                        className="input-field"
                        value={siteSettings.site_name}
                        onChange={(e) => setSiteSettings((s) => ({ ...s, site_name: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Contact Email</label>
                      <input
                        className="input-field"
                        type="email"
                        value={siteSettings.contact_email}
                        onChange={(e) => setSiteSettings((s) => ({ ...s, contact_email: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Phone</label>
                      <input
                        className="input-field"
                        value={siteSettings.phone}
                        onChange={(e) => setSiteSettings((s) => ({ ...s, phone: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Address (footer and contact page)</label>
                      <textarea
                        className="input-field min-h-[88px] resize-y font-sans text-sm"
                        value={siteSettings.address}
                        onChange={(e) => setSiteSettings((s) => ({ ...s, address: e.target.value }))}
                        placeholder="One line per line (shown on Contact & Footer)"
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Office hours</label>
                      <textarea
                        className="input-field min-h-[72px] resize-y font-sans text-sm"
                        value={siteSettings.office_hours}
                        onChange={(e) => setSiteSettings((s) => ({ ...s, office_hours: e.target.value }))}
                        placeholder="One line per line"
                      />
                    </div>

                    <div className="border-t border-border pt-6 space-y-4">
                      <h4 className="font-heading text-sm font-semibold text-foreground">Theme, fonts &amp; colors</h4>
                      <p className="font-sans text-xs text-muted-foreground">
                        Default site theme for visitors. <strong>System</strong> keeps the header sun/moon toggle;{" "}
                        <strong>Light</strong> or <strong>Dark</strong> forces that mode and hides the toggle. Fonts use{" "}
                        <a href="https://fonts.google.com" className="text-primary underline" target="_blank" rel="noreferrer">
                          Google Fonts
                        </a>{" "}
                        names (e.g. <code className="text-[11px] bg-muted px-1 rounded">Inter</code>). Leave blank for built-in fonts. Colors override primary / accent (clear hex to reset).
                      </p>
                      <datalist id="site-font-presets">
                        {[
                          "Manrope",
                          "Plus Jakarta Sans",
                          "Inter",
                          "DM Sans",
                          "Playfair Display",
                          "Lora",
                          "Poppins",
                          "Space Grotesk",
                          "Montserrat",
                          "Merriweather",
                        ].map((name) => (
                          <option key={name} value={name} />
                        ))}
                      </datalist>
                      <div>
                        <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                          Default theme
                        </label>
                        <select
                          className="input-field"
                          value={siteSettings.site_theme}
                          onChange={(e) =>
                            setSiteSettings((s) => ({
                              ...s,
                              site_theme: e.target.value as "system" | "light" | "dark",
                            }))
                          }
                        >
                          <option value="system">System (visitor can toggle)</option>
                          <option value="light">Light only</option>
                          <option value="dark">Dark only</option>
                        </select>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                            Heading font (Google)
                          </label>
                          <input
                            className="input-field"
                            list="site-font-presets"
                            value={siteSettings.font_heading}
                            onChange={(e) => setSiteSettings((s) => ({ ...s, font_heading: e.target.value }))}
                            placeholder="e.g. Manrope"
                          />
                        </div>
                        <div>
                          <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                            Body font (Google)
                          </label>
                          <input
                            className="input-field"
                            list="site-font-presets"
                            value={siteSettings.font_body}
                            onChange={(e) => setSiteSettings((s) => ({ ...s, font_body: e.target.value }))}
                            placeholder="e.g. Plus Jakarta Sans"
                          />
                        </div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                            Primary brand color
                          </label>
                          <div className="flex gap-2 items-center">
                            <input
                              type="color"
                              className="h-10 w-14 rounded border border-border cursor-pointer bg-background p-1"
                              value={siteSettings.color_primary_hex || "#2d9c8c"}
                              onChange={(e) => setSiteSettings((s) => ({ ...s, color_primary_hex: e.target.value }))}
                            />
                            <input
                              className="input-field flex-1 font-mono text-xs"
                              value={siteSettings.color_primary_hex}
                              onChange={(e) => setSiteSettings((s) => ({ ...s, color_primary_hex: e.target.value }))}
                              placeholder="#hex or leave empty"
                            />
                            <button
                              type="button"
                              className="text-xs text-muted-foreground hover:text-foreground px-2"
                              onClick={() => setSiteSettings((s) => ({ ...s, color_primary_hex: "" }))}
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                            Accent color
                          </label>
                          <div className="flex gap-2 items-center">
                            <input
                              type="color"
                              className="h-10 w-14 rounded border border-border cursor-pointer bg-background p-1"
                              value={siteSettings.color_accent_hex || "#f59e0b"}
                              onChange={(e) => setSiteSettings((s) => ({ ...s, color_accent_hex: e.target.value }))}
                            />
                            <input
                              className="input-field flex-1 font-mono text-xs"
                              value={siteSettings.color_accent_hex}
                              onChange={(e) => setSiteSettings((s) => ({ ...s, color_accent_hex: e.target.value }))}
                              placeholder="#hex or leave empty"
                            />
                            <button
                              type="button"
                              className="text-xs text-muted-foreground hover:text-foreground px-2"
                              onClick={() => setSiteSettings((s) => ({ ...s, color_accent_hex: "" }))}
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border pt-6 space-y-3">
                      <h4 className="font-heading text-sm font-semibold text-foreground">Hide on public site</h4>
                      <p className="font-sans text-xs text-muted-foreground">
                        Turn sections off without deleting CMS data. Direct URLs (e.g. /services/…) may still work if you hide nav links only.
                      </p>
                      <label className="flex items-center gap-3 font-sans text-sm text-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded border-border"
                          checked={siteSettings.hide_chat_bar}
                          onChange={(e) => setSiteSettings((s) => ({ ...s, hide_chat_bar: e.target.checked }))}
                        />
                        Floating chat / WhatsApp bar
                      </label>
                      <label className="flex items-center gap-3 font-sans text-sm text-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded border-border"
                          checked={siteSettings.hide_home_offers}
                          onChange={(e) => setSiteSettings((s) => ({ ...s, hide_home_offers: e.target.checked }))}
                        />
                        Home — offers strip
                      </label>
                      <label className="flex items-center gap-3 font-sans text-sm text-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded border-border"
                          checked={siteSettings.hide_home_testimonials}
                          onChange={(e) => setSiteSettings((s) => ({ ...s, hide_home_testimonials: e.target.checked }))}
                        />
                        Home — testimonials &amp; hero faces
                      </label>
                      <label className="flex items-center gap-3 font-sans text-sm text-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded border-border"
                          checked={siteSettings.hide_nav_services}
                          onChange={(e) => setSiteSettings((s) => ({ ...s, hide_nav_services: e.target.checked }))}
                        />
                        Navbar — Services link
                      </label>
                      <label className="flex items-center gap-3 font-sans text-sm text-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded border-border"
                          checked={siteSettings.hide_nav_about}
                          onChange={(e) => setSiteSettings((s) => ({ ...s, hide_nav_about: e.target.checked }))}
                        />
                        Navbar — About link
                      </label>
                      <label className="flex items-center gap-3 font-sans text-sm text-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          className="rounded border-border"
                          checked={siteSettings.hide_about_team}
                          onChange={(e) => setSiteSettings((s) => ({ ...s, hide_about_team: e.target.checked }))}
                        />
                        About page — Meet the team section
                      </label>
                    </div>

                    <div className="pt-2 space-y-6">
                      <CmsImageUpload
                        label="Site logo (navbar)"
                        value={siteSettings.logo_url}
                        onChange={(url) => setSiteSettings((s) => ({ ...s, logo_url: url }))}
                        previewSize={72}
                      />
                      <CmsImageUpload
                        label="Favicon (browser tab — square .png or .ico works best)"
                        value={siteSettings.favicon_url}
                        onChange={(url) => setSiteSettings((s) => ({ ...s, favicon_url: url }))}
                        previewSize={48}
                      />
                    </div>

                    <div className="border-t border-border pt-6 space-y-4">
                      <h4 className="font-heading text-sm font-semibold text-foreground">WhatsApp &amp; community chat</h4>
                      <p className="font-sans text-xs text-muted-foreground">
                        WhatsApp does not allow this website to add every user into a group automatically. Create a group
                        in WhatsApp, tap the group name → Invite via link, paste that link below. Members use it once to
                        join; you then send announcements inside the WhatsApp group. The button below only opens WhatsApp
                        with your text so you can pick the group and send (same as typing manually).
                      </p>
                      <div>
                        <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                          WhatsApp group invite link
                        </label>
                        <input
                          className="input-field font-mono text-xs"
                          value={siteSettings.whatsapp_group_invite_url}
                          onChange={(e) =>
                            setSiteSettings((s) => ({ ...s, whatsapp_group_invite_url: e.target.value }))
                          }
                          placeholder="https://chat.whatsapp.com/..."
                        />
                      </div>
                      <div>
                        <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                          WhatsApp support number (direct chat — optional)
                        </label>
                        <input
                          className="input-field"
                          value={siteSettings.whatsapp_phone}
                          onChange={(e) => setSiteSettings((s) => ({ ...s, whatsapp_phone: e.target.value }))}
                          placeholder="Country code + number, e.g. 9198XXXXXXXX"
                        />
                      </div>
                      <div>
                        <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                          Prefill text (direct chat)
                        </label>
                        <input
                          className="input-field"
                          value={siteSettings.whatsapp_prefill_message}
                          onChange={(e) =>
                            setSiteSettings((s) => ({ ...s, whatsapp_prefill_message: e.target.value }))
                          }
                          placeholder="Hi, I need help with…"
                        />
                      </div>
                      <div>
                        <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                          Chat widget welcome note (shown on site)
                        </label>
                        <textarea
                          className="input-field min-h-[72px] resize-y font-sans text-sm"
                          value={siteSettings.chat_welcome_message}
                          onChange={(e) =>
                            setSiteSettings((s) => ({ ...s, chat_welcome_message: e.target.value }))
                          }
                          placeholder="Short message above community messages on the floating chat."
                        />
                      </div>
                      <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
                        <p className="font-sans text-xs font-medium text-foreground">Send text via WhatsApp (admin)</p>
                        <p className="font-sans text-[11px] text-muted-foreground">
                          Opens WhatsApp with this message filled in — on your phone choose your community group and send.
                        </p>
                        <textarea
                          className="input-field min-h-[80px] resize-y font-sans text-sm"
                          value={waBroadcastDraft}
                          onChange={(e) => setWaBroadcastDraft(e.target.value)}
                          placeholder="Type announcement for your WhatsApp group…"
                        />
                        <button
                          type="button"
                          className="btn-secondary text-sm"
                          onClick={() => {
                            const t = waBroadcastDraft.trim();
                            if (!t) {
                              toast({ title: "Type a message first", variant: "destructive" });
                              return;
                            }
                            const url = `https://wa.me/?text=${encodeURIComponent(t)}`;
                            window.open(url, "_blank", "noopener,noreferrer");
                          }}
                        >
                          Open WhatsApp with this message
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={saveSiteSettings}
                      disabled={siteSettingsSaving}
                      className="btn-primary text-sm disabled:opacity-50"
                    >
                      {siteSettingsSaving ? "Saving…" : "Save site settings"}
                    </button>
                  </div>
                </div>
                <div className="border-t border-border pt-6">
                  <h3 className="font-heading text-base font-semibold text-foreground mb-3">Administrator password</h3>
                  <p className="font-sans text-sm text-muted-foreground mb-4">
                    Only admins can change passwords from the dashboard. Use this if you forgot your admin password and
                    recovered access another way, or to rotate it regularly.
                  </p>
                  <div className="space-y-3 max-w-md">
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1">
                        Current password
                      </label>
                      <input
                        type="password"
                        className="input-field"
                        value={adminPwdForm.current}
                        onChange={(e) => setAdminPwdForm((f) => ({ ...f, current: e.target.value }))}
                        autoComplete="current-password"
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1">
                        New password
                      </label>
                      <input
                        type="password"
                        className="input-field"
                        value={adminPwdForm.next}
                        onChange={(e) => setAdminPwdForm((f) => ({ ...f, next: e.target.value }))}
                        autoComplete="new-password"
                        minLength={6}
                      />
                    </div>
                    <div>
                      <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1">
                        Confirm new
                      </label>
                      <input
                        type="password"
                        className="input-field"
                        value={adminPwdForm.confirm}
                        onChange={(e) => setAdminPwdForm((f) => ({ ...f, confirm: e.target.value }))}
                        autoComplete="new-password"
                        minLength={6}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void submitAdminPasswordChange()}
                      disabled={adminPwdSaving}
                      className="btn-primary text-sm disabled:opacity-50"
                    >
                      {adminPwdSaving ? "Updating…" : "Update admin password"}
                    </button>
                  </div>
                </div>
                <div className="border-t border-border pt-6">
                  <h3 className="font-heading text-base font-semibold text-foreground mb-3">Payment Settings</h3>
                  <p className="font-sans text-sm text-muted-foreground">Stripe integration will be configured here.</p>
                  <button className="btn-primary mt-4 text-sm">Configure Stripe</button>
                </div>
                <div className="border-t border-border pt-6">
                  <h3 className="font-heading text-base font-semibold text-destructive mb-3">Danger Zone</h3>
                  <p className="font-sans text-sm text-muted-foreground mb-3">
                    Permanently removes courses, lessons, enrollments, students (except admin accounts), CMS content,
                    chat, certificates, payments, uploads, and related records.{" "}
                    <strong className="text-foreground">Site settings</strong> and{" "}
                    <strong className="text-foreground">admin users</strong> are kept. On production, the API also
                    requires <code className="text-xs bg-muted px-1 rounded">DANGER_ZONE_CLEAR_ENABLED=true</code> in{" "}
                    <code className="text-xs bg-muted px-1 rounded">backend/.env</code>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setClearDataOpen(true)}
                    className="border border-destructive text-destructive text-sm px-4 py-2 rounded-lg hover:bg-destructive/10 transition-colors"
                  >
                    Clear All Data
                  </button>
                  <Dialog
                    open={clearDataOpen}
                    onOpenChange={(open) => {
                      if (!clearDataBusy) {
                        setClearDataOpen(open);
                        if (!open) setClearDataPhrase("");
                      }
                    }}
                  >
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="text-destructive">Clear all operational data?</DialogTitle>
                        <DialogDescription className="text-left space-y-2">
                          <span className="block">
                            This cannot be undone. Type{" "}
                            <code className="bg-muted px-1 rounded text-foreground">{CLEAR_ALL_PHRASE}</code> below,
                            then confirm.
                          </span>
                        </DialogDescription>
                      </DialogHeader>
                      <div>
                        <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                          Confirmation phrase
                        </label>
                        <input
                          type="text"
                          className="input-field font-mono text-sm"
                          value={clearDataPhrase}
                          onChange={(e) => setClearDataPhrase(e.target.value)}
                          placeholder={CLEAR_ALL_PHRASE}
                          autoComplete="off"
                          disabled={clearDataBusy}
                        />
                      </div>
                      <DialogFooter className="gap-2 sm:gap-0">
                        <button
                          type="button"
                          className="btn-outline text-sm"
                          disabled={clearDataBusy}
                          onClick={() => {
                            setClearDataOpen(false);
                            setClearDataPhrase("");
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="border border-destructive text-destructive text-sm px-4 py-2 rounded-lg hover:bg-destructive/10 disabled:opacity-50 inline-flex items-center gap-2"
                          disabled={clearDataBusy}
                          onClick={() => void submitClearAllData()}
                        >
                          {clearDataBusy && <Loader2 className="animate-spin" size={16} />}
                          {clearDataBusy ? "Clearing…" : "Erase everything listed above"}
                        </button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
    </>
  );
}
