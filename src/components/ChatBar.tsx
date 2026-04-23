import { useState, useEffect, useRef, useCallback } from "react";
import { chatApi, enrollmentsApi, getApiBaseUrl, securityApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { playNotificationChime } from "@/lib/notificationSound";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { useChatCourseMeta } from "@/context/ChatCourseContext";
import {
  MessageCircle,
  Send,
  X,
  Minimize2,
  Maximize2,
  Hash,
  BookOpen,
  Lock,
  ShieldAlert,
  Bot,
  Sparkles,
  Loader2,
  Grip,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";

interface ChatMessage {
  id: string;
  _id?: string;
  user_id: string;
  user_name: string;
  message: string;
  channel: string;
  course_id: string | null;
  created_at: string;
  createdAt?: string;
}

interface CourseChannel {
  id: string;
  title: string;
}

interface SecurityViolation {
  id: string;
  user_name: string;
  user_email: string;
  violation_reason: string;
  created_at: string;
}

type MainTab = "community" | "ai" | "security";
type AIMsg = { role: "user" | "assistant"; content: string };

const SEEN_KEY = "cc_chat_heads_seen_v1";
const INIT_KEY = "cc_chat_heads_init_v1";
const PANEL_W_KEY = "cc_chat_panel_w";
const PANEL_H_KEY = "cc_chat_panel_h";
const PANEL_MIN_W = 300;
const PANEL_MIN_H = 380;
const PANEL_DEFAULT_W = 440;
const PANEL_DEFAULT_H = 580;

function clampPanelSize(w: number, h: number) {
  if (typeof window === "undefined") {
    return {
      w: Math.max(PANEL_MIN_W, Math.min(720, w)),
      h: Math.max(PANEL_MIN_H, Math.min(900, h)),
    };
  }
  const maxW = Math.min(720, window.innerWidth - 16);
  const maxH = Math.min(900, window.innerHeight - 24);
  return {
    w: Math.max(PANEL_MIN_W, Math.min(maxW, w)),
    h: Math.max(PANEL_MIN_H, Math.min(maxH, h)),
  };
}

function loadPanelSize() {
  try {
    const w = parseInt(localStorage.getItem(PANEL_W_KEY) || String(PANEL_DEFAULT_W), 10);
    const h = parseInt(localStorage.getItem(PANEL_H_KEY) || String(PANEL_DEFAULT_H), 10);
    return clampPanelSize(w, h);
  } catch {
    return { w: PANEL_DEFAULT_W, h: PANEL_DEFAULT_H };
  }
}

function loadSeen(): Record<string, string | null> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveSeen(heads: Record<string, string | null>) {
  localStorage.setItem(SEEN_KEY, JSON.stringify(heads));
}

function WhatsAppGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.123 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.881 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

export default function ChatBar() {
  const { user, isAdmin, profile } = useAuth();
  const { courseTitle, courseDescription } = useChatCourseMeta();
  const site = useSiteSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [mainTab, setMainTab] = useState<MainTab>("community");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [activeChannel, setActiveChannel] = useState("general");
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [enrolledCourses, setEnrolledCourses] = useState<CourseChannel[]>([]);
  const [onlineCount] = useState(Math.floor(Math.random() * 20) + 5);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevPollUnreadRef = useRef<number | null>(null);
  const chatSoundBootRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [securityViolations, setSecurityViolations] = useState<SecurityViolation[]>([]);
  const [aiMessages, setAiMessages] = useState<AIMsg[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const aiScrollRef = useRef<HTMLDivElement>(null);

  const [panelDims, setPanelDims] = useState(loadPanelSize);
  const panelDimsRef = useRef(panelDims);
  panelDimsRef.current = panelDims;
  const resizeDrag = useRef<{ startX: number; startY: number; w: number; h: number } | null>(null);

  useEffect(() => {
    function onMove(e: MouseEvent) {
      const d = resizeDrag.current;
      if (!d) return;
      const nw = d.w + (d.startX - e.clientX);
      const nh = d.h + (d.startY - e.clientY);
      const c = clampPanelSize(nw, nh);
      panelDimsRef.current = c;
      setPanelDims(c);
    }
    function onUp() {
      if (!resizeDrag.current) return;
      resizeDrag.current = null;
      const cur = panelDimsRef.current;
      localStorage.setItem(PANEL_W_KEY, String(cur.w));
      localStorage.setItem(PANEL_H_KEY, String(cur.h));
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  useEffect(() => {
    function onWinResize() {
      setPanelDims((prev) => clampPanelSize(prev.w, prev.h));
    }
    window.addEventListener("resize", onWinResize);
    return () => window.removeEventListener("resize", onWinResize);
  }, []);

  function normalizeHttpUrl(u: string): string {
    const t = u.trim();
    if (!t) return "";
    if (/^https?:\/\//i.test(t)) return t;
    return `https://${t}`;
  }

  const waDigits = site.whatsapp_phone.replace(/\D/g, "");
  const groupInviteUrl = normalizeHttpUrl(site.whatsapp_group_invite_url || "");
  const phoneWaUrl =
    waDigits.length >= 8
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(site.whatsapp_prefill_message || "Hi")}`
      : "";
  const primaryWaUrl = groupInviteUrl || phoneWaUrl;
  const showWhatsAppFab = Boolean(primaryWaUrl);
  const waFabTitle = groupInviteUrl ? "Join WhatsApp community group" : "WhatsApp";

  const closePanel = useCallback(() => {
    setIsOpen(false);
    if (user) {
      chatApi.getRecentHeads().then(({ heads }) => {
        saveSeen(heads as Record<string, string | null>);
        setUnreadCount(0);
        prevPollUnreadRef.current = 0;
      });
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setEnrolledCourses([]);
      return;
    }
    async function fetchEnrolled() {
      try {
        const data = await enrollmentsApi.getMy();
        if (data) {
          const courses = data
            .map((e: any) => {
              const c =
                typeof e.course_id === "object" && e.course_id !== null && !Array.isArray(e.course_id)
                  ? e.course_id
                  : {};
              const cid = c._id ? String(c._id) : String(e.course_id ?? "");
              return { id: cid, title: c.title || "Course" };
            })
            .filter((c: { id: string }) => c.id);
          setEnrolledCourses(courses);
        }
      } catch {
        /* ignore */
      }
    }
    fetchEnrolled();
  }, [user]);

  useEffect(() => {
    if (!isOpen || !user || !isAdmin || mainTab !== "security") return;
    async function fetchViolations() {
      try {
        const data = await securityApi.getViolations();
        if (data) setSecurityViolations(data as SecurityViolation[]);
      } catch {
        /* ignore */
      }
    }
    fetchViolations();
    const interval = setInterval(fetchViolations, 5000);
    return () => clearInterval(interval);
  }, [isOpen, user, isAdmin, mainTab]);

  useEffect(() => {
    if (!isOpen || !user || mainTab !== "community") return;
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [isOpen, user, activeChannel, activeCourseId, mainTab]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (aiScrollRef.current) aiScrollRef.current.scrollTop = aiScrollRef.current.scrollHeight;
  }, [aiMessages]);

  useEffect(() => {
    if (!user || isOpen) return;
    let cancelled = false;
    async function tick() {
      try {
        const { heads } = await chatApi.getRecentHeads();
        if (cancelled) return;
        if (!localStorage.getItem(INIT_KEY)) {
          saveSeen(heads as Record<string, string | null>);
          localStorage.setItem(INIT_KEY, "1");
          setUnreadCount(0);
          prevPollUnreadRef.current = 0;
          chatSoundBootRef.current = true;
          return;
        }
        const seen = loadSeen();
        let n = 0;
        for (const [k, hid] of Object.entries(heads)) {
          if (!hid) continue;
          if (seen[k] !== hid) n++;
        }
        if (!isOpen && chatSoundBootRef.current && profile?.notification_sound_enabled !== false) {
          const prev = prevPollUnreadRef.current;
          if (prev !== null && n > prev) playNotificationChime();
        }
        chatSoundBootRef.current = true;
        prevPollUnreadRef.current = n;
        setUnreadCount(n);
      } catch {
        /* ignore */
      }
    }
    tick();
    const interval = setInterval(tick, 10000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user, isOpen, profile?.notification_sound_enabled]);

  useEffect(() => {
    if (!isOpen || !user) return;
    chatApi.getRecentHeads().then(({ heads }) => {
      saveSeen(heads as Record<string, string | null>);
      setUnreadCount(0);
      prevPollUnreadRef.current = 0;
    });
  }, [isOpen, user]);

  const guestDemo: ChatMessage[] =
    !user && !activeCourseId
      ? [
          {
            id: "d1",
            user_id: "a",
            user_name: "Arjun Mehta",
            message: "Welcome to the community! Feel free to ask any questions 🙌",
            channel: "general",
            course_id: null,
            created_at: new Date(Date.now() - 3600000).toISOString(),
          },
          {
            id: "d2",
            user_id: "b",
            user_name: "Sneha Gupta",
            message: "Thanks! Can anyone recommend the best order for the web dev courses?",
            channel: "general",
            course_id: null,
            created_at: new Date(Date.now() - 3000000).toISOString(),
          },
          {
            id: "d3",
            user_id: "c",
            user_name: "Rahul Kumar",
            message: "Start with HTML/CSS basics, then Full-Stack bootcamp 👍",
            channel: "general",
            course_id: null,
            created_at: new Date(Date.now() - 2400000).toISOString(),
          },
        ]
      : [];

  function normalizeChatRow(raw: Record<string, unknown>): ChatMessage {
    const id = String(raw.id ?? raw._id ?? "");
    const created =
      (typeof raw.created_at === "string" && raw.created_at) ||
      (typeof raw.createdAt === "string" && raw.createdAt) ||
      "";
    return {
      id,
      _id: raw._id ? String(raw._id) : undefined,
      user_id: String(raw.user_id ?? ""),
      user_name: String(raw.user_name ?? ""),
      message: String(raw.message ?? ""),
      channel: String(raw.channel ?? "general"),
      course_id: raw.course_id ? String(raw.course_id) : null,
      created_at: created,
    };
  }

  async function fetchMessages() {
    try {
      const data = await chatApi.getMessages(
        activeCourseId ? "course" : activeChannel,
        activeCourseId || undefined
      );
      if (data) setMessages((data as Record<string, unknown>[]).map(normalizeChatRow));
    } catch {
      /* ignore */
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !newMessage.trim() || sending) return;
    setSending(true);
    const msg = newMessage.trim();
    setNewMessage("");

    try {
      await chatApi.send({
        message: msg,
        channel: activeCourseId ? "course" : activeChannel,
        course_id: activeCourseId || undefined,
      });
      fetchMessages();
    } catch {
      /* ignore */
    }
    setSending(false);
    inputRef.current?.focus();
  }

  async function sendAIMessage() {
    if (!user || !aiInput.trim() || aiLoading) return;
    const userMsg: AIMsg = { role: "user", content: aiInput.trim() };
    const allMsgs = [...aiMessages, userMsg];
    setAiMessages(allMsgs);
    setAiInput("");
    setAiLoading(true);

    let assistantSoFar = "";
    try {
      const resp = await fetch(`${getApiBaseUrl()}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          messages: allMsgs,
          courseTitle: courseTitle || undefined,
          courseDescription: courseDescription || undefined,
        }),
      });
      if (!resp.ok || !resp.body) throw new Error("AI assistant unavailable");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let ni: number;
        while ((ni = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, ni);
          buf = buf.slice(ni + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const js = line.slice(6).trim();
          if (js === "[DONE]") break;
          try {
            const p = JSON.parse(js);
            const c = p.choices?.[0]?.delta?.content;
            if (c) {
              assistantSoFar += c;
              setAiMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant")
                  return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
                return [...prev, { role: "assistant", content: assistantSoFar }];
              });
            }
          } catch {
            buf = line + "\n" + buf;
            break;
          }
        }
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "";
      setAiMessages((prev) => [...prev, { role: "assistant", content: `Sorry, couldn't respond. ${msg}` }]);
    }
    setAiLoading(false);
  }

  function switchChannel(channelId: string, courseId: string | null = null) {
    setActiveChannel(channelId);
    setActiveCourseId(courseId);
    setMainTab("community");
    setMessages([]);
  }

  function msgWhen(m: ChatMessage): string {
    return m.created_at || m.createdAt || "";
  }

  /** Full date + time; “Today” / “Yesterday” when applicable. */
  function formatChatWhen(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const yest = new Date(now);
    yest.setDate(yest.getDate() - 1);
    const isYesterday = d.toDateString() === yest.toDateString();
    const timeOpts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
    if (isToday) return `Today, ${d.toLocaleTimeString("en-IN", timeOpts)}`;
    if (isYesterday) return `Yesterday, ${d.toLocaleTimeString("en-IN", timeOpts)}`;
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function dayLabel(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
  }

  function isSameDay(a: string, b: string) {
    return new Date(a).toDateString() === new Date(b).toDateString();
  }

  /** Highlight very recent incoming messages (visual “new” indicator). */
  function isRecentIncoming(iso: string, isOwn: boolean) {
    if (isOwn || !iso) return false;
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return false;
    const age = Date.now() - t;
    return age >= 0 && age < 5 * 60 * 1000;
  }

  function dateTimeStr(dateStr: string) {
    return new Date(dateStr).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getInitials(name: string) {
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }

  const currentChannelName = activeCourseId
    ? enrolledCourses.find((c) => c.id === activeCourseId)?.title || "Course"
    : activeChannel;

  const displayMessages: ChatMessage[] =
    user && messages.length > 0 ? messages : !user && guestDemo.length > 0 ? guestDemo : messages;

  const mainTabs: { id: MainTab; label: string; icon: LucideIcon }[] = [
    { id: "community", label: "Community", icon: MessageCircle },
    { id: "ai", label: "AI", icon: Sparkles },
    ...(isAdmin ? [{ id: "security" as MainTab, label: "Security", icon: ShieldAlert }] : []),
  ];

  const headerClass =
    mainTab === "security"
      ? "bg-destructive/90 text-destructive-foreground"
      : mainTab === "ai"
        ? "bg-primary text-primary-foreground"
        : "bg-secondary text-secondary-foreground";

  const panelTitle =
    mainTab === "security"
      ? "🚨 Security Alerts"
      : mainTab === "ai"
        ? "AI Course Assistant"
        : "Community Chat";

  return (
    <>
      {showWhatsAppFab && (
        <a
          href={primaryWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={waFabTitle}
          className="fixed bottom-24 right-6 z-50 w-12 h-12 bg-[#25D366] text-white rounded-full shadow-tech-lg flex items-center justify-center hover:scale-110 transition-transform"
        >
          <WhatsAppGlyph size={22} />
        </a>
      )}

      {!isOpen ? (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-1">
          {user && unreadCount > 0 && (
            <div
              className="min-h-7 min-w-7 px-2 rounded-full bg-destructive text-white text-sm font-bold shadow-md border-2 border-background flex items-center justify-center tabular-nums"
              aria-live="polite"
              title={`${unreadCount} unread`}
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-tech-lg flex items-center justify-center hover:scale-110 transition-transform"
            aria-label={user && unreadCount > 0 ? `Open chat, ${unreadCount} unread` : "Open chat"}
          >
            <MessageCircle size={24} />
          </button>
        </div>
      ) : (
        <div
          className={`fixed bottom-6 right-6 z-50 bg-card rounded-2xl border border-border shadow-xl flex flex-col overflow-visible ${
            isMinimized ? "w-72" : ""
          }`}
          style={
            isMinimized
              ? { height: "auto" }
              : { width: panelDims.w, height: panelDims.h, maxWidth: "calc(100vw - 16px)", maxHeight: "calc(100vh - 24px)" }
          }
        >
          <div className={`${headerClass} p-3.5 flex items-center justify-between shrink-0`}>
            <div className="flex items-center gap-2">
              {mainTab === "security" ? (
                <ShieldAlert size={18} />
              ) : mainTab === "ai" ? (
                <Bot size={18} />
              ) : (
                <MessageCircle size={18} />
              )}
              <div>
                <h4 className="font-heading text-sm font-semibold">{panelTitle}</h4>
                {!isMinimized && mainTab === "community" && (
                  <p className="text-[10px] opacity-70 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                    {onlineCount} online • #
                    {currentChannelName.length > 20 ? currentChannelName.slice(0, 20) + "..." : currentChannelName}
                  </p>
                )}
                {!isMinimized && mainTab === "security" && (
                  <p className="text-[10px] opacity-80">Blocked users & violation logs</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 hover:bg-white/10 rounded-lg"
              >
                {isMinimized ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
              </button>
              <button type="button" onClick={closePanel} className="p-1.5 hover:bg-white/10 rounded-lg">
                <X size={14} />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              <div className="flex border-b border-border bg-muted/30">
                {mainTabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMainTab(t.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 text-[11px] font-semibold py-2.5 transition-all ${
                      mainTab === t.id
                        ? "text-primary border-b-2 border-primary bg-primary/5"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <t.icon size={13} /> {t.label}
                  </button>
                ))}
              </div>

              {mainTab === "community" && (
                <>
                  <div className="border-b border-border bg-muted/30 max-h-28 overflow-y-auto">
                    <div className="px-3 py-2 space-y-0.5">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold px-1 pt-1">
                        Community
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {[
                          { id: "general", label: "General" },
                          { id: "help", label: "Help" },
                          { id: "announcements", label: "Announcements" },
                        ].map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => switchChannel(ch.id, null)}
                            className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md transition-all ${
                              activeChannel === ch.id && !activeCourseId
                                ? "bg-primary text-primary-foreground font-semibold"
                                : "text-muted-foreground hover:bg-muted"
                            }`}
                          >
                            <Hash size={10} /> {ch.label}
                          </button>
                        ))}
                      </div>

                      {enrolledCourses.length > 0 && (
                        <>
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold px-1 pt-2">
                            Course Discussions
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {enrolledCourses.map((course) => (
                              <button
                                key={course.id}
                                type="button"
                                onClick={() => switchChannel("course", course.id)}
                                className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-md transition-all max-w-[180px] truncate ${
                                  activeCourseId === course.id
                                    ? "bg-primary text-primary-foreground font-semibold"
                                    : "text-muted-foreground hover:bg-muted"
                                }`}
                              >
                                <BookOpen size={10} className="shrink-0" />{" "}
                                <span className="truncate">{course.title}</span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}

                      {enrolledCourses.length === 0 && user && (
                        <p className="text-[10px] text-muted-foreground px-1 py-1 flex items-center gap-1">
                          <Lock size={10} /> Enroll in courses to join course discussions
                        </p>
                      )}
                    </div>
                  </div>

                  {site.chat_welcome_message.trim() ? (
                    <div className="mx-3 mt-2 text-xs text-muted-foreground bg-muted/40 rounded-xl px-3 py-2 border border-border/60">
                      {site.chat_welcome_message.trim()}
                    </div>
                  ) : null}
                  {(groupInviteUrl || phoneWaUrl) && (
                    <div className="mx-3 mt-2 flex flex-wrap gap-2">
                      {groupInviteUrl && (
                        <a
                          href={groupInviteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#128C7E] hover:underline"
                        >
                          <ExternalLink size={12} />
                          Join WhatsApp group
                        </a>
                      )}
                      {phoneWaUrl && (
                        <a
                          href={phoneWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#128C7E] hover:underline"
                        >
                          <ExternalLink size={12} />
                          WhatsApp support
                        </a>
                      )}
                    </div>
                  )}
                  <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
                    {displayMessages.length === 0 && (
                      <div className="flex flex-col items-center justify-center h-full text-center">
                        <MessageCircle size={28} className="text-muted-foreground mb-2" />
                        <p className="font-sans text-sm text-muted-foreground">No messages yet</p>
                        <p className="font-sans text-xs text-muted-foreground">
                          Be the first to start the conversation!
                        </p>
                      </div>
                    )}
                    {displayMessages.map((msg, idx) => {
                      const isOwn = msg.user_id === user?.id;
                      const when = msgWhen(msg);
                      const mid = msg.id || msg._id || `${msg.user_id}-${when}`;
                      const prevWhen = idx > 0 ? msgWhen(displayMessages[idx - 1]) : "";
                      const showDay = when && (!prevWhen || !isSameDay(when, prevWhen));
                      const recent = isRecentIncoming(when, isOwn);
                      return (
                        <div key={mid}>
                          {showDay && (
                            <div className="flex justify-center my-2">
                              <span className="text-[10px] font-medium text-muted-foreground bg-muted/80 px-3 py-1 rounded-full border border-border/60">
                                {dayLabel(when)}
                              </span>
                            </div>
                          )}
                          <div className={`flex gap-2 ${isOwn ? "flex-row-reverse" : ""}`}>
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                                isOwn ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {getInitials(msg.user_name)}
                            </div>
                            <div className={`max-w-[75%] min-w-0 ${isOwn ? "text-right" : ""}`}>
                              <div
                                className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-0.5 ${
                                  isOwn ? "justify-end" : "justify-start"
                                }`}
                              >
                                <span className="text-[11px] font-semibold text-foreground">
                                  {isOwn ? "You" : msg.user_name}
                                </span>
                                {recent && (
                                  <span className="text-[9px] font-bold uppercase tracking-wide text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                                    New
                                  </span>
                                )}
                              </div>
                              <div
                                className={`text-[10px] text-muted-foreground mb-1 ${isOwn ? "text-right" : "text-left"}`}
                              >
                                {formatChatWhen(when)}
                              </div>
                              <div
                                className={`inline-block px-3 py-2 rounded-xl text-sm text-left ${
                                  recent && !isOwn ? "ring-2 ring-primary/35" : ""
                                } ${
                                  isOwn
                                    ? "bg-primary text-primary-foreground rounded-tr-sm"
                                    : "bg-muted text-foreground rounded-tl-sm"
                                }`}
                              >
                                {msg.message}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  <form onSubmit={sendMessage} className="p-3 border-t border-border flex flex-col gap-2 shrink-0">
                    {user && (
                      <p className="text-[10px] text-center text-muted-foreground">
                        Messages are removed automatically after 24 hours.
                      </p>
                    )}
                    {!user && (
                      <p className="text-xs text-muted-foreground text-center">
                        <a href="/auth" className="text-primary font-medium underline underline-offset-2">
                          Sign in
                        </a>{" "}
                        to send messages and get reply notifications.
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        ref={inputRef}
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        disabled={!user}
                        placeholder={
                          user
                            ? `Message #${
                                currentChannelName.length > 15
                                  ? currentChannelName.slice(0, 15) + "..."
                                  : currentChannelName
                              }...`
                            : "Sign in to send a message"
                        }
                        className="flex-1 bg-muted rounded-xl px-4 py-2.5 text-sm font-sans text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={!user || !newMessage.trim() || sending}
                        className="w-10 h-10 bg-primary text-primary-foreground rounded-xl flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-40"
                      >
                        <Send size={16} />
                      </button>
                    </div>
                  </form>
                </>
              )}

              {mainTab === "ai" && (
                <>
                  <div ref={aiScrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                    {!user ? (
                      <p className="text-sm text-muted-foreground text-center py-8">
                        <a href="/auth" className="text-primary font-medium underline">
                          Sign in
                        </a>{" "}
                        to use the AI assistant.
                      </p>
                    ) : (
                      <>
                        {aiMessages.length === 0 && (
                          <div className="text-center py-6">
                            <Sparkles size={32} className="text-primary mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">
                              Ask anything about {courseTitle || "your learning"}.
                            </p>
                            <div className="mt-4 space-y-2">
                              {["Explain this topic simply", "Give me a practice question", "Summarize key concepts"].map(
                                (q) => (
                                  <button
                                    key={q}
                                    type="button"
                                    onClick={() => setAiInput(q)}
                                    className="block w-full text-left text-xs px-3 py-2 rounded-lg border border-border hover:bg-muted/50 text-muted-foreground transition-colors"
                                  >
                                    {q}
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        )}
                        {aiMessages.map((m, i) => (
                          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                            <div
                              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                                m.role === "user"
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted text-foreground"
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{m.content}</p>
                            </div>
                          </div>
                        ))}
                        {aiLoading &&
                          !(aiMessages.length > 0 && aiMessages[aiMessages.length - 1]?.role === "assistant") && (
                            <div className="flex justify-start">
                              <div className="bg-muted rounded-2xl px-4 py-2.5 flex items-center gap-2">
                                <Loader2 size={14} className="animate-spin text-primary" />
                                <span className="text-xs text-muted-foreground">Thinking...</span>
                              </div>
                            </div>
                          )}
                      </>
                    )}
                  </div>
                  {user && (
                    <div className="px-4 py-3 border-t border-border flex gap-2 shrink-0">
                      <input
                        className="flex-1 bg-muted rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Ask a question..."
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && sendAIMessage()}
                      />
                      <button
                        type="button"
                        onClick={sendAIMessage}
                        disabled={aiLoading || !aiInput.trim()}
                        className="w-10 h-10 bg-primary text-primary-foreground rounded-xl flex items-center justify-center disabled:opacity-40"
                      >
                        <Send size={16} />
                      </button>
                    </div>
                  )}
                </>
              )}

              {mainTab === "security" && isAdmin && (
                <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-0">
                  {securityViolations.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <ShieldAlert size={28} className="text-muted-foreground mb-2" />
                      <p className="font-sans text-sm text-muted-foreground">No security violations</p>
                      <p className="font-sans text-xs text-muted-foreground">All clear! No blocked users.</p>
                    </div>
                  )}
                  {securityViolations.map((v) => (
                    <div
                      key={v.id}
                      className="bg-destructive/5 border border-destructive/20 rounded-xl p-3 space-y-1.5"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-destructive/15 text-destructive flex items-center justify-center shrink-0 text-[10px] font-bold">
                          {getInitials(v.user_name || "U")}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{v.user_name || "Unknown"}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{v.user_email || "No email"}</p>
                        </div>
                        <span className="text-[9px] bg-destructive/10 text-destructive px-2 py-0.5 rounded-full font-semibold shrink-0">
                          BLOCKED
                        </span>
                      </div>
                      <div className="bg-destructive/10 rounded-lg px-2.5 py-1.5">
                        <p className="text-xs text-foreground">
                          <span className="font-semibold text-destructive">Reason:</span> {v.violation_reason}
                        </p>
                      </div>
                      <p className="text-[10px] text-muted-foreground">🕐 {dateTimeStr(v.created_at)}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
          {!isMinimized && (
            <button
              type="button"
              aria-label="Resize chat — drag to change size"
              title="Drag to resize"
              className="absolute bottom-1 left-1 z-20 w-8 h-8 rounded-md flex items-center justify-center cursor-nwse-resize text-muted-foreground hover:text-primary hover:bg-muted/80 transition-colors"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                resizeDrag.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  w: panelDimsRef.current.w,
                  h: panelDimsRef.current.h,
                };
              }}
            >
              <Grip size={18} strokeWidth={2} />
            </button>
          )}
        </div>
      )}
    </>
  );
}
