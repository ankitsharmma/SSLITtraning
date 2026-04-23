import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate, Link } from "react-router-dom";
import { analyticsApi, enrollmentsApi, lessonsApi, notificationsApi, attendanceApi, authApi } from "@/lib/api";
import { BookOpen, Play, Clock, Award, BarChart3, User, LogOut, ChevronRight, CheckCircle, Lock, Video, MessageCircle, ClipboardCheck, AlertTriangle, Calendar, Trash2, Check, Bell, Info, Megaphone, Gift, CheckCheck, Download, HelpCircle, Star, FileText } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { Progress } from "@/components/ui/progress";
import CourseContentProtection from "@/components/CourseContentProtection";
import LiveSessions from "@/components/LiveSessions";
import NotificationBar from "@/components/NotificationBar";
import QuizTaker from "@/components/QuizTaker";
import DiscussionForum from "@/components/DiscussionForum";
import CourseReviews from "@/components/CourseReviews";
import CertificateGenerator from "@/components/CertificateGenerator";
import { CmsImageUpload } from "@/components/CmsImageUpload";
import { buildLessonStreamUrl, buildLessonNotesPdfUrl, isProtectedLessonUpload, isProtectedLessonPdf } from "@/lib/lessonVideo";
import { useChatCourseMeta } from "@/context/ChatCourseContext";
import { toast } from "@/hooks/use-toast";
import { Seo } from "@/components/Seo";
import { playNotificationChime } from "@/lib/notificationSound";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const categoryImages: Record<string, string> = {
  "Web Development": "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&q=80",
  "Cloud & DevOps": "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&q=80",
  "Data Science": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&q=80",
  "general": "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&q=80",
};

const tabs = [
  { id: "courses", label: "My Courses", icon: BookOpen },
  { id: "live", label: "Live Sessions", icon: Video },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "attendance", label: "Attendance", icon: ClipboardCheck },
  { id: "progress", label: "Progress", icon: BarChart3 },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "profile", label: "Profile", icon: User },
];

export default function StudentDashboard() {
  const { user, profile, loading, signOut, isAdmin, refreshProfile, session } = useAuth();
  const [activeTab, setActiveTab] = useState("courses");
  const [profileForm, setProfileForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    notification_sound_enabled: true,
    avatar_url: "",
    current_password: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<Record<string, string>>({});
  const [attLoading, setAttLoading] = useState(true);
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [markingAttendance, setMarkingAttendance] = useState<string | null>(null);
  const [dashNotifications, setDashNotifications] = useState<any[]>([]);
  const [notifFilter, setNotifFilter] = useState<"all" | "unread">("all");
  const dashNotifSoundBoot = useRef(false);
  const prevDashUnreadRef = useRef<number | null>(null);
  const notifSoundEnabledRef = useRef(true);
  const [weeklyActivity, setWeeklyActivity] = useState<{ date: string; count: number }[]>([]);
  const [attendanceRate7d, setAttendanceRate7d] = useState(0);

  const [courseLessons, setCourseLessons] = useState<any[]>([]);
  const [lessonCompletions, setLessonCompletions] = useState<Set<string>>(new Set());
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);
  const [lessonsLoading, setLessonsLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const activeCourse = enrolledCourses.find((c: any) => c.id === selectedCourse);
  const currentLesson = courseLessons.find(l => l.id === currentLessonId || l._id === currentLessonId);

  const { setChatCourseMeta } = useChatCourseMeta();
  useEffect(() => {
    setChatCourseMeta({
      courseTitle: activeCourse?.title,
      courseDescription: activeCourse?.instructor ? `Taught by ${activeCourse.instructor}` : "",
    });
    return () => setChatCourseMeta({});
  }, [activeCourse?.title, activeCourse?.instructor, setChatCourseMeta]);

  useEffect(() => {
    notifSoundEnabledRef.current = profile?.notification_sound_enabled !== false;
  }, [profile?.notification_sound_enabled]);

  useEffect(() => {
    if (!user || profile?.password_change_required) return;
    fetchMyAttendance();
    fetchEnrolledCourses();
    fetchDashNotifications();
    fetchStudentOverview();
  }, [user, profile?.password_change_required]);

  useEffect(() => {
    if (!user || profile?.password_change_required) return;
    const iv = setInterval(() => void fetchDashNotifications(), 30000);
    return () => clearInterval(iv);
  }, [user, profile?.password_change_required]);

  useEffect(() => {
    if (selectedCourse && user) {
      fetchCourseLessons(selectedCourse);
    } else {
      setCourseLessons([]);
      setLessonCompletions(new Set());
      setCurrentLessonId(null);
    }
  }, [selectedCourse, user]);

  useEffect(() => {
    if (activeTab !== "profile" || !profile) return;
    setProfileForm({
      full_name: profile.full_name || "",
      email: profile.email || user?.email || "",
      phone: profile.phone || "",
      notification_sound_enabled: profile.notification_sound_enabled !== false,
      avatar_url: profile.avatar_url || "",
      current_password: "",
    });
  }, [activeTab, profile, user?.email]);

  async function saveStudentProfile() {
    const full_name = profileForm.full_name.trim();
    if (!full_name) {
      toast({ title: "Name required", description: "Please enter your full name.", variant: "destructive" });
      return;
    }
    const avatarTrim = profileForm.avatar_url.trim();
    const hadAvatar = Boolean(profile?.avatar_url?.trim());
    if (!avatarTrim && !hadAvatar) {
      toast({ title: "Photo required", description: "Upload a profile photo (or paste an image URL) once to finish your profile.", variant: "destructive" });
      return;
    }
    const emailNext = profileForm.email.trim().toLowerCase();
    const emailChanged = emailNext && emailNext !== (user?.email || "").toLowerCase();
    if (emailChanged && !profileForm.current_password) {
      toast({
        title: "Password required",
        description: "Enter your current password to change your email.",
        variant: "destructive",
      });
      return;
    }
    setProfileSaving(true);
    try {
      const body: Record<string, string | boolean> = {
        full_name,
        phone: profileForm.phone.trim(),
        notification_sound_enabled: profileForm.notification_sound_enabled,
      };
      if (avatarTrim) body.avatar_url = avatarTrim;
      if (emailChanged) {
        body.email = emailNext;
        body.current_password = profileForm.current_password;
      }
      await authApi.updateProfile(body);
      await refreshProfile();
      setProfileForm((f) => ({ ...f, current_password: "" }));
      toast({ title: "Profile saved", description: "Your details were updated." });
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Could not update profile.",
        variant: "destructive",
      });
    }
    setProfileSaving(false);
  }

  async function fetchDashNotifications() {
    if (!user) return;
    try {
      const data = await notificationsApi.getMy();
      if (data) {
        const unread = data.filter((n: { is_read?: boolean }) => !n.is_read).length;
        if (dashNotifSoundBoot.current && notifSoundEnabledRef.current) {
          const prev = prevDashUnreadRef.current;
          if (prev !== null && unread > prev) playNotificationChime();
        }
        dashNotifSoundBoot.current = true;
        prevDashUnreadRef.current = unread;
        setDashNotifications(data);
      }
    } catch {
      /* ignore */
    }
  }

  async function fetchStudentOverview() {
    if (!user) return;
    try {
      const data = await analyticsApi.getStudentOverview();
      setWeeklyActivity(Array.isArray(data.weeklyActivity) ? data.weeklyActivity : []);
      setAttendanceRate7d(Number(data.attendanceRate7d) || 0);
    } catch {
      // dashboard can still work without analytics
      setWeeklyActivity([]);
      setAttendanceRate7d(0);
    }
  }

  async function markNotifRead(id: string) {
    try {
      await notificationsApi.markRead(id);
      setDashNotifications(prev => prev.map(n => (n.id === id || n._id === id) ? { ...n, is_read: true } : n));
    } catch { /* ignore */ }
  }

  async function markAllNotifsRead() {
    try {
      await notificationsApi.markAllRead();
      setDashNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch { /* ignore */ }
  }

  async function deleteNotif(id: string) {
    try {
      await notificationsApi.delete(id);
      setDashNotifications((prev) => prev.filter((n) => String(n.id || n._id) !== String(id)));
    } catch { /* ignore */ }
  }

  async function clearAllNotifs() {
    if (!user || !dashNotifications.length) return;
    try {
      await notificationsApi.deleteAll();
      setDashNotifications([]);
    } catch { /* ignore */ }
  }

  function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString("en-IN", { dateStyle: "medium" });
  }

  const notifTypeConfig: Record<string, { icon: any; color: string; label: string }> = {
    info: { icon: Info, color: "bg-primary/10 text-primary", label: "Info" },
    warning: { icon: AlertTriangle, color: "bg-yellow-500/10 text-yellow-600", label: "Warning" },
    success: { icon: CheckCircle, color: "bg-green-500/10 text-green-600", label: "Success" },
    promo: { icon: Gift, color: "bg-purple-500/10 text-purple-600", label: "Promo" },
    announcement: { icon: Megaphone, color: "bg-cyan/10 text-cyan", label: "Announcement" },
    live: { icon: Video, color: "bg-destructive/10 text-destructive", label: "🔴 Live" },
  };

  const unreadNotifCount = dashNotifications.filter(n => !n.is_read).length;
  const filteredDashNotifs = notifFilter === "unread" ? dashNotifications.filter(n => !n.is_read) : dashNotifications;

  async function fetchEnrolledCourses() {
    if (!user) return;
    try {
      const data = await enrollmentsApi.getMy();
      if (data) {
        setEnrolledCourses(
          data.map((e: any) => {
            const course =
              typeof e.course_id === "object" && e.course_id !== null && !Array.isArray(e.course_id)
                ? e.course_id
                : {};
            const cid = course._id ? String(course._id) : String(e.course_id ?? "");
            const lessonTotal =
              typeof e.lesson_count === "number" ? e.lesson_count : course.lessons ?? 0;
            return {
              id: cid,
              title: course.title || "Course",
              instructor: course.instructor || "",
              category: course.category || "general",
              image: course.image_url || categoryImages[course.category as string] || categoryImages["general"],
              progress: e.progress || 0,
              completedLessons: Math.round(((e.progress || 0) / 100) * lessonTotal),
              totalLessons: lessonTotal,
            };
          })
        );
      }
    } catch { /* ignore */ }
  }

  async function fetchCourseLessons(courseId: string) {
    setLessonsLoading(true);
    try {
      const [lessons, completions] = await Promise.all([
        lessonsApi.getByCourse(courseId),
        lessonsApi.getCompletions(courseId),
      ]);
      if (lessons) setCourseLessons(lessons);
      const completedSet = new Set(
        (completions || []).map((c: any) => String(c.lesson_id?._id ?? c.lesson_id))
      );
      setLessonCompletions(completedSet);
      if (lessons) {
        const firstUncompleted = lessons.find(
          (l: any) => !completedSet.has(String(l.id || l._id))
        );
        setCurrentLessonId(
          firstUncompleted?.id || firstUncompleted?._id || lessons[0]?.id || lessons[0]?._id || null
        );
      }
    } catch { /* ignore */ }
    setLessonsLoading(false);
  }

  function isLessonUnlocked(lessonIndex: number): boolean {
    if (lessonIndex === 0) return true;
    const prevLesson = courseLessons[lessonIndex - 1];
    return prevLesson ? lessonCompletions.has(String(prevLesson.id || prevLesson._id)) : false;
  }

  async function markLessonComplete(lessonId: string, courseId: string) {
    if (!user) return;
    try {
      await lessonsApi.complete({ lesson_id: lessonId, course_id: courseId });
      setLessonCompletions((prev) => new Set([...prev, String(lessonId)]));
      fetchEnrolledCourses();
      const currentIdx = courseLessons.findIndex(l => (l.id || l._id) === lessonId);
      if (currentIdx < courseLessons.length - 1) {
        const next = courseLessons[currentIdx + 1];
        setCurrentLessonId(next.id || next._id);
      }
    } catch { /* ignore */ }
  }

  async function fetchMyAttendance() {
    if (!user) return;
    setAttLoading(true);
    try {
      const data = await attendanceApi.getMy();
      if (data) {
        setAttendanceRecords(data);
        const today = new Date().toISOString().slice(0, 10);
        const todayMap: Record<string, string> = {};
        data.forEach((r: any) => {
          const d = new Date(r.attendance_date).toISOString().slice(0, 10);
          if (d === today) {
            const coid = String(r.course_id?._id ?? r.course_id);
            todayMap[coid] = r.status;
          }
        });
        setTodayAttendance(todayMap);
      }
    } catch { /* ignore */ }
    setAttLoading(false);
  }

  async function markSelfAttendance(courseId: string) {
    if (!user) return;
    setMarkingAttendance(courseId);
    try {
      await attendanceApi.markSelf(courseId);
      setTodayAttendance(prev => ({ ...prev, [courseId]: "present" }));
      await fetchMyAttendance();
    } catch { /* ignore */ }
    setMarkingAttendance(null);
  }

  function hasAttendanceToday(courseId: string): boolean {
    const status = todayAttendance[courseId];
    return status === "present" || status === "late" || status === "excused";
  }

  function getAttendanceStats(courseId: string) {
    const courseAtt = attendanceRecords.filter(
      (r: any) => String(r.course_id?._id ?? r.course_id) === String(courseId)
    );
    const total = courseAtt.length;
    const present = courseAtt.filter((r: any) => r.status === "present" || r.status === "late" || r.status === "excused").length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    return { total, present, percentage };
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center"><p>Loading...</p></div>;
  if (!user) return <Navigate to="/auth" />;

  if (profile?.password_change_required && user.role === "student") {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center px-4 pt-20 pb-12">
        <Seo title="Password expired" path="/dashboard" noindex />
        <div className="bg-card rounded-2xl border border-border shadow-tech-lg p-8 max-w-md w-full">
          <div className="flex items-center gap-3 mb-3 text-amber-600 dark:text-amber-400">
            <Lock className="shrink-0" size={28} aria-hidden />
            <h1 className="font-heading text-xl font-bold text-foreground">Login password expired</h1>
          </div>
          <p className="font-sans text-sm text-muted-foreground mb-6">
            Your administrator set an expiry date for your login password, and that date has passed. Only an administrator
            can set a new password for your account. After they reset it, sign in again with the password they give you.
          </p>
          <button type="button" onClick={() => void signOut()} className="btn-accent w-full font-sans">
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <CourseContentProtection>
    <Seo title="Student dashboard" path="/dashboard" noindex />
    <div className="min-h-screen bg-muted/30 pt-20">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        {profile?.access_expires_at && !isAdmin ? (() => {
          const end = new Date(profile.access_expires_at);
          const ms = end.getTime() - Date.now();
          const days = Math.ceil(ms / 86400000);
          if (days >= 0 && days <= 14) {
            return (
              <div className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-sans text-amber-950 dark:text-amber-100">
                Your dashboard access is set to end on{" "}
                <strong>{end.toLocaleDateString(undefined, { dateStyle: "medium" })}</strong>
                {days <= 7 ? " — please contact admin if you need more time." : "."}
              </div>
            );
          }
          return null;
        })() : null}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <Tooltip delayDuration={250}>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-4 min-w-0 cursor-default text-left">
                <UserAvatar
                  src={profile?.avatar_url}
                  name={profile?.full_name || user?.name}
                  className="h-14 w-14 shrink-0 border-2 border-border shadow-sm"
                />
                <div className="min-w-0">
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground">
                    Welcome back, <span className="text-gradient">{profile?.full_name || user?.name || "Student"}</span>
                  </h1>
                  <p className="font-sans text-sm text-muted-foreground mt-1 truncate">{user?.email}</p>
                  {profile?.phone ? (
                    <p className="font-sans text-xs text-muted-foreground mt-0.5">{profile.phone}</p>
                  ) : null}
                  <p className="font-sans text-xs text-muted-foreground mt-0.5">Continue your learning journey</p>
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="start" className="max-w-sm text-left font-sans text-xs">
              <p className="font-semibold">{profile?.full_name || user?.name}</p>
              <p className="text-muted-foreground">{user?.email}</p>
              {profile?.phone ? <p className="text-muted-foreground mt-1">Phone: {profile.phone}</p> : null}
              <p className="text-muted-foreground mt-1 capitalize">Role: {user?.role || "student"}</p>
              {profile?.access_expires_at ? (
                <p className="text-muted-foreground mt-1">
                  Panel access until: {new Date(profile.access_expires_at).toLocaleDateString(undefined, { dateStyle: "long" })}
                </p>
              ) : (
                <p className="text-muted-foreground mt-1">Panel access: no end date set</p>
              )}
            </TooltipContent>
          </Tooltip>
          <div className="flex items-center gap-3">
            <NotificationBar />
            {isAdmin && (
              <Link to="/admin" className="btn-outline text-xs px-4 py-2">Admin Panel</Link>
            )}
            <button onClick={signOut} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-destructive transition-colors">
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Enrolled Courses", value: String(enrolledCourses.length), icon: BookOpen, color: "bg-primary/10 text-primary" },
            { label: "Lessons Done", value: String(enrolledCourses.reduce((s: number, c: any) => s + (c.completedLessons || 0), 0)), icon: CheckCircle, color: "bg-green-500/10 text-green-600" },
            { label: "Hours Learned", value: String(Math.round(enrolledCourses.reduce((s: number, c: any) => s + (c.progress || 0), 0) / 10)), icon: Clock, color: "bg-cyan/10 text-cyan" },
            { label: "Certificates", value: String(enrolledCourses.filter((c: any) => c.progress >= 100).length), icon: Award, color: "bg-accent/10 text-accent" },
          ].map((stat, i) => (
            <div key={i} className="bg-card rounded-xl p-4 shadow-sm border border-border">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${stat.color}`}>
                <stat.icon size={20} />
              </div>
              <p className="font-heading text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="font-sans text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Self Attendance Banner */}
        {!attLoading && enrolledCourses.length > 0 && (
          <div className="bg-card rounded-2xl border border-border p-5 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-heading text-base font-semibold text-foreground flex items-center gap-2">
                <ClipboardCheck size={18} className="text-primary" /> Mark Today's Attendance
              </h3>
              <span className="font-sans text-xs text-muted-foreground">
                {new Date().toLocaleDateString("en-IN", { dateStyle: "medium" })}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {enrolledCourses.map((course: any) => {
                const marked = hasAttendanceToday(course.id);
                return (
                  <div key={course.id} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                    marked ? "border-green-500/30 bg-green-500/5" : "border-yellow-500/30 bg-yellow-500/5"
                  }`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-sans text-sm font-medium text-foreground truncate">{course.title}</p>
                    </div>
                    {marked ? (
                      <span className="text-xs font-semibold text-green-600 bg-green-500/10 px-3 py-1.5 rounded-lg flex items-center gap-1 shrink-0 ml-2">
                        <CheckCircle size={14} /> Present
                      </span>
                    ) : (
                      <button
                        onClick={() => markSelfAttendance(course.id)}
                        disabled={markingAttendance === course.id}
                        className="btn-primary text-xs px-3 py-1.5 shrink-0 ml-2 flex items-center gap-1 disabled:opacity-50"
                      >
                        {markingAttendance === course.id ? "Marking..." : <><Check size={14} /> Mark Present</>}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Attendance Warning */}
        {!attLoading && Object.keys(todayAttendance).length === 0 && enrolledCourses.length > 0 && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6 flex items-start gap-3">
            <AlertTriangle size={20} className="text-yellow-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-sans text-sm font-semibold text-yellow-700">Attendance not marked today</p>
              <p className="font-sans text-xs text-yellow-600 mt-0.5">Mark your attendance above to unlock course videos and live sessions.</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-card rounded-xl p-1 border border-border overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSelectedCourse(null); }}
              className={`flex items-center gap-2 font-sans text-sm font-medium px-4 py-2.5 rounded-lg transition-all whitespace-nowrap ${
                activeTab === tab.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon size={16} /> {tab.label}
            </button>
          ))}
        </div>

        {/* Courses Tab */}
        {activeTab === "courses" && !selectedCourse && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.map((course: any) => {
              const hasAtt = hasAttendanceToday(course.id);
              const stats = getAttendanceStats(course.id);
              return (
                <div key={course.id} className={`bg-card rounded-2xl overflow-hidden border shadow-sm transition-all ${
                  hasAtt ? "border-border hover:shadow-tech cursor-pointer" : "border-yellow-500/30 opacity-80"
                }`} onClick={() => hasAtt ? setSelectedCourse(course.id) : null}>
                  <div className="relative h-40">
                    <img src={course.image} alt={course.title} className="w-full h-full object-cover" />
                    <div className="absolute top-3 left-3 bg-primary/90 text-primary-foreground text-xs font-semibold px-2.5 py-1 rounded-full">{course.category}</div>
                    {!hasAtt && (
                      <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px] flex items-center justify-center">
                        <div className="bg-card border border-yellow-500/30 rounded-xl px-4 py-3 text-center">
                          <Lock size={20} className="text-yellow-600 mx-auto mb-1" />
                          <p className="font-sans text-xs font-semibold text-yellow-700">Attendance Required</p>
                          <p className="font-sans text-[10px] text-yellow-600">Mark attendance to access</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-heading text-base font-semibold text-foreground mb-1 line-clamp-2">{course.title}</h3>
                    <p className="font-sans text-xs text-muted-foreground mb-4">{course.instructor}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span>{course.completedLessons}/{course.totalLessons} lessons</span>
                      <span className="font-semibold text-primary">{course.progress}%</span>
                    </div>
                    <Progress value={course.progress} className="h-2" />
                    {stats.total > 0 && (
                      <div className="flex items-center justify-end mt-3">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          stats.percentage >= 75 ? "bg-green-500/10 text-green-600" : stats.percentage >= 50 ? "bg-yellow-500/10 text-yellow-600" : "bg-destructive/10 text-destructive"
                        }`}>
                          {stats.percentage}% Attendance
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <Link to="/courses" className="bg-card rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center p-8 hover:border-primary transition-colors min-h-[280px]">
              <BookOpen size={32} className="text-muted-foreground mb-3" />
              <p className="font-heading text-base font-semibold text-foreground">Browse More Courses</p>
              <p className="font-sans text-xs text-muted-foreground mt-1">Explore our catalog</p>
            </Link>
          </div>
        )}

        {/* Course Content View */}
        {activeTab === "courses" && selectedCourse && activeCourse && (
          <div>
            <button onClick={() => setSelectedCourse(null)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6 transition-colors">
              ← Back to My Courses
            </button>

            {!hasAttendanceToday(activeCourse.id) ? (
              <div className="bg-card rounded-2xl border-2 border-yellow-500/30 p-12 text-center">
                <Lock size={48} className="text-yellow-600 mx-auto mb-4" />
                <h3 className="font-heading text-xl font-bold text-foreground mb-2">Access Restricted</h3>
                <p className="font-sans text-sm text-muted-foreground max-w-md mx-auto">
                  Your attendance has not been marked for today. Mark your attendance from the dashboard to access course content.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                  {/* Video Player */}
                  <div className="bg-secondary rounded-2xl aspect-video flex items-center justify-center mb-6 relative overflow-hidden">
                    {currentLesson?.video_url ? (
                      isProtectedLessonUpload(currentLesson.video_url) && session ? (
                        <video
                          key={String(currentLesson.id || currentLesson._id)}
                          ref={videoRef}
                          src={buildLessonStreamUrl(String(currentLesson.id || currentLesson._id), session)}
                          controls
                          className="w-full h-full object-contain"
                          controlsList="nodownload noplaybackrate noremoteplayback"
                          disablePictureInPicture
                          playsInline
                          onContextMenu={(e) => e.preventDefault()}
                          onError={() => {
                            toast({
                              title: "Video could not play",
                              description:
                                "Try refreshing. After upload, the server converts video to browser-friendly MP4 when FFmpeg is installed (see deployment README). Otherwise ask your admin to export H.264 + AAC in .mp4.",
                              variant: "destructive",
                            });
                          }}
                          onEnded={() => {
                            if (currentLesson && !lessonCompletions.has(String(currentLesson.id || currentLesson._id))) {
                              markLessonComplete(currentLesson.id || currentLesson._id, activeCourse.id);
                            }
                          }}
                        />
                      ) : (
                        <div className="relative z-10 text-center px-4 max-w-lg mx-auto">
                          <Lock className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                          <p className="font-sans text-sm text-secondary-foreground">
                            This lesson is not using a protected file uploaded by your school. For security, only
                            administrator-uploaded videos play here (not YouTube or external links). Ask your admin to
                            attach an MP4 or WebM file to this lesson.
                          </p>
                        </div>
                      )
                    ) : (
                      <>
                        <img src={activeCourse.image} alt="" className="absolute inset-0 w-full h-full object-cover opacity-30" />
                        <div className="relative z-10 text-center">
                          <div className="w-20 h-20 bg-primary/90 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Play size={32} className="text-primary-foreground ml-1" />
                          </div>
                          <p className="font-heading text-lg font-semibold text-secondary-foreground">
                            {currentLesson?.title || "Select a lesson"}
                          </p>
                          <p className="font-sans text-sm text-secondary-foreground/60">
                            {currentLesson ? "No video uploaded yet" : "Choose a lesson to start"}
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  {currentLesson &&
                    isProtectedLessonPdf(currentLesson.notes_pdf_url) &&
                    session && (
                      <div className="mb-4 space-y-3">
                        <div>
                          <a
                            href={buildLessonNotesPdfUrl(String(currentLesson.id || currentLesson._id), session)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-primary hover:bg-muted/50 transition-colors"
                          >
                            <FileText size={18} /> Open lesson notes (new tab)
                          </a>
                          <p className="font-sans text-[11px] text-muted-foreground mt-2">
                            Inline viewer below uses the same secure link as the video player.
                          </p>
                        </div>
                        <div className="rounded-xl border border-border overflow-hidden bg-muted/20 min-h-[320px]">
                          <iframe
                            title={`Notes: ${currentLesson.title || "lesson"}`}
                            className="w-full h-[min(70vh,640px)] border-0 bg-background"
                            src={buildLessonNotesPdfUrl(String(currentLesson.id || currentLesson._id), session)}
                          />
                        </div>
                      </div>
                    )}

                  {/* Current lesson info */}
                  {currentLesson && (
                    <div className="flex items-center justify-between bg-card rounded-xl border border-border p-4 mb-4">
                      <div>
                        <p className="font-sans text-sm font-semibold text-foreground">{currentLesson.title}</p>
                        <p className="font-sans text-xs text-muted-foreground">{currentLesson.duration || "—"} • Lesson {courseLessons.findIndex(l => (l.id || l._id) === (currentLesson.id || currentLesson._id)) + 1}/{courseLessons.length}</p>
                      </div>
                      {!lessonCompletions.has(String(currentLesson.id || currentLesson._id)) ? (
                        <button
                          onClick={() => markLessonComplete(currentLesson.id || currentLesson._id, activeCourse.id)}
                          className="btn-primary text-xs px-4 py-2 flex items-center gap-1.5"
                        >
                          <CheckCircle size={14} /> Mark Complete
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-green-600 bg-green-500/10 px-3 py-1.5 rounded-lg flex items-center gap-1">
                          <CheckCircle size={14} /> Completed
                        </span>
                      )}
                    </div>
                  )}

                  <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Course Content</h3>
                  {lessonsLoading ? (
                    <p className="text-sm text-muted-foreground">Loading lessons...</p>
                  ) : courseLessons.length === 0 ? (
                    <div className="bg-card rounded-xl border border-border p-8 text-center">
                      <BookOpen size={28} className="text-muted-foreground mx-auto mb-2" />
                      <p className="font-sans text-sm text-muted-foreground">No lessons added yet. Check back later.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {courseLessons.map((lesson: any, i: number) => {
                        const lid = String(lesson.id || lesson._id);
                        const completed = lessonCompletions.has(lid);
                        const unlocked = isLessonUnlocked(i);
                        const isCurrent = currentLessonId === lid;
                        return (
                          <div
                            key={lid}
                            onClick={() => unlocked && setCurrentLessonId(lid)}
                            className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
                              isCurrent ? "bg-primary/10 border-primary/40 ring-1 ring-primary/20" :
                              completed ? "bg-primary/5 border-primary/20 cursor-pointer" :
                              unlocked ? "bg-card border-border hover:border-primary/30 cursor-pointer" :
                              "bg-muted/30 border-border/50 opacity-60"
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                              completed ? "bg-primary text-primary-foreground" :
                              unlocked ? "bg-muted text-muted-foreground" :
                              "bg-muted/50 text-muted-foreground/50"
                            }`}>
                              {completed ? <CheckCircle size={16} /> : unlocked ? <span className="text-xs font-semibold">{i + 1}</span> : <Lock size={14} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`font-sans text-sm font-medium ${completed || unlocked ? "text-foreground" : "text-muted-foreground"}`}>{lesson.title}</p>
                              <p className="font-sans text-xs text-muted-foreground">{lesson.duration || "—"}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                              {lesson.video_url && unlocked && <Video size={14} className="text-primary" aria-hidden />}
                              {unlocked &&
                                lesson.notes_pdf_url &&
                                isProtectedLessonPdf(lesson.notes_pdf_url) &&
                                session && (
                                  <a
                                    href={buildLessonNotesPdfUrl(lid, session)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-md bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 hover:bg-cyan-500/25"
                                  >
                                    PDF
                                  </a>
                                )}
                            </div>
                            {!unlocked && <Lock size={14} className="text-muted-foreground shrink-0" />}
                            {unlocked && <ChevronRight size={16} className="text-muted-foreground shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {session &&
                    courseLessons.some(
                      (l: any) => l.notes_pdf_url && isProtectedLessonPdf(l.notes_pdf_url)
                    ) && (
                      <div className="mt-6 bg-card rounded-xl border border-cyan-500/25 p-5">
                        <h3 className="font-heading text-base font-semibold text-foreground mb-1 flex items-center gap-2">
                          <FileText size={18} className="text-cyan-600" /> All lesson PDF notes
                        </h3>
                        <p className="font-sans text-xs text-muted-foreground mb-4">
                          One place to open every PDF attached to this course (same access as the video player).
                        </p>
                        <ul className="space-y-2">
                          {courseLessons.map((lesson: any, i: number) => {
                            const lid = String(lesson.id || lesson._id);
                            if (!lesson.notes_pdf_url || !isProtectedLessonPdf(lesson.notes_pdf_url)) return null;
                            const unlocked = isLessonUnlocked(i);
                            if (!unlocked) return null;
                            return (
                              <li key={lid}>
                                <a
                                  href={buildLessonNotesPdfUrl(lid, session)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-sans text-sm text-primary hover:underline flex items-center gap-2"
                                >
                                  <FileText size={14} className="text-cyan-600 shrink-0" />
                                  <span>{lesson.title}</span>
                                  <span className="text-xs text-muted-foreground">(PDF)</span>
                                </a>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                  <div className="mt-6"><QuizTaker courseId={activeCourse.id} /></div>
                  <div className="mt-6"><DiscussionForum courseId={activeCourse.id} /></div>
                  <div className="mt-6">
                    <h3 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                      <Star size={20} className="text-accent" /> Course Reviews
                    </h3>
                    <CourseReviews courseId={activeCourse.id} />
                  </div>

                  {currentLesson?.content && (
                    <div className="mt-6 bg-card rounded-xl border border-border p-6">
                      <h4 className="font-heading text-base font-semibold text-foreground mb-3">Lesson Notes</h4>
                      <div className="font-sans text-sm text-muted-foreground whitespace-pre-wrap">{currentLesson.content}</div>
                    </div>
                  )}
                </div>
                <div>
                  <div className="bg-card rounded-2xl border border-border p-5 sticky top-24">
                    <h3 className="font-heading text-base font-semibold text-foreground mb-4">{activeCourse.title}</h3>
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-semibold text-primary">{activeCourse.progress}%</span>
                    </div>
                    <Progress value={activeCourse.progress} className="h-2 mb-4" />
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Completed</span><span className="text-foreground font-medium">{lessonCompletions.size}/{courseLessons.length} lessons</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Remaining</span><span className="text-foreground font-medium">{courseLessons.length - lessonCompletions.size} lessons</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Instructor</span><span className="text-foreground font-medium">{activeCourse.instructor}</span></div>
                    </div>
                    {activeCourse.progress >= 100 && (
                      <button onClick={() => setActiveTab("certificates")} className="btn-accent w-full mt-4 text-sm flex items-center justify-center gap-2">
                        <Award size={16} /> View Certificate
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live Sessions Tab */}
        {activeTab === "live" && <LiveSessions attendanceMap={todayAttendance} />}

        {/* Notifications Tab */}
        {activeTab === "notifications" && (
          <div className="space-y-6">
            <div className="bg-card rounded-2xl border border-border p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Bell size={24} className="text-primary" />
                  </div>
                  <div>
                    <h3 className="font-heading text-xl font-bold text-foreground">Notifications</h3>
                    <p className="font-sans text-sm text-muted-foreground">
                      {unreadNotifCount > 0 ? `${unreadNotifCount} unread notification${unreadNotifCount > 1 ? "s" : ""}` : "All caught up!"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {unreadNotifCount > 0 && (
                    <button onClick={markAllNotifsRead} className="flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 bg-primary/5 hover:bg-primary/10 px-4 py-2 rounded-xl transition-colors">
                      <CheckCheck size={16} /> Mark all read
                    </button>
                  )}
                  {dashNotifications.length > 0 && (
                    <button onClick={clearAllNotifs} className="flex items-center gap-1.5 text-sm font-medium text-destructive hover:text-destructive/80 bg-destructive/5 hover:bg-destructive/10 px-4 py-2 rounded-xl transition-colors">
                      <Trash2 size={16} /> Clear all
                    </button>
                  )}
                </div>
              </div>
              <div className="flex gap-1 bg-muted rounded-xl p-1 w-fit">
                <button onClick={() => setNotifFilter("all")} className={`text-sm font-sans font-medium px-4 py-2 rounded-lg transition-all ${notifFilter === "all" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>All ({dashNotifications.length})</button>
                <button onClick={() => setNotifFilter("unread")} className={`text-sm font-sans font-medium px-4 py-2 rounded-lg transition-all ${notifFilter === "unread" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Unread ({unreadNotifCount})</button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total", value: dashNotifications.length, icon: Bell, color: "bg-primary/10 text-primary" },
                { label: "Unread", value: unreadNotifCount, icon: Info, color: "bg-cyan/10 text-cyan" },
                { label: "Live Alerts", value: dashNotifications.filter(n => n.type === "live").length, icon: Video, color: "bg-destructive/10 text-destructive" },
                { label: "Announcements", value: dashNotifications.filter(n => n.type === "announcement" || n.type === "info").length, icon: Megaphone, color: "bg-accent/10 text-accent" },
              ].map((stat, i) => (
                <div key={i} className="bg-card rounded-xl p-4 border border-border">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${stat.color}`}><stat.icon size={18} /></div>
                  <p className="font-heading text-2xl font-bold text-foreground">{stat.value}</p>
                  <p className="font-sans text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              {filteredDashNotifs.length === 0 ? (
                <div className="p-16 text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4"><Bell size={28} className="text-muted-foreground" /></div>
                  <p className="font-heading text-lg font-semibold text-foreground mb-1">{notifFilter === "unread" ? "All caught up! 🎉" : "No notifications yet"}</p>
                  <p className="font-sans text-sm text-muted-foreground">{notifFilter === "unread" ? "You've read all your notifications." : "You'll receive notifications here."}</p>
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {filteredDashNotifs.map(notif => {
                    const nid = notif.id || notif._id;
                    const config = notifTypeConfig[notif.type] || notifTypeConfig.info;
                    const Icon = config.icon;
                    return (
                      <div key={nid} className={`flex items-start gap-4 p-5 transition-all hover:bg-muted/30 group ${!notif.is_read ? "bg-primary/[0.03] border-l-3 border-l-primary" : "border-l-3 border-l-transparent"}`}>
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${config.color}`}><Icon size={20} /></div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className={`font-sans text-sm text-foreground leading-snug ${!notif.is_read ? "font-bold" : "font-medium"}`}>{notif.title}</p>
                            {!notif.is_read && <span className="w-2.5 h-2.5 bg-primary rounded-full shrink-0 animate-pulse" />}
                          </div>
                          <p className="font-sans text-sm text-muted-foreground leading-relaxed">{notif.message}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${config.color}`}>{config.label}</span>
                            <span className="font-sans text-xs text-muted-foreground">{timeAgo(notif.created_at)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          {!notif.is_read && (
                            <button onClick={() => markNotifRead(nid)} className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors" title="Mark as read">
                              <Check size={16} />
                            </button>
                          )}
                          <button onClick={() => deleteNotif(nid)} className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Attendance Tab */}
        {activeTab === "attendance" && (
          <div className="space-y-6">
            <div className="bg-card rounded-2xl border border-border p-6">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Check size={20} className="text-primary" /> Mark Attendance — {new Date().toLocaleDateString("en-IN", { dateStyle: "medium" })}
              </h3>
              {enrolledCourses.length === 0 ? (
                <p className="font-sans text-sm text-muted-foreground">No enrolled courses found.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {enrolledCourses.map((course: any) => {
                    const marked = hasAttendanceToday(course.id);
                    return (
                      <div key={course.id} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${marked ? "border-green-500/30 bg-green-500/5" : "border-border bg-muted/30"}`}>
                        <p className="font-sans text-sm font-medium text-foreground">{course.title}</p>
                        {marked ? (
                          <span className="text-xs font-semibold text-green-600 bg-green-500/10 px-3 py-1.5 rounded-lg flex items-center gap-1"><CheckCircle size={14} /> Present ✓</span>
                        ) : (
                          <button onClick={() => markSelfAttendance(course.id)} disabled={markingAttendance === course.id} className="btn-primary text-xs px-4 py-2 flex items-center gap-1 disabled:opacity-50">
                            {markingAttendance === course.id ? "Marking..." : <><Check size={14} /> Mark Present</>}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-card rounded-2xl border border-border p-6">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Calendar size={20} className="text-primary" /> Today's Status
              </h3>
              {Object.keys(todayAttendance).length === 0 ? (
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-start gap-3">
                  <AlertTriangle size={18} className="text-yellow-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-sans text-sm font-semibold text-yellow-700">Not marked yet</p>
                    <p className="font-sans text-xs text-yellow-600">Use the section above to mark your attendance.</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(todayAttendance).map(([courseId, status]) => {
                    const course = enrolledCourses.find((c: any) => c.id === courseId);
                    return (
                      <div key={courseId} className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border">
                        <p className="font-sans text-sm font-medium text-foreground">{course?.title || courseId}</p>
                        <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize ${
                          status === "present" ? "bg-green-500/10 text-green-600" : status === "absent" ? "bg-destructive/10 text-destructive" : status === "late" ? "bg-yellow-500/10 text-yellow-600" : "bg-blue-500/10 text-blue-600"
                        }`}>{status}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              <div className="p-6 border-b border-border"><h3 className="font-heading text-lg font-semibold text-foreground">Attendance History</h3></div>
              {attendanceRecords.length === 0 ? (
                <div className="p-12 text-center">
                  <ClipboardCheck size={32} className="text-muted-foreground mx-auto mb-3" />
                  <p className="font-sans text-sm text-muted-foreground">No attendance records yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/30">
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Date</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-left p-4">Course</th>
                        <th className="font-sans text-xs text-muted-foreground uppercase text-center p-4">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceRecords.map((record: any) => (
                        <tr key={record.id || record._id} className="border-b border-border/50">
                          <td className="p-4 font-sans text-sm text-foreground">
                            {record.attendance_date
                              ? new Date(record.attendance_date).toLocaleString("en-IN", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })
                              : "—"}
                          </td>
                          <td className="p-4 font-sans text-sm text-foreground">
                            {record.course_id?.title || record.courses?.title || record.course_title || "—"}
                          </td>
                          <td className="p-4 text-center">
                            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                              record.status === "present" ? "bg-green-500/10 text-green-600" : record.status === "absent" ? "bg-destructive/10 text-destructive" : record.status === "late" ? "bg-yellow-500/10 text-yellow-600" : "bg-blue-500/10 text-blue-600"
                            }`}>{record.status}</span>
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

        {/* Progress Tab */}
        {activeTab === "progress" && (
          <div className="space-y-6">
            <div className="bg-card rounded-2xl border border-border p-6">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-6">Learning Progress</h3>
              {enrolledCourses.map((course: any) => (
                <div key={course.id} className="mb-6 last:mb-0">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-sans text-sm font-medium text-foreground">{course.title}</p>
                    <span className="font-sans text-sm font-semibold text-primary">{course.progress}%</span>
                  </div>
                  <Progress value={course.progress} className="h-3" />
                  <p className="font-sans text-xs text-muted-foreground mt-1">{course.completedLessons} of {course.totalLessons} lessons completed</p>
                </div>
              ))}
            </div>
            <div className="bg-card rounded-2xl border border-border p-6">
              <div className="flex items-center justify-between mb-4 gap-3">
                <h3 className="font-heading text-lg font-semibold text-foreground">Weekly Activity</h3>
                <span className="text-xs font-sans text-muted-foreground">
                  Attendance (7d): <span className="font-semibold text-foreground">{attendanceRate7d}%</span>
                </span>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {(weeklyActivity.length ? weeklyActivity : Array.from({ length: 7 }).map((_, i) => ({ date: "", count: 0 }))).map((d, i) => {
                  const dt = d.date ? new Date(d.date) : new Date(Date.now() - (6 - i) * 86400000);
                  const label = dt.toLocaleDateString("en-IN", { weekday: "short" });
                  const max = Math.max(...weeklyActivity.map((x) => x.count), 1);
                  const pct = Math.round((Number(d.count || 0) / max) * 100);
                  return (
                    <div key={`${label}_${i}`} className="text-center">
                      <div className="bg-muted rounded-lg overflow-hidden h-24 flex flex-col justify-end mb-1">
                        <div className="bg-primary/80 rounded-t-sm transition-all" style={{ height: `${pct}%`, minHeight: "4px" }} />
                      </div>
                      <p className="font-sans text-xs text-muted-foreground">{label}</p>
                      <p className="font-sans text-xs font-semibold text-foreground">{Number(d.count || 0)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Certificates Tab */}
        {activeTab === "certificates" && (
          <div className="space-y-6">
            <div className="bg-card rounded-2xl border border-border p-6">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                <Award size={20} className="text-primary" /> Your Certificates
              </h3>
              <p className="font-sans text-sm text-muted-foreground mb-6">Professional PDF certificates with QR code verification</p>
              {enrolledCourses.filter((c: any) => c.progress >= 100).length === 0 ? (
                <div className="bg-muted/30 rounded-2xl border-2 border-dashed border-border p-12 text-center flex flex-col items-center justify-center">
                  <Lock size={32} className="text-muted-foreground mb-3" />
                  <p className="font-sans text-sm text-muted-foreground">Complete all lessons in a course to earn a certificate</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {enrolledCourses.filter((c: any) => c.progress >= 100).map((course: any) => (
                    <CertificateGenerator key={course.id} course={course} studentName={profile?.full_name || "Student"} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === "profile" && (
          <div className="max-w-2xl">
            <div className="bg-card rounded-2xl border border-border p-6">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-2">Profile Settings</h3>
              <p className="font-sans text-sm text-muted-foreground mb-6">
                Update your name, email, phone, and photo. To change email, enter your current password. Add a photo once
                if you do not have one yet; after that you can save name or phone without re-uploading. Password changes are handled by an administrator only, including when your login password has expired.
              </p>
              <div className="space-y-5">
                <CmsImageUpload
                  label="Profile photo (required)"
                  value={profileForm.avatar_url}
                  onChange={(url) => setProfileForm((f) => ({ ...f, avatar_url: url }))}
                  previewSize={96}
                />
                <div>
                  <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Full Name</label>
                  <input
                    className="input-field"
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm((f) => ({ ...f, full_name: e.target.value }))}
                    placeholder="Your name"
                    maxLength={120}
                  />
                </div>
                <div>
                  <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Email</label>
                  <input
                    type="email"
                    className="input-field"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value.trim() }))}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </div>
                {profileForm.email.trim().toLowerCase() !== (user?.email || "").toLowerCase() ? (
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
                      Current password (required to change email)
                    </label>
                    <input
                      type="password"
                      className="input-field"
                      value={profileForm.current_password}
                      onChange={(e) => setProfileForm((f) => ({ ...f, current_password: e.target.value }))}
                      placeholder="Your account password"
                      autoComplete="current-password"
                    />
                  </div>
                ) : null}
                <div>
                  <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Phone</label>
                  <input
                    className="input-field"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="Add phone number"
                    maxLength={32}
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="rounded border-border"
                    checked={profileForm.notification_sound_enabled}
                    onChange={(e) => setProfileForm((f) => ({ ...f, notification_sound_enabled: e.target.checked }))}
                  />
                  <span className="font-sans text-sm text-foreground">Sound for new notifications and chat alerts</span>
                </label>
                <button type="button" onClick={saveStudentProfile} disabled={profileSaving} className="btn-primary text-sm disabled:opacity-50">
                  {profileSaving ? "Saving…" : "Save profile"}
                </button>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
    </CourseContentProtection>
  );
}