import { Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { carouselItemPeek, createCarouselAutoplay } from "@/lib/carouselAutoplay";
import { Users, Award, Target, ArrowRight, Loader2 } from "lucide-react";
import { cmsApi } from "@/lib/api";
import { CMS_FALLBACK_TEAM } from "@/data/cmsFallback";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import { Seo } from "@/components/Seo";
import { useSiteSettings } from "@/hooks/useSiteSettings";

const values = [
  { icon: Target, title: "Mission-Driven", desc: "Bridging the gap between academic learning and industry demands through practical, hands-on training." },
  { icon: Award, title: "Industry-Recognized", desc: "Our certifications are recognized by top employers worldwide, giving you a competitive edge." },
  { icon: Users, title: "Community First", desc: "Join a thriving community of 15,000+ learners, mentors, and industry professionals." },
];

export default function About() {
  const site = useSiteSettings();
  const [team, setTeam] = useState<any[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);

  const autoplayTeam = useMemo(() => createCarouselAutoplay(4600), []);
  const canLoopTeam = team.length > 1;

  useEffect(() => {
    if (site.hide_about_team) {
      setTeam([]);
      setTeamLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setTeamLoading(true);
      try {
        const data = await cmsApi.getTeam();
        if (!cancelled) setTeam(data?.length ? data : CMS_FALLBACK_TEAM);
      } catch {
        if (!cancelled) setTeam(CMS_FALLBACK_TEAM);
      }
      if (!cancelled) setTeamLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [site.hide_about_team]);

  return (
    <main className="min-h-screen pt-24">
      <Seo
        title="About"
        path="/about"
        description="SSL Cloud IT Training — our mission, values, and expert team. Practical tech education and certifications since 2019."
      />
      {/* Hero */}
      <section className="bg-secondary py-20 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="font-heading text-4xl md:text-5xl font-bold text-secondary-foreground leading-tight">
              Building the Next Generation of <span className="text-gradient">Tech Leaders</span>
            </h1>
            <p className="font-sans text-secondary-foreground/70 mt-6 leading-relaxed">
              SSL Cloud is a premier IT training institute dedicated to empowering individuals and organizations with cutting-edge technology skills. Founded in 2019, we've helped thousands of students launch successful careers in tech.
            </p>
            <div className="flex gap-4 mt-8">
              <Link to="/courses" className="btn-accent inline-flex items-center gap-2">Explore Courses <ArrowRight size={16} /></Link>
              <Link to="/contact" className="btn-outline border-secondary-foreground/30 text-secondary-foreground hover:bg-secondary-foreground hover:text-secondary">Contact Us</Link>
            </div>
          </div>
          <div className="relative rounded-2xl overflow-hidden shadow-tech-lg">
            <img src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80" alt="SSL Cloud team" className="w-full h-[400px] object-cover" />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: "15K+", label: "Graduates" },
            { value: "95%", label: "Job Placement" },
            { value: "50+", label: "Expert Instructors" },
            { value: "200+", label: "Courses" },
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <div className="font-heading text-3xl md:text-4xl font-bold text-primary">{stat.value}</div>
              <div className="font-sans text-sm text-muted-foreground mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="section-padding bg-background">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground">Our <span className="text-gradient">Values</span></h2>
            <p className="font-sans text-muted-foreground mt-4 max-w-lg mx-auto">What makes SSL Cloud different from other training institutes</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((v, i) => (
              <div key={i} className="card-tech p-8 text-center">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <v.icon size={28} className="text-primary" />
                </div>
                <h3 className="font-heading text-xl font-semibold text-foreground mb-3">{v.title}</h3>
                <p className="font-sans text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      {!site.hide_about_team && (
        <section className="section-padding bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-14 max-w-2xl mx-auto px-4">
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground">Meet Our <span className="text-gradient">Team</span></h2>
              <p className="font-sans text-muted-foreground mt-4 leading-relaxed">
                Instructors and leaders who blend real industry experience with a passion for teaching—so you learn what actually works on the job, not just theory from a slide deck.
              </p>
            </div>
            {teamLoading ? (
              <div className="flex justify-center py-12 text-muted-foreground gap-2">
                <Loader2 className="animate-spin" /> Loading team…
              </div>
            ) : team.length === 0 ? (
              <p className="text-center text-muted-foreground py-12">No team members to show yet.</p>
            ) : (
              <div className="relative px-1 sm:px-8 md:px-12">
                <Carousel opts={{ align: "start", loop: canLoopTeam }} plugins={[autoplayTeam]} className="w-full">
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
                    {team.map((member) => {
                      const slug = String(member.slug || member._id || member.id);
                      const rowKey = String(member._id || member.id || slug);
                      return (
                        <CarouselItem key={rowKey} className={carouselItemPeek}>
                          <Link
                            to={`/team/${encodeURIComponent(slug)}`}
                            className="group bg-card rounded-xl overflow-hidden border border-border/80 shadow-sm hover:shadow-md hover:border-primary/20 hover:-translate-y-0.5 transition-all duration-300 flex flex-col text-left h-full w-full max-w-[260px] mx-auto"
                          >
                            <div className="relative w-full aspect-[4/5] shrink-0 overflow-hidden bg-muted">
                              <img
                                src={member.image}
                                alt={member.name}
                                className="absolute inset-0 h-full w-full object-cover object-[center_22%]"
                                loading="lazy"
                                decoding="async"
                                sizes="(max-width: 768px) 88vw, 260px"
                              />
                            </div>
                            <div className="p-3.5 sm:p-4 flex flex-col flex-1 min-h-0 gap-0">
                              <h3 className="font-heading text-[0.9375rem] font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
                                {member.name}
                              </h3>
                              <p className="font-sans text-[11px] sm:text-xs text-primary font-semibold mt-1 leading-snug line-clamp-2">{member.role}</p>
                              <p className="font-sans text-xs text-muted-foreground mt-2 line-clamp-3 leading-relaxed flex-1">
                                {member.bio}
                              </p>
                              <span className="inline-flex items-center gap-1 mt-3 text-xs font-medium text-primary pt-0.5">
                                View profile <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" />
                              </span>
                            </div>
                          </Link>
                        </CarouselItem>
                      );
                    })}
                  </CarouselContent>
                </Carousel>
              </div>
            )}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="section-padding bg-primary">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-primary-foreground">Ready to Transform Your Career?</h2>
          <p className="font-sans text-primary-foreground/70 mt-4">Join thousands of successful graduates and start your tech journey today.</p>
          <Link to="/courses" className="btn-accent inline-flex items-center gap-2 mt-8">Browse Courses <ArrowRight size={16} /></Link>
        </div>
      </section>
    </main>
  );
}
