import { Link } from "react-router-dom";
import { Cloud, Linkedin, Twitter, Youtube, Mail, Phone, MapPin } from "lucide-react";
import { useSiteSettings } from "@/hooks/useSiteSettings";

export default function Footer() {
  const s = useSiteSettings();
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-auto bg-secondary text-secondary-foreground rounded-t-3xl shadow-[0_-12px_48px_-16px_rgba(15,23,42,0.08)] dark:shadow-[0_-12px_48px_-16px_rgba(0,0,0,0.35)]">
      <div
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-primary/35 to-transparent sm:inset-x-16"
        aria-hidden
      />
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-14 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              {s.logo_url ? (
                <img src={s.logo_url} alt="" className="h-9 w-auto max-w-[140px] object-contain" />
              ) : (
                <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center">
                  <Cloud size={20} className="text-primary-foreground" />
                </div>
              )}
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-heading text-lg font-bold text-secondary-foreground truncate max-w-[200px]">{s.site_name}</span>
                <span className="font-sans text-[10px] text-secondary-foreground/50 tracking-widest uppercase">IT Training</span>
              </div>
            </div>
            <p className="font-sans text-sm text-secondary-foreground/60 leading-relaxed mt-4 max-w-xs">
              Empowering careers through industry-leading IT training and certification programs. Learn from experts, build real skills.
            </p>
            <div className="flex gap-3 mt-6">
              {[Linkedin, Twitter, Youtube].map((Icon, i) => (
                <a key={i} href="#" className="p-2 border border-secondary-foreground/20 rounded-lg hover:border-primary hover:text-primary transition-all duration-300 motion-safe:hover:scale-110 motion-safe:active:scale-95">
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Courses */}
          <div>
            <h4 className="font-heading text-sm font-semibold text-primary mb-6">Courses</h4>
            <ul className="space-y-3">
              {["Web Development", "Cloud & DevOps", "Cybersecurity", "Data Science"].map((item) => (
                <li key={item}>
                  <Link to="/courses" className="interactive-link font-sans text-sm text-secondary-foreground/60 inline-block">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-heading text-sm font-semibold text-primary mb-6">Company</h4>
            <ul className="space-y-3">
              {[
                { label: "About Us", to: "/about" },
                { label: "Services", to: "/services" },
                { label: "Contact", to: "/contact" },
                { label: "Careers", to: "/contact" },
              ].map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="interactive-link font-sans text-sm text-secondary-foreground/60 inline-block">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading text-sm font-semibold text-primary mb-6">Contact</h4>
            <div className="space-y-3">
              <div className="flex gap-3 text-sm text-secondary-foreground/60">
                <MapPin size={14} className="mt-0.5 shrink-0 text-primary" />
                <span className="font-sans leading-relaxed whitespace-pre-line">{s.address}</span>
              </div>
              <div className="flex gap-3 text-sm text-secondary-foreground/60">
                <Phone size={14} className="mt-0.5 shrink-0 text-primary" />
                <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="font-sans hover:text-primary transition-colors">
                  {s.phone}
                </a>
              </div>
              <div className="flex gap-3 text-sm text-secondary-foreground/60">
                <Mail size={14} className="mt-0.5 shrink-0 text-primary" />
                <a href={`mailto:${s.contact_email}`} className="font-sans hover:text-primary transition-colors break-all">
                  {s.contact_email}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-secondary-foreground/10 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="font-sans text-xs text-secondary-foreground/40">
            © {year} {s.site_name}. All rights reserved.
          </p>
          <div className="flex gap-6">
            {["Privacy Policy", "Terms of Service", "Refund Policy"].map((item) => (
              <a key={item} href="#" className="font-sans text-xs text-secondary-foreground/40 hover:text-primary transition-colors duration-300">
                {item}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
