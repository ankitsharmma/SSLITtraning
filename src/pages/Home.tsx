import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { carouselItemPeek, createCarouselAutoplay } from "@/lib/carouselAutoplay";
import { ArrowRight, Shield, Cloud, Code, BarChart3, Award, CheckCircle, Star, Sparkles, Clock, Video } from "lucide-react";
import CourseCard from "@/components/CourseCard";
import { Course } from "@/data/courses";
import { coursesApi, cmsApi } from "@/lib/api";
import { CMS_FALLBACK_OFFERS, CMS_FALLBACK_TESTIMONIALS } from "@/data/cmsFallback";
import { mapDbCourse } from "@/lib/mapDbCourse";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useAosRefresh } from "@/hooks/useAosRefresh";
import { cn } from "@/lib/utils";
import { Seo } from "@/components/Seo";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { CMS_FALLBACK_SITE } from "@/data/cmsFallback";
import { DEFAULT_DESCRIPTION, SITE_NAME, getSiteUrl } from "@/lib/seo";

const stats = [
  { value: "15K+", label: "Students enrolled", sub: "Trusted by learners" },
  { value: "95%", label: "Positive outcomes", sub: "Career-focused support" },
  { value: "50+", label: "Expert mentors", sub: "Industry-led sessions" },
  { value: "200+", label: "Courses & labs", sub: "Always updating" },
];

const heroHighlights = [
  { icon: Sparkles, title: "Job-ready skills", desc: "Projects that mirror real work." },
  { icon: Clock, title: "Flexible schedules", desc: "Live & recorded options." },
  { icon: Video, title: "Live mentorship", desc: "Ask experts in every sprint." },
];

const features = [
  { icon: Code, title: "Web Development", desc: "Master React, Node.js, and modern full-stack development" },
  { icon: Cloud, title: "Cloud & DevOps", desc: "AWS, Docker, Kubernetes — get cloud certified" },
  { icon: Shield, title: "Cybersecurity", desc: "Ethical hacking, penetration testing, and security certs" },
  { icon: BarChart3, title: "Data Science", desc: "Python, ML, Power BI — turn data into insights" },
];

export default function Home() {
  const site = useSiteSettings();
  const [featuredCourses, setFeaturedCourses] = useState<Course[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [successStories, setSuccessStories] = useState<any[]>([]);

  const autoplayFeatured = useMemo(() => createCarouselAutoplay(5000), []);
  const autoplayStories = useMemo(() => createCarouselAutoplay(5500), []);

  const canLoopFeatured = featuredCourses.length > 1;
  const canLoopStories = successStories.length > 1;

  useAosRefresh(featuredCourses, offers, successStories);

  useEffect(() => {
    async function fetchFeatured() {
      try {
        const data = await coursesApi.getAll("published=true&featured=true&limit=3");
        if (data) setFeaturedCourses(data.map(mapDbCourse));
      } catch { /* ignore */ }
    }
    fetchFeatured();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const data = await cmsApi.getOffers();
        setOffers(data?.length ? data : CMS_FALLBACK_OFFERS);
      } catch {
        setOffers(CMS_FALLBACK_OFFERS);
      }
    })();
  }, []);

  useEffect(() => {
    async function loadStories() {
      try {
        const data = await cmsApi.getTestimonials();
        setSuccessStories(Array.isArray(data) ? data : []);
      } catch {
        setSuccessStories(CMS_FALLBACK_TESTIMONIALS);
      }
    }
    loadStories();
    const onVis = () => {
      if (document.visibilityState === "visible") loadStories();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const heroFaces = site.hide_home_testimonials ? [] : successStories.slice(0, 4);

  const seoJsonLd = useMemo(() => {
    const url = getSiteUrl();
    return [
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        ...(url ? { url: `${url}/` } : {}),
      },
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: SITE_NAME,
        email: CMS_FALLBACK_SITE.contact_email,
        ...(url ? { url: `${url}/` } : {}),
      },
    ];
  }, []);

  return (
    <div className="overflow-x-hidden">
      <Seo path="/" jsonLd={seoJsonLd} />
      {/* Hero — Goro-style: airy, cream, large type, soft shapes */}
      <section className="relative pt-24 pb-16 md:pb-24 lg:pt-28">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute -right-20 top-10 h-[420px] w-[420px] rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -left-16 bottom-0 h-[320px] w-[320px] rounded-full bg-[hsl(175_45%_75%/0.35)] blur-3xl" />
          <div className="absolute left-1/2 top-24 h-px w-[min(90%,48rem)] -translate-x-1/2 bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-7" data-aos="fade-up" data-aos-duration="700">
              <span className="section-eyebrow">Unlock your full potential</span>
              <h1 className="font-heading text-4xl font-extrabold leading-[1.12] tracking-tight text-foreground sm:text-5xl lg:text-[3.15rem]">
                Elevate your career with{" "}
                <span className="text-gradient">expert-led</span> IT training & mentorship
              </h1>
              <p className="max-w-xl font-sans text-lg leading-relaxed text-muted-foreground">
                Certifications, real projects, and career support—graduate job-ready with a smooth learning experience designed for busy professionals.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link to="/courses" className="btn-primary inline-flex items-center gap-2">
                  Explore courses <ArrowRight size={18} />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center rounded-full border-2 border-primary/25 bg-card px-7 py-3.5 font-sans text-sm font-semibold text-foreground shadow-sm transition-all duration-300 hover:border-primary/40 hover:bg-muted/50 motion-safe:hover:scale-[1.02]"
                >
                  Talk to an advisor
                </Link>
              </div>
              {!site.hide_home_testimonials && (
                <div className="flex flex-wrap items-center gap-6 border-t border-border/60 pt-8">
                  <div className="flex -space-x-2">
                    {Array.from({ length: 4 }).map((_, i) => {
                      const t = heroFaces[i];
                      return (
                        <div
                          key={t ? String(t._id || t.id || i) : `face-${i}`}
                          className="h-11 w-11 overflow-hidden rounded-full border-2 border-card ring-2 ring-primary/15 shadow-sm"
                        >
                          {t?.image ? (
                            <img src={t.image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full bg-gradient-to-br from-primary/50 to-cyan/40" aria-hidden />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={16} className="fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <p className="mt-1 font-sans text-xs text-muted-foreground">Loved by students & hiring partners</p>
                  </div>
                </div>
              )}
            </div>

            <div className="relative mx-auto w-full max-w-md lg:max-w-none" data-aos="fade-up" data-aos-delay="120" data-aos-duration="800">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-primary/20 via-transparent to-cyan/15 blur-2xl" aria-hidden />
              <div className="relative overflow-hidden rounded-[2rem] border border-border/50 bg-card shadow-2xl shadow-primary/10">
                <img
                  src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1000&q=80"
                  alt="Students learning in a modern classroom"
                  className="aspect-[4/5] w-full object-cover sm:aspect-[5/6]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/10 via-transparent to-transparent" />
              </div>
              <div className="absolute -bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[min(100%,18rem)]">
                <div className="glass p-4 shadow-lg transition duration-300 hover:-translate-y-1">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/12">
                      <Award className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-heading text-sm font-bold text-foreground">Cert-ready tracks</p>
                      <p className="font-sans text-xs text-muted-foreground">Labs · Projects · Mentorship</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute right-4 top-5 rounded-2xl border border-border/50 bg-card/95 px-4 py-2.5 shadow-lg backdrop-blur-sm sm:right-6">
                <p className="font-heading text-2xl font-bold text-primary">15K+</p>
                <p className="font-sans text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Learners</p>
              </div>
            </div>
          </div>

          {/* Mini highlight row — coaching kit pattern */}
          <div className="mt-16 grid gap-4 sm:grid-cols-3" data-aos="fade-up" data-aos-delay="200">
            {heroHighlights.map((h) => (
              <div
                key={h.title}
                className="flex gap-4 rounded-3xl border border-border/60 bg-card/80 px-5 py-4 shadow-sm backdrop-blur-sm transition duration-300 hover:border-primary/25 hover:shadow-md"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                  <h.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-foreground">{h.title}</p>
                  <p className="font-sans text-xs text-muted-foreground mt-0.5 leading-relaxed">{h.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats — soft cards */}
      <section className="goro-band-light border-y border-border/50">
        <div className="max-w-7xl mx-auto px-6 py-12 md:py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {stats.map((stat, i) => (
              <div
                key={stat.label}
                className="rounded-3xl border border-border/50 bg-card p-6 text-center shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/5"
                data-aos="zoom-in-up"
                data-aos-delay={i * 80}
              >
                <div className="font-heading text-3xl md:text-4xl font-extrabold text-primary">{stat.value}</div>
                <div className="font-heading text-sm font-semibold text-foreground mt-2">{stat.label}</div>
                <div className="font-sans text-xs text-muted-foreground mt-1">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Training Areas */}
      <section className="section-padding bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14 max-w-2xl mx-auto" data-aos="fade-up">
            <span className="section-eyebrow">What we teach</span>
            <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-foreground">
              Training <span className="text-gradient">domains</span>
            </h2>
            <p className="font-sans text-muted-foreground mt-4 leading-relaxed">
              Master in-demand skills with courses designed by industry experts—same stack employers use today.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <Link to="/courses" key={i} className="card-tech p-6 group" data-aos="fade-up" data-aos-delay={i * 100}>
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <f.icon size={24} className="text-primary group-hover:text-primary-foreground transition-colors" />
                </div>
                <h3 className="font-heading text-lg font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="font-sans text-sm text-muted-foreground">{f.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="section-padding goro-band-light">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10" data-aos="fade-up">
            <div>
              <span className="section-eyebrow">Popular programs</span>
              <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-foreground">Featured courses</h2>
              <p className="font-sans text-muted-foreground mt-2 max-w-lg">Our most enrolled programs with proven outcomes.</p>
            </div>
            <Link to="/courses" className="hidden md:inline-flex items-center gap-2 font-sans text-sm font-medium text-primary hover:text-primary/80 transition-colors">
              View All <ArrowRight size={16} />
            </Link>
          </div>
          {featuredCourses.length === 0 ? (
            <p className="text-muted-foreground text-center py-12">No featured courses yet.</p>
          ) : (
            <div className="relative px-1 sm:px-8 md:px-12" data-aos="fade-up">
              <Carousel opts={{ align: "start", loop: canLoopFeatured }} plugins={[autoplayFeatured]} className="w-full">
                <CarouselPrevious
                  className={cn(
                    "h-10 w-10 border-2 border-border bg-background/95 shadow-md",
                    "-translate-y-1/2 top-1/2 z-10",
                    "left-0 sm:left-1 md:left-0"
                  )}
                />
                <CarouselNext
                  className={cn(
                    "h-10 w-10 border-2 border-border bg-background/95 shadow-md",
                    "-translate-y-1/2 top-1/2 z-10",
                    "right-0 sm:right-1 md:right-0"
                  )}
                />
                <CarouselContent className="-ml-3 pb-1">
                  {featuredCourses.map(course => (
                    <CarouselItem key={course.id} className={carouselItemPeek}>
                      <CourseCard course={course} />
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
            </div>
          )}
          <div className="text-center mt-10 md:hidden">
            <Link to="/courses" className="btn-primary inline-flex items-center gap-2">View All Courses <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* Offers (from CMS) */}
      {!site.hide_home_offers && offers.length > 0 && (
        <section className="section-padding bg-background border-y border-border/50">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-10 max-w-xl mx-auto" data-aos="fade-up">
              <span className="section-eyebrow">Limited time</span>
              <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-foreground">
                Current <span className="text-gradient">offers</span>
              </h2>
              <p className="font-sans text-muted-foreground mt-3">Promotions and bundles—grab them before they end.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {offers.map((o, i) => {
                const href = o.cta_link || "/courses";
                const inner = (
                  <>
                    {o.image && (
                      <div className="aspect-[16/9] -mx-6 -mt-6 mb-4 overflow-hidden rounded-t-xl">
                        <img src={o.image} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}
                    {o.badge && (
                      <span className="inline-block text-[10px] uppercase font-bold tracking-wider text-primary bg-primary/10 px-2 py-1 rounded-md mb-2">
                        {o.badge}
                      </span>
                    )}
                    <h3 className="font-heading text-lg font-semibold text-foreground mb-2">{o.title}</h3>
                    <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-4">{o.description}</p>
                    <span className="font-sans text-sm font-medium text-primary inline-flex items-center gap-1">
                      {o.cta_label || "View"} <ArrowRight size={14} />
                    </span>
                  </>
                );
                const cardClass =
                  "card-tech p-6 text-left block transition-all hover:border-primary/30 " +
                  (o.image ? "pt-0 overflow-hidden" : "");
                const aos = { "data-aos": "fade-up" as const, "data-aos-delay": i * 120 };
                return href.startsWith("http") ? (
                  <a key={String(o._id || o.id || i)} href={href} target="_blank" rel="noreferrer" className={cardClass} {...aos}>
                    {inner}
                  </a>
                ) : (
                  <Link key={String(o._id || o.id || i)} to={href} className={cardClass} {...aos}>
                    {inner}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="section-padding goro-band-light">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div data-aos="fade-right">
            <span className="section-eyebrow">Why us</span>
            <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-foreground">
              Why choose <span className="text-gradient">SSL Cloud</span>?
            </h2>
            <p className="font-sans text-muted-foreground mt-4 leading-relaxed">
              We don't just teach theory — we build job-ready professionals with hands-on experience and industry mentorship.
            </p>
            <div className="space-y-4 mt-8">
              {[
                "Live instructor-led sessions with industry experts",
                "Hands-on projects with real-world applications",
                "Industry-recognized certifications included",
                "1-on-1 career mentorship and job placement support",
                "Lifetime access to course materials and updates",
                "Flexible payment plans available",
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <CheckCircle size={18} className="text-primary mt-0.5 shrink-0" />
                  <span className="font-sans text-sm text-foreground/80">{item}</span>
                </div>
              ))}
            </div>
            <Link to="/about" className="btn-primary inline-flex items-center gap-2 mt-8">
              About Us <ArrowRight size={16} />
            </Link>
          </div>
          <div data-aos="fade-left" data-aos-delay="120">
            <div className="relative rounded-[2rem] overflow-hidden border border-border/50 shadow-xl shadow-primary/10 transition-transform duration-500 hover:scale-[1.02]">
              <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80" alt="Students collaborating" className="w-full h-[420px] object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Student success stories (CMS — Admin → Website content → Success stories) */}
      {!site.hide_home_testimonials && successStories.length > 0 && (
        <section className="section-padding bg-background border-y border-border/50">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-14 max-w-2xl mx-auto" data-aos="fade-up">
              <span className="section-eyebrow">Testimonials</span>
              <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-foreground">Student success stories</h2>
              <p className="font-sans text-muted-foreground mt-4 leading-relaxed">Hear from graduates who transformed their careers with our programs.</p>
            </div>
            <div className="relative px-1 sm:px-8 md:px-12" data-aos="fade-up" data-aos-delay="80">
              <Carousel opts={{ align: "start", loop: canLoopStories }} plugins={[autoplayStories]} className="w-full">
                <CarouselPrevious
                  className={cn(
                    "h-10 w-10 border-2 border-border bg-card text-foreground shadow-md hover:bg-muted",
                    "-translate-y-1/2 top-1/2 z-10",
                    "left-0 sm:left-1 md:left-0"
                  )}
                />
                <CarouselNext
                  className={cn(
                    "h-10 w-10 border-2 border-border bg-card text-foreground shadow-md hover:bg-muted",
                    "-translate-y-1/2 top-1/2 z-10",
                    "right-0 sm:right-1 md:right-0"
                  )}
                />
                <CarouselContent className="-ml-3">
                  {successStories.map((t, i) => {
                    const stars = Math.min(5, Math.max(1, Number(t.rating) || 5));
                    const id = String(t._id || t.id || i);
                    return (
                      <CarouselItem key={id} className={carouselItemPeek}>
                        <div className="rounded-3xl border border-border/60 bg-card p-6 h-full min-h-[220px] shadow-sm transition-all duration-300 hover:border-primary/25 hover:shadow-lg hover:-translate-y-1">
                          <div className="flex items-center gap-1 mb-4">
                            {[...Array(stars)].map((_, j) => (
                              <Star key={j} size={14} className="fill-amber-400 text-amber-400" />
                            ))}
                          </div>
                          <p className="font-sans text-sm text-muted-foreground leading-relaxed italic">"{t.text}"</p>
                          <div className="flex items-center gap-3 mt-6">
                            <img
                              src={t.image || "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=200&q=80"}
                              alt=""
                              className="w-10 h-10 rounded-full object-cover ring-2 ring-border"
                            />
                            <div>
                              <p className="font-heading text-sm font-bold text-foreground">{t.name}</p>
                              <p className="font-sans text-xs text-muted-foreground">{t.role}</p>
                            </div>
                          </div>
                        </div>
                      </CarouselItem>
                    );
                  })}
                </CarouselContent>
              </Carousel>
            </div>
          </div>
        </section>
      )}

      {/* CTA — discovery session style */}
      <section className="section-padding relative overflow-hidden">
        <div className="absolute inset-0 bg-secondary" aria-hidden />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_120%,hsl(var(--primary)/0.25),transparent)]" aria-hidden />
        <div className="relative z-10 max-w-3xl mx-auto text-center px-4" data-aos="zoom-in-up">
          <span className="inline-block font-sans text-[11px] font-bold uppercase tracking-[0.22em] text-white/70 mb-3">Stay in the loop</span>
          <h2 className="font-heading text-3xl md:text-4xl font-extrabold text-secondary-foreground">
            Ready to start your <span className="text-white">tech journey</span>?
          </h2>
          <p className="font-sans text-secondary-foreground/75 mt-4 leading-relaxed">
            Get course updates, free resources, and offers—no spam.
          </p>
          <form className="flex flex-col sm:flex-row gap-3 mt-8 max-w-md mx-auto" onSubmit={(e) => e.preventDefault()}>
            <input type="email" placeholder="Your email" className="input-field flex-1 border-white/10 bg-white/10 text-white placeholder:text-white/50 focus:ring-white/30" />
            <button type="submit" className="btn-accent whitespace-nowrap shadow-xl">
              Subscribe
            </button>
          </form>
          <p className="font-sans text-xs text-secondary-foreground/50 mt-3">Unsubscribe anytime.</p>
        </div>
      </section>
    </div>
  );
}
