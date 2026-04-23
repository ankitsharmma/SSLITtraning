import { useState, useEffect } from "react";
import { discussionsApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { MessageSquare, ThumbsUp, Pin, CheckCircle, Send, ArrowLeft } from "lucide-react";

interface Props {
  courseId: string;
}

export default function DiscussionForum({ courseId }: Props) {
  const { user, profile, isAdmin } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [replies, setReplies] = useState<any[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [replyContent, setReplyContent] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [myUpvotes, setMyUpvotes] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchPosts();
  }, [courseId, user]);

  async function fetchPosts() {
    try {
      const data = await discussionsApi.getByCourse(courseId);
      if (data) setPosts(data);
    } catch { /* ignore */ }
  }

  async function fetchReplies(postId: string) {
    try {
      const data = await discussionsApi.getReplies(postId);
      if (data) setReplies(data);
    } catch { /* ignore */ }
  }

  async function createPost() {
    if (!user || !newContent.trim()) return;
    try {
      await discussionsApi.create({
        course_id: courseId,
        title: newTitle.trim(),
        content: newContent.trim(),
      });
      setNewTitle("");
      setNewContent("");
      setShowForm(false);
      fetchPosts();
    } catch { /* ignore */ }
  }

  async function createReply() {
    if (!user || !replyContent.trim() || !selectedPost) return;
    try {
      await discussionsApi.reply({
        course_id: courseId,
        parent_id: selectedPost.id || selectedPost._id,
        content: replyContent.trim(),
      });
      setReplyContent("");
      fetchReplies(selectedPost.id || selectedPost._id);
    } catch { /* ignore */ }
  }

  async function toggleUpvote(postId: string) {
    if (!user) return;
    try {
      await discussionsApi.upvote(postId);
      if (myUpvotes.has(postId)) {
        setMyUpvotes(prev => { const n = new Set(prev); n.delete(postId); return n; });
      } else {
        setMyUpvotes(prev => new Set([...prev, postId]));
      }
      fetchPosts();
    } catch { /* ignore */ }
  }

  async function togglePin(postId: string) {
    try {
      await discussionsApi.togglePin(postId);
      fetchPosts();
    } catch { /* ignore */ }
  }

  async function toggleResolved(postId: string) {
    try {
      await discussionsApi.toggleResolved(postId);
      fetchPosts();
    } catch { /* ignore */ }
  }

  function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  if (selectedPost) {
    return (
      <div>
        <button onClick={() => { setSelectedPost(null); setReplies([]); }} className="text-xs text-primary hover:underline mb-3 flex items-center gap-1">
          <ArrowLeft size={12} /> Back to Discussions
        </button>
        <div className="bg-card rounded-xl border border-border p-5 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
              {selectedPost.author_name?.charAt(0)?.toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-sans text-sm font-semibold text-foreground">{selectedPost.author_name}</span>
                <span className="text-xs text-muted-foreground">{timeAgo(selectedPost.created_at)}</span>
                {selectedPost.is_resolved && <span className="text-xs text-green-600 flex items-center gap-0.5"><CheckCircle size={10} /> Resolved</span>}
              </div>
              {selectedPost.title && <h3 className="font-heading text-base font-semibold text-foreground mt-1">{selectedPost.title}</h3>}
              <p className="font-sans text-sm text-foreground/80 mt-2 whitespace-pre-wrap">{selectedPost.content}</p>
            </div>
          </div>
        </div>

        <div className="space-y-3 mb-4">
          {replies.map(r => (
            <div key={r.id || r._id} className="bg-muted/30 rounded-xl border border-border p-4 ml-6">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center text-xs font-bold text-accent">
                  {r.author_name?.charAt(0)?.toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-sm font-semibold text-foreground">{r.author_name}</span>
                    <span className="text-xs text-muted-foreground">{timeAgo(r.created_at)}</span>
                  </div>
                  <p className="font-sans text-sm text-foreground/80 mt-1 whitespace-pre-wrap">{r.content}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            className="input-field flex-1 text-sm"
            placeholder="Write a reply..."
            value={replyContent}
            onChange={e => setReplyContent(e.target.value)}
            onKeyDown={e => e.key === "Enter" && createReply()}
          />
          <button onClick={createReply} disabled={!replyContent.trim()} className="btn-primary text-sm px-4 disabled:opacity-50">
            <Send size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading text-lg font-semibold text-foreground flex items-center gap-2">
          <MessageSquare size={20} className="text-primary" /> Discussion Forum
        </h3>
        <button onClick={() => setShowForm(!showForm)} className="btn-accent text-xs px-3 py-1.5">
          {showForm ? "Cancel" : "New Post"}
        </button>
      </div>

      {showForm && (
        <div className="bg-card rounded-xl border border-border p-4 mb-4">
          <input className="input-field text-sm mb-3" placeholder="Title (optional)" value={newTitle} onChange={e => setNewTitle(e.target.value)} />
          <textarea className="input-field text-sm min-h-[80px] mb-3" placeholder="What's your question or discussion topic?" value={newContent} onChange={e => setNewContent(e.target.value)} />
          <button onClick={createPost} disabled={!newContent.trim()} className="btn-primary text-sm disabled:opacity-50">Post</button>
        </div>
      )}

      {posts.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <MessageSquare size={32} className="mx-auto mb-2" />
          <p className="text-sm">No discussions yet. Start a conversation!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {posts.map(p => {
            const pid = p.id || p._id;
            return (
              <div key={pid} className="bg-card rounded-xl border border-border p-4 hover:shadow-sm transition-shadow cursor-pointer" onClick={() => { setSelectedPost(p); fetchReplies(pid); }}>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                    {p.author_name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-sans text-xs font-medium text-foreground">{p.author_name}</span>
                      <span className="text-[10px] text-muted-foreground">{timeAgo(p.created_at)}</span>
                      {p.is_pinned && <Pin size={10} className="text-accent" />}
                      {p.is_resolved && <CheckCircle size={10} className="text-green-600" />}
                    </div>
                    {p.title && <h4 className="font-sans text-sm font-semibold text-foreground mt-0.5">{p.title}</h4>}
                    <p className="font-sans text-xs text-muted-foreground mt-0.5 line-clamp-2">{p.content}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <button
                        onClick={e => { e.stopPropagation(); toggleUpvote(pid); }}
                        className={`flex items-center gap-1 text-xs transition-colors ${myUpvotes.has(pid) ? "text-primary font-medium" : "text-muted-foreground hover:text-primary"}`}
                      >
                        <ThumbsUp size={12} /> {p.upvotes || 0}
                      </button>
                      {isAdmin && (
                        <>
                          <button onClick={e => { e.stopPropagation(); togglePin(pid); }} className="text-xs text-muted-foreground hover:text-accent">
                            {p.is_pinned ? "Unpin" : "Pin"}
                          </button>
                          <button onClick={e => { e.stopPropagation(); toggleResolved(pid); }} className="text-xs text-muted-foreground hover:text-green-600">
                            {p.is_resolved ? "Unresolve" : "Resolve"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}