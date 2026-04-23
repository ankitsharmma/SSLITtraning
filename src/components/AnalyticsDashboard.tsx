import { useState, useEffect } from "react";
import { analyticsApi } from "@/lib/api";
import { BarChart3, TrendingUp, Users, BookOpen, DollarSign, UserCheck, Award, Clock } from "lucide-react";

export default function AnalyticsDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalEnrollments: 0,
    totalCourses: 0,
    activeCourses: 0,
    activeStudents: 0,
    completionRate: 0,
    avgProgress: 0,
    totalRevenue: 0,
  });
  const [enrollmentsByMonth, setEnrollmentsByMonth] = useState<any[]>([]);
  const [courseStats, setCourseStats] = useState<any[]>([]);
  const [recentEnrollments, setRecentEnrollments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => { fetchAnalytics(); }, []);

  async function fetchAnalytics() {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await analyticsApi.getDashboard();
      if (data) {
        setStats({
          totalStudents: data.totalStudents ?? 0,
          totalEnrollments: data.totalEnrollments ?? 0,
          totalCourses: data.totalCourses ?? 0,
          activeCourses: data.activeCourses ?? 0,
          activeStudents: data.activeStudents ?? 0,
          completionRate: data.completionRate ?? 0,
          avgProgress: data.avgProgress ?? 0,
          totalRevenue: Number(data.totalRevenue) || 0,
        });
        setEnrollmentsByMonth(
          (data.monthlyEnrollments || []).map((m: any) => ({
            month: m._id || m.month,
            count: m.count ?? 0,
          }))
        );
        setCourseStats(data.courseStats || []);
        setRecentEnrollments(
          (data.recentEnrollments || []).map((e: any) => ({
            student_name: e.user_id?.full_name || e.student_name || "Student",
            course_title: e.course_id?.title || e.course_title || "Course",
            progress: e.progress ?? 0,
            enrolled_at: e.enrolled_at || e.createdAt,
            course_price: e.course_id?.price ?? e.course_price ?? 0,
          }))
        );
      }
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load analytics. Check that you are logged in as admin and the API is running.");
    }
    setLoading(false);
  }

  if (loading) return <div className="animate-pulse space-y-4"><div className="h-24 bg-muted rounded-xl" /><div className="h-24 bg-muted rounded-xl" /></div>;

  if (loadError) {
    return (
      <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-6 text-center">
        <p className="font-sans text-sm text-foreground mb-2">{loadError}</p>
        <button type="button" className="btn-primary text-sm mt-2" onClick={() => fetchAnalytics()}>
          Retry
        </button>
      </div>
    );
  }

  const maxEnroll = Math.max(...enrollmentsByMonth.map((m: any) => m.count), 1);

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
        <BarChart3 size={24} className="text-primary" /> Analytics Dashboard
      </h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Total Revenue", value: `$${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: "bg-green-500/10 text-green-600" },
          { label: "Total Students", value: stats.totalStudents.toLocaleString(), icon: Users, color: "bg-primary/10 text-primary" },
          { label: "Enrollments", value: stats.totalEnrollments.toLocaleString(), icon: UserCheck, color: "bg-accent/10 text-accent" },
          { label: "Completion Rate", value: `${stats.completionRate}%`, icon: Award, color: "bg-cyan/10 text-cyan" },
        ].map((s, i) => (
          <div key={i} className="bg-card rounded-xl p-5 border border-border shadow-sm">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${s.color}`}>
              <s.icon size={20} />
            </div>
            <p className="font-heading text-2xl font-bold text-foreground">{s.value}</p>
            <p className="font-sans text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Published Courses", value: stats.activeCourses.toLocaleString(), icon: BookOpen, color: "bg-cyan/10 text-cyan" },
          { label: "Active Students (24h)", value: stats.activeStudents.toLocaleString(), icon: Users, color: "bg-primary/10 text-primary" },
          { label: "Avg Progress", value: `${stats.avgProgress}%`, icon: Clock, color: "bg-muted text-foreground" },
        ].map((s, i) => (
          <div key={i} className="bg-card rounded-xl p-5 border border-border shadow-sm">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${s.color}`}>
              <s.icon size={20} />
            </div>
            <p className="font-heading text-2xl font-bold text-foreground">{s.value}</p>
            <p className="font-sans text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-primary" /> Enrollment Trend
          </h3>
          <div className="h-48 flex items-end gap-3">
            {enrollmentsByMonth.map((m: any, i: number) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] font-mono text-foreground font-semibold">{m.count}</span>
                <div className="w-full bg-primary/10 rounded-t overflow-hidden" style={{ height: `${(m.count / maxEnroll) * 100}%`, minHeight: "4px" }}>
                  <div className="w-full h-full bg-primary/60 rounded-t" />
                </div>
                <span className="text-[10px] text-muted-foreground">{m.month}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <BookOpen size={18} className="text-accent" /> Course Performance
          </h3>
          <div className="space-y-3 max-h-48 overflow-y-auto">
            {courseStats.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground py-4 text-center">No courses yet — add courses and enrollments to see performance.</p>
            ) : (
              courseStats.slice(0, 8).map((c: any) => (
                <div key={c.id || c._id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-foreground font-sans truncate mr-2">{c.title}</span>
                    <span className="text-muted-foreground font-sans shrink-0">{c.enrollments} enrolled</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${Math.min(100, c.avgProgress ?? 0)}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="font-heading text-lg font-semibold text-foreground mb-4">Recent Enrollments</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="font-sans text-xs text-muted-foreground uppercase text-left pb-3">Student</th>
                <th className="font-sans text-xs text-muted-foreground uppercase text-left pb-3">Course</th>
                <th className="font-sans text-xs text-muted-foreground uppercase text-center pb-3">Progress</th>
                <th className="font-sans text-xs text-muted-foreground uppercase text-left pb-3">Date</th>
                <th className="font-sans text-xs text-muted-foreground uppercase text-right pb-3">Amount</th>
              </tr>
            </thead>
            <tbody>
              {recentEnrollments.map((e: any, i: number) => (
                <tr key={i} className="border-b border-border/50 last:border-0">
                  <td className="font-sans text-sm text-foreground py-3">{e.student_name}</td>
                  <td className="font-sans text-sm text-muted-foreground py-3 max-w-[200px] truncate">{e.course_title}</td>
                  <td className="py-3 text-center">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      e.progress >= 100 ? "bg-green-500/10 text-green-600" : "bg-primary/10 text-primary"
                    }`}>{e.progress}%</span>
                  </td>
                  <td className="font-sans text-xs text-muted-foreground py-3">{new Date(e.enrolled_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</td>
                  <td className="font-sans text-sm font-semibold text-foreground py-3 text-right">${e.course_price}</td>
                </tr>
              ))}
              {recentEnrollments.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-muted-foreground text-sm">No enrollments yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}