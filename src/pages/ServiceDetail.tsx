import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { cmsApi } from "@/lib/api";
import { ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { getCmsIcon } from "@/lib/cmsIcons";
import { Seo } from "@/components/Seo";
import { plainTextFromHtml, truncateMeta } from "@/lib/seo";

export default function ServiceDetail() {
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
        const s = await cmsApi.getService(id);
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
        <Seo title="Service" path={`/services/${id || ""}`} />
        <div className="min-h-[50vh] pt-28 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="animate-spin" /> Loading…
        </div>
      </>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-[50vh] pt-28 px-6 text-center">
        <Seo title="Service not found" path={`/services/${id || ""}`} noindex />
        <p className="text-destructive mb-4">{error || "Service not found"}</p>
        <Link to="/services" className="text-primary hover:underline">
          Back to services
        </Link>
      </div>
    );
  }

  const Icon = getCmsIcon(data.icon);
  const slug = String(data.slug || id || "");
  const serviceDesc = truncateMeta(
    [data.description, data.detail ? plainTextFromHtml(data.detail, 120) : ""].filter(Boolean).join(" ") || data.title
  );

  return (
    <main className="pt-24 min-h-screen">
      <Seo
        title={data.title}
        description={serviceDesc}
        path={`/services/${slug}`}
        image={typeof data.image === "string" && data.image.startsWith("http") ? data.image : null}
      />
      <section className="bg-secondary py-12 px-6">
        <div className="max-w-3xl mx-auto">
          <Link to="/services" className="inline-flex items-center gap-2 text-sm text-secondary-foreground/70 hover:text-secondary-foreground mb-6">
            <ArrowLeft size={16} /> All services
          </Link>
          {data.image ? (
            <div className="mb-6 rounded-2xl overflow-hidden border border-border/50 max-h-72">
              <img src={data.image} alt="" className="w-full h-full object-cover max-h-72" />
            </div>
          ) : (
            <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-5">
              <Icon size={28} className="text-primary" />
            </div>
          )}
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-secondary-foreground">{data.title}</h1>
          <p className="font-sans text-secondary-foreground/70 mt-4 leading-relaxed">{data.description}</p>
        </div>
      </section>

      <section className="section-padding max-w-3xl mx-auto px-6">
        {data.detail ? (
          <div className="font-sans text-muted-foreground leading-relaxed [&_p]:mb-3" dangerouslySetInnerHTML={{ __html: data.detail }} />
        ) : (
          <p className="font-sans text-muted-foreground">More information coming soon.</p>
        )}

        {Array.isArray(data.features) && data.features.length > 0 && (
          <div className="mt-10">
            <h2 className="font-heading text-xl font-semibold text-foreground mb-4">What we cover</h2>
            <ul className="space-y-2">
              {data.features.map((f: string, i: number) => (
                <li key={i} className="flex items-center gap-2 font-sans text-sm text-foreground/90">
                  <CheckCircle size={16} className="text-primary shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-12">
          <Link to="/contact" className="btn-accent inline-flex items-center gap-2">
            Get in touch
          </Link>
        </div>
      </section>
    </main>
  );
}
