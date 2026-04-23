import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle, Loader2 } from "lucide-react";
import { cmsApi } from "@/lib/api";
import { getCmsIcon } from "@/lib/cmsIcons";
import { CMS_FALLBACK_SERVICES } from "@/data/cmsFallback";
import { useAosRefresh } from "@/hooks/useAosRefresh";
import { Seo } from "@/components/Seo";

export default function Services() {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useAosRefresh(services, loading);

  useEffect(() => {
    (async () => {
      try {
        const data = await cmsApi.getServices();
        setServices(data?.length ? data : CMS_FALLBACK_SERVICES);
      } catch {
        setServices(CMS_FALLBACK_SERVICES);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <div className="pt-24">
      <Seo
        title="Services"
        path="/services"
        description="Custom software, cloud & DevOps, cybersecurity, and data services. Explore how we support teams from training through delivery."
      />
      <section className="bg-secondary py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-heading text-4xl md:text-5xl font-bold text-secondary-foreground animate-fade-up">
            Our <span className="text-gradient">Services</span>
          </h1>
          <p className="font-sans text-secondary-foreground/60 mt-4 max-w-lg animate-fade-up" style={{ animationDelay: "0.1s" }}>
            End-to-end IT solutions from training to deployment, backed by industry expertise
          </p>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {loading ? (
            <div className="col-span-full flex justify-center py-16 text-muted-foreground gap-2">
              <Loader2 className="animate-spin" /> Loading services…
            </div>
          ) : (
            services.map((service, i) => {
              const Icon = getCmsIcon(service.icon);
              const slug = String(service.slug || service._id || service.id);
              const rowKey = String(service._id || service.id || slug || i);
              return (
                <div
                  key={rowKey}
                  className="card-tech p-8 flex flex-col overflow-hidden"
                  data-aos="fade-up"
                  data-aos-delay={Math.min(i * 100, 400)}
                >
                  {service.image ? (
                    <div className="-mx-8 -mt-8 mb-5 aspect-[16/9] bg-muted">
                      <img src={service.image} alt="" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-5">
                      <Icon size={28} className="text-primary" />
                    </div>
                  )}
                  <h3 className="font-heading text-xl font-semibold text-foreground mb-3">{service.title}</h3>
                  <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-5 flex-1">{service.description}</p>
                  <ul className="space-y-2 mb-6">
                    {(service.features || []).map((f: string, j: number) => (
                      <li key={j} className="flex items-center gap-2">
                        <CheckCircle size={14} className="text-primary shrink-0" />
                        <span className="font-sans text-sm text-foreground/80">{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={`/services/${encodeURIComponent(slug)}`}
                    className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 mt-auto"
                  >
                    View all details <ArrowRight size={14} />
                  </Link>
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className="section-padding bg-primary">
        <div className="max-w-3xl mx-auto text-center" data-aos="zoom-in-up">
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-primary-foreground">Need a Custom Solution?</h2>
          <p className="font-sans text-primary-foreground/70 mt-4">
            Let&apos;s discuss how SSL Cloud can help your business grow with the right technology solutions.
          </p>
          <Link to="/contact" className="btn-accent inline-flex items-center gap-2 mt-8">
            Get in Touch <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
