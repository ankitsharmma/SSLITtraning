import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { reviewsApi } from "@/lib/api";
import { Star, Send, Trash2 } from "lucide-react";

interface Props { courseId: string; showForm?: boolean; }

export default function CourseReviews({ courseId, showForm = true }: Props) {
  const { user, isAdmin } = useAuth();
  const [reviews, setReviews] = useState<any[]>([]);
  const [myReview, setMyReview] = useState<any>(null);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { fetchReviews(); }, [courseId]);

  function reviewUserId(r: any) {
    const u = r.user_id;
    if (u && typeof u === "object" && u._id) return String(u._id);
    return String(u ?? "");
  }

  async function fetchReviews() {
    try {
      const data = await reviewsApi.getByCourse(courseId);
      if (data) {
        setReviews(data);
        if (user) {
          const uid = String(user.id || (user as any)._id || "");
          const mine = data.find((r: any) => reviewUserId(r) === uid);
          if (mine) { setMyReview(mine); setRating(mine.rating); setReviewText(mine.review || ""); }
        }
      }
    } catch { /* ignore */ }
  }

  async function submitReview() {
    if (!user) return;
    setSubmitting(true);
    try { await reviewsApi.create({ course_id: courseId, rating, review: reviewText }); } catch {}
    setSubmitting(false);
    fetchReviews();
  }

  async function deleteReview(id: string) {
    if (!confirm("Delete this review?")) return;
    try { await reviewsApi.delete(id); } catch {}
    if (String(myReview?.id || myReview?._id) === String(id)) { setMyReview(null); setRating(5); setReviewText(""); }
    fetchReviews();
  }

  const avgRating = reviews.length > 0 ? (reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length).toFixed(1) : "0";
  const ratingDist = [5, 4, 3, 2, 1].map(star => ({ star, count: reviews.filter((r: any) => r.rating === star).length, pct: reviews.length > 0 ? Math.round((reviews.filter((r: any) => r.rating === star).length / reviews.length) * 100) : 0 }));

  return (
    <div>
      <div className="flex items-start gap-6 mb-6">
        <div className="text-center">
          <p className="font-heading text-4xl font-bold text-foreground">{avgRating}</p>
          <div className="flex gap-0.5 justify-center my-1">{[1,2,3,4,5].map(s => <Star key={s} size={14} className={s <= Math.round(Number(avgRating)) ? "fill-accent text-accent" : "text-muted"} />)}</div>
          <p className="text-xs text-muted-foreground">{reviews.length} review(s)</p>
        </div>
        <div className="flex-1 space-y-1">
          {ratingDist.map(d => (
            <div key={d.star} className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-4">{d.star}</span>
              <Star size={10} className="text-accent fill-accent" />
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-accent rounded-full" style={{ width: `${d.pct}%` }} /></div>
              <span className="text-[10px] text-muted-foreground w-6 text-right">{d.count}</span>
            </div>
          ))}
        </div>
      </div>
      {showForm && user && (
        <div className="bg-card rounded-xl border border-border p-4 mb-6">
          <h4 className="font-sans text-sm font-semibold text-foreground mb-3">{myReview ? "Update Your Review" : "Write a Review"}</h4>
          <div className="flex gap-1 mb-3">{[1,2,3,4,5].map(s => <button key={s} onMouseEnter={() => setHoverRating(s)} onMouseLeave={() => setHoverRating(0)} onClick={() => setRating(s)}><Star size={24} className={`transition-colors ${s <= (hoverRating || rating) ? "fill-accent text-accent" : "text-muted"}`} /></button>)}</div>
          <textarea className="input-field text-sm min-h-[60px] mb-3" placeholder="Share your experience..." value={reviewText} onChange={e => setReviewText(e.target.value)} />
          <button onClick={submitReview} disabled={submitting} className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50"><Send size={14} /> {myReview ? "Update" : "Submit"}</button>
        </div>
      )}
      <div className="space-y-3">
        {reviews.map((r: any) => (
          <div key={r.id || r._id} className="bg-card rounded-xl border border-border p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">{(typeof r.user_id === "object" && r.user_id?.full_name ? r.user_id.full_name : r.author_name)?.charAt(0)?.toUpperCase() || "S"}</div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-sm font-semibold text-foreground">{(typeof r.user_id === "object" && r.user_id?.full_name) || r.author_name || "Student"}</span>
                    <div className="flex gap-0.5">{[1,2,3,4,5].map(s => <Star key={s} size={10} className={s <= r.rating ? "fill-accent text-accent" : "text-muted"} />)}</div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{new Date(r.createdAt || r.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                  {r.review && <p className="font-sans text-sm text-foreground/80 mt-2">{r.review}</p>}
                </div>
              </div>
              {(isAdmin || (user && reviewUserId(r) === String(user.id || (user as any)._id || ""))) && (
                <button onClick={() => deleteReview(r.id || r._id)} className="p-1 hover:bg-destructive/10 rounded text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
              )}
            </div>
          </div>
        ))}
        {reviews.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No reviews yet. Be the first!</p>}
      </div>
    </div>
  );
}
