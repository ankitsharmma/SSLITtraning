import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { cmsApi } from "@/lib/api";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Seo } from "@/components/Seo";
import { plainTextFromHtml, truncateMeta } from "@/lib/seo";

export default function TeamMemberDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const s = await cmsApi.getTeamMember(id);
        if (!cancelled) setData(s);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Not found");
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <>
        <Seo title="Team" path={`/team/${id || ""}`} />
        <div className="min-h-[50vh] pt-28 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="animate-spin" /> Loading…
        </div>
      </>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-[50vh] pt-28 px-6 text-center">
        <Seo title="Team member not found" path={`/team/${id || ""}`} noindex />
        <p className="text-destructive mb-4">{error || "Not found"}</p>
        <Link to="/about" className="text-primary hover:underline">
          Back to About
        </Link>
      </div>
    );
  }

  const memberDesc = truncateMeta(
    [data.role, data.bio, data.detail ? plainTextFromHtml(data.detail, 100) : ""].filter(Boolean).join(" · ") || data.name
  );
  const memberImage =
    typeof data.image === "string" && data.image.startsWith("http") ? data.image : null;

  return (
    <main className="pt-24 min-h-screen">
      <Seo title={data.name} description={memberDesc} path={`/team/${id || ""}`} image={memberImage} />
      <section className="max-w-3xl mx-auto px-6 py-12">
        <Link to="/about" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft size={16} /> Meet our team
        </Link>
        <div className="flex flex-col sm:flex-row gap-8 items-start">
          <div className="relative w-full max-w-[260px] sm:max-w-none sm:w-60 shrink-0 aspect-[4/5] overflow-hidden rounded-xl border border-border bg-muted shadow-sm">
            <img
              src={data.image || "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&q=85&fit=crop"}
              alt={data.name}
              className="absolute inset-0 h-full w-full object-cover object-[center_22%]"
            />
          </div>
          <div>
            <h1 className="font-heading text-3xl font-bold text-foreground">{data.name}</h1>
            <p className="text-primary font-medium mt-1">{data.role}</p>
            <p className="font-sans text-muted-foreground mt-4 leading-relaxed">{data.bio}</p>
            {data.detail ? (
              <div className="mt-6 font-sans text-muted-foreground leading-relaxed [&_p]:mb-3" dangerouslySetInnerHTML={{ __html: data.detail }} />
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
