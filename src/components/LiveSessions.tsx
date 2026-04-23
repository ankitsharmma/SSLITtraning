import { useState, useEffect } from "react";
import { liveSessionsApi, enrollmentsApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { playSessionSoonAlarm } from "@/lib/notificationSound";
import { Video, Clock, Users, ExternalLink, Calendar, Wifi, WifiOff, BookOpen, Lock, AlertTriangle } from "lucide-react";

interface LiveSession {
  id: string;
  _id?: string;
  title: string;
  description: string;
  instructor_name: string;
  session_url: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  course_id: string;
  courses?: { title: string; image_url: string } | null;
  course_title?: string;
}

interface LiveSessionsProps {
  attendanceMap?: Record<string, string>;
}

export default function LiveSessions({ attendanceMap = {} }: LiveSessionsProps) {
  const { user, isAdmin, profile } = useAuth();
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const [filter, setFilter] = useState<string>("all");
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);

  useEffect(() => {
    if (user && !isAdmin) setFilter("my");
  }, [user, isAdmin]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchEnrollments();
    fetchSessions();
  }, [user]);

  async function fetchEnrollments() {
    try {
      const data = await enrollmentsApi.getMy();
      if (data) {
        setEnrolledCourseIds(
          data
            .map((e: any) => {
              const cid = e.course_id?._id ?? e.course_id;
              return cid ? String(cid) : "";
            })
            .filter(Boolean)
        );
      }
    } catch { /* ignore */ }
  }

  async function fetchSessions() {
    try {
      const data = await liveSessionsApi.getAll();
      if (data) {
        setSessions(
          data.map((s: any) => {
            const cid = s.course_id;
            const idStr =
              cid && typeof cid === "object" && cid._id ? String(cid._id) : String(cid ?? "");
            const titleFromPop =
              cid && typeof cid === "object" && "title" in cid ? (cid as { title?: string }).title : undefined;
            return {
              ...s,
              course_id: idStr,
              course_title: s.course_title || titleFromPop || s.courses?.title,
            };
          })
        );
      }
    } catch { /* ignore */ }
    setLoading(false);
  }

  function getSessionStatus(session: LiveSession) {
    const start = new Date(session.scheduled_at);
    const end = new Date(start.getTime() + session.duration_minutes * 60000);
    if (now >= start && now <= end) return "live";
    if (now < start) return "upcoming";
    return "ended";
  }

  function getCountdown(scheduledAt: string) {
    const diff = new Date(scheduledAt).getTime() - now.getTime();
    if (diff <= 0) return null;
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    if (hours > 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("en-IN", {
      weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
    });
  }

  function hasAttendanceForCourse(courseId: string | unknown): boolean {
    const key = String(courseId);
    const status = attendanceMap[key];
    return status === "present" || status === "late" || status === "excused";
  }

  function isGoogleMeetUrl(url: string): boolean {
    return url.includes("meet.google.com");
  }

  useEffect(() => {
    const liveSession = sessions.find(s => {
      const start = new Date(s.scheduled_at);
      const diffMs = start.getTime() - now.getTime();
      return (
        diffMs >= 0 &&
        diffMs <= 60000 &&
        s.session_url &&
        enrolledCourseIds.includes(s.course_id) &&
        hasAttendanceForCourse(s.course_id)
      );
    });
    if (liveSession && liveSession.session_url) {
      const key = `auto-joined-${liveSession.id || liveSession._id}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "true");
        if (confirm(`🔴 Live class "${liveSession.title}" is starting now! Join now?`)) {
          window.open(liveSession.session_url, "_blank");
        }
      }
    }
  }, [now, sessions, enrolledCourseIds, attendanceMap]);

  useEffect(() => {
    if (!user || isAdmin || profile?.notification_sound_enabled === false) return;
    const soon = sessions.find((s) => {
      if (!enrolledCourseIds.includes(String(s.course_id))) return false;
      const start = new Date(s.scheduled_at).getTime();
      const diffMs = start - now.getTime();
      return diffMs >= 14 * 60 * 1000 && diffMs <= 20 * 60 * 1000;
    });
    if (!soon) return;
    const sid = String(soon.id || soon._id || "");
    const key = `live-soon-sound-${sid}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    playSessionSoonAlarm();
  }, [now, sessions, enrolledCourseIds, user, isAdmin, profile?.notification_sound_enabled]);

  const filteredSessions = sessions.filter(s => {
    if (filter === "all") return true;
    if (filter === "live") return getSessionStatus(s) === "live";
    if (filter === "upcoming") return getSessionStatus(s) === "upcoming";
    if (filter === "my") return enrolledCourseIds.includes(String(s.course_id));
    return true;
  });

  const displaySessions = filteredSessions.length > 0 || sessions.length > 0 ? filteredSessions : [];

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-card rounded-2xl border border-border p-6 animate-pulse">
            <div className="h-5 bg-muted rounded w-1/3 mb-3" />
            <div className="h-4 bg-muted rounded w-2/3 mb-2" />
            <div className="h-4 bg-muted rounded w-1/4" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 flex-wrap">
        {[
          ...(isAdmin ? [{ id: "all", label: "All Sessions" }] : []),
          { id: "live", label: "🔴 Live Now" },
          { id: "upcoming", label: "Upcoming" },
          { id: "my", label: "My courses only" },
        ].map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`text-xs px-4 py-2 rounded-lg font-sans font-medium transition-all ${
              filter === f.id ? "bg-primary text-primary-foreground" : "bg-card border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {displaySessions.some(s => getSessionStatus(s) === "live") && (
        <div className="bg-gradient-to-r from-destructive/10 to-accent/10 rounded-2xl border-2 border-destructive/30 p-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive" />
            </span>
            <span className="font-heading text-sm font-bold text-destructive uppercase tracking-wider">Live Now</span>
          </div>
          {displaySessions.filter(s => getSessionStatus(s) === "live").map(session => {
            const sid = session.id || session._id;
            const isEnrolled = enrolledCourseIds.includes(session.course_id) || !session.course_id;
            const hasAtt = hasAttendanceForCourse(session.course_id);
            const isMeet = isGoogleMeetUrl(session.session_url || "");
            const courseTitle = session.course_title || session.courses?.title;
            return (
              <div key={sid} className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-2 last:mb-0">
                <div>
                  <h3 className="font-heading text-lg font-bold text-foreground">{session.title}</h3>
                  <p className="font-sans text-sm text-muted-foreground">
                    {courseTitle && <span className="text-primary font-medium">{courseTitle}</span>}
                    {courseTitle && " • "}{session.instructor_name} • {session.duration_minutes} min
                  </p>
                </div>
                {!isEnrolled ? (
                  <span className="text-xs text-muted-foreground bg-muted px-3 py-2 rounded-lg">Not enrolled</span>
                ) : !hasAtt ? (
                  <span className="text-xs text-yellow-600 bg-yellow-500/10 px-3 py-2 rounded-lg flex items-center gap-1">
                    <Lock size={12} /> Attendance required
                  </span>
                ) : (
                  <button
                    onClick={() => session.session_url ? window.open(session.session_url, "_blank") : alert("Session URL not yet set by admin")}
                    className="btn-accent flex items-center gap-2 text-sm"
                  >
                    {isMeet ? <><Video size={16} /> Join Google Meet</> : <><Video size={16} /> Join Live Class</>}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-3">
        {displaySessions.map(session => {
          const sid = session.id || session._id;
          const status = getSessionStatus(session);
          const countdown = getCountdown(session.scheduled_at);
          const isEnrolled = enrolledCourseIds.includes(session.course_id) || !session.course_id;
          const hasAtt = hasAttendanceForCourse(session.course_id);
          const isMeet = isGoogleMeetUrl(session.session_url || "");
          const courseTitle = session.course_title || session.courses?.title;

          return (
            <div
              key={sid}
              className={`bg-card rounded-2xl border p-5 transition-all ${
                status === "live" ? "border-destructive/40 shadow-lg" :
                status === "upcoming" ? "border-primary/20 hover:border-primary/40" :
                "border-border opacity-60"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  status === "live" ? "bg-destructive/10 text-destructive" :
                  status === "upcoming" ? "bg-primary/10 text-primary" :
                  "bg-muted text-muted-foreground"
                }`}>
                  {status === "live" ? <Wifi size={22} /> : status === "upcoming" ? <Video size={22} /> : <WifiOff size={22} />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h4 className="font-heading text-base font-semibold text-foreground">{session.title}</h4>
                    {status === "live" && <span className="bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Live</span>}
                    {status === "ended" && <span className="bg-muted text-muted-foreground text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Ended</span>}
                    {!isEnrolled && <span className="bg-accent/10 text-accent text-[10px] font-bold px-2 py-0.5 rounded-full">Not Enrolled</span>}
                    {isEnrolled && !hasAtt && status !== "ended" && (
                      <span className="bg-yellow-500/10 text-yellow-600 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                        <Lock size={8} /> No Attendance
                      </span>
                    )}
                    {isMeet && <span className="bg-green-500/10 text-green-600 text-[10px] font-bold px-2 py-0.5 rounded-full">Google Meet</span>}
                  </div>

                  {courseTitle && (
                    <p className="font-sans text-xs text-primary font-medium mb-1 flex items-center gap-1">
                      <BookOpen size={12} /> {courseTitle}
                    </p>
                  )}

                  <p className="font-sans text-sm text-muted-foreground mb-2 line-clamp-2">{session.description}</p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Users size={12} /> {session.instructor_name}</span>
                    <span className="flex items-center gap-1"><Clock size={12} /> {session.duration_minutes} min</span>
                    <span className="flex items-center gap-1"><Calendar size={12} /> {formatDate(session.scheduled_at)}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  {status === "live" && isEnrolled && hasAtt && (
                    <button onClick={() => session.session_url ? window.open(session.session_url, "_blank") : alert("Session URL not yet set")} className="btn-accent text-xs px-5 py-2 flex items-center gap-1.5">
                      <ExternalLink size={14} /> {isMeet ? "Join Meet" : "Join Now"}
                    </button>
                  )}
                  {status === "live" && isEnrolled && !hasAtt && (
                    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg px-3 py-2 text-center">
                      <Lock size={14} className="text-yellow-600 mx-auto mb-1" />
                      <p className="text-[10px] text-yellow-600 font-semibold">Attendance Required</p>
                    </div>
                  )}
                  {status === "upcoming" && countdown && (
                    <div className="text-right">
                      <p className="font-mono text-lg font-bold text-primary">{countdown}</p>
                      <p className="font-sans text-[10px] text-muted-foreground uppercase">Starts in</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {displaySessions.length === 0 && (
          <div className="bg-card rounded-2xl border border-border p-8 text-center">
            <Video size={32} className="text-muted-foreground mx-auto mb-3" />
            <p className="font-sans text-sm text-muted-foreground">
              {filter === "my" ? "No live sessions for your enrolled courses" : "No sessions found"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
