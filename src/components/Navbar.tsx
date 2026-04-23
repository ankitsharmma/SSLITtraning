import { useState, useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, Menu, X, Cloud, LogOut } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { CMS_FALLBACK_SITE } from "@/data/cmsFallback";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";

const navLinks = [
  { label: "Home", to: "/" },
  { label: "Courses", to: "/courses" },
  { label: "Services", to: "/services" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

/** Splits names like "SSL Cloud IT Training" into title + "IT TRAINING" subtitle to match brand header layout */
function splitBrandLines(siteName: string): { title: string; subtitle?: string } {
  const t = siteName.trim();
  const m = t.match(/^(.+?)\s+it\s+training$/i);
  if (m) return { title: m[1].trim(), subtitle: "IT TRAINING" };
  return { title: t };
}

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const site = useSiteSettings();
  const { totalItems } = useCart();
  const { user, isAdmin, signOut, profile } = useAuth();
  const location = useLocation();

  const visibleNavLinks = useMemo(() => {
    return navLinks.filter((link) => {
      if (link.to === "/services" && site.hide_nav_services) return false;
      if (link.to === "/about" && site.hide_nav_about) return false;
      return true;
    });
  }, [site.hide_nav_services, site.hide_nav_about]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  useEffect(() => {
    if (site.favicon_url) {
      let link = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = site.favicon_url;
    }
  }, [site.favicon_url]);

  const siteName = site.site_name || CMS_FALLBACK_SITE.site_name;
  const logoUrl = site.logo_url || CMS_FALLBACK_SITE.logo_url;
  const { title: brandTitle, subtitle: brandSubtitle } = splitBrandLines(siteName);
  const showThemeToggle = site.site_theme === "system";

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-500",
          isScrolled
            ? "bg-white/95 dark:bg-background/95 backdrop-blur-md shadow-md border-b border-neutral-200/90 dark:border-border py-3"
            : location.pathname === "/"
              ? "bg-background/75 backdrop-blur-xl border-b border-border/40 py-4"
              : "bg-transparent py-5"
        )}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 min-w-0 group">
            {logoUrl ? (
              <>
                <img
                  src={logoUrl}
                  alt=""
                  className="h-10 w-auto max-w-[200px] object-contain object-left shrink-0"
                />
                <span className="sr-only">{siteName}</span>
              </>
            ) : (
              <>
                <div
                  className="h-11 w-11 shrink-0 rounded-2xl bg-primary flex items-center justify-center shadow-md shadow-black/10 transition-transform duration-300 group-hover:scale-[1.02]"
                  aria-hidden
                >
                  <Cloud size={22} strokeWidth={1.65} className="text-primary-foreground" fill="none" />
                </div>
                <div className="flex flex-col justify-center gap-0.5 min-w-0 text-left">
                  <span
                    className={cn(
                      "font-sans text-lg sm:text-xl font-bold tracking-tight truncate max-w-[200px] sm:max-w-[280px]",
                      isScrolled ? "text-foreground" : "text-foreground"
                    )}
                  >
                    {brandTitle}
                  </span>
                  {brandSubtitle ? (
                    <span
                      className="font-sans text-[10px] sm:text-[11px] tracking-[0.22em] uppercase leading-none text-muted-foreground"
                    >
                      {brandSubtitle}
                    </span>
                  ) : null}
                </div>
              </>
            )}
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            {visibleNavLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  "font-sans text-sm font-medium transition-all duration-300 hover:text-primary relative after:content-[''] after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:bg-primary after:rounded-full after:transition-all after:duration-300",
                  location.pathname === link.to
                    ? "text-primary after:w-full"
                    : "text-foreground/75 after:w-0 hover:after:w-full hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/cart"
              className="relative p-2 text-foreground hover:text-primary transition-colors duration-300"
              aria-label="Cart"
            >
              <ShoppingCart size={20} strokeWidth={1.8} />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-accent-foreground text-[10px] font-bold rounded-full flex items-center justify-center animate-scale-in">
                  {totalItems > 9 ? "9+" : totalItems}
                </span>
              )}
            </Link>

            {user ? (
              <div className="hidden md:flex items-center gap-2">
                <Tooltip delayDuration={300}>
                  <TooltipTrigger asChild>
                    <Link
                      to="/dashboard"
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-sans font-medium text-foreground/85 hover:text-primary transition-colors"
                      )}
                    >
                      <UserAvatar src={profile?.avatar_url || user?.avatar_url} name={profile?.full_name || user?.name} className="h-8 w-8" />
                      <span className="max-w-[120px] truncate">{profile?.full_name || user?.name || "Dashboard"}</span>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-left font-sans text-xs">
                    <p className="font-semibold text-foreground">{profile?.full_name || user?.name}</p>
                    <p className="text-muted-foreground">{user.email}</p>
                    {profile?.phone ? <p className="text-muted-foreground mt-1">Phone: {profile.phone}</p> : null}
                    <p className="text-muted-foreground mt-1 capitalize">Role: {user.role}</p>
                    {profile?.access_expires_at && user.role === "student" ? (
                      <p className="text-muted-foreground mt-1">
                        Panel access until: {new Date(profile.access_expires_at).toLocaleDateString(undefined, { dateStyle: "medium" })}
                      </p>
                    ) : null}
                  </TooltipContent>
                </Tooltip>
                {isAdmin && (
                  <Link to="/admin" className="text-xs font-sans font-semibold text-accent hover:text-accent/80 transition-colors">
                    Admin
                  </Link>
                )}
              </div>
            ) : (
              <Link to="/auth" className="hidden md:inline-flex btn-accent text-xs px-5 py-2.5">
                Login
              </Link>
            )}

            {showThemeToggle ? (
              <ThemeToggle className="text-foreground hover:bg-muted hover:text-foreground" />
            ) : null}

            <button
              className="md:hidden p-2 text-foreground hover:text-primary transition-colors duration-300"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      <div className={`fixed inset-0 z-40 md:hidden transition-all duration-500 ${menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}>
        <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
        <nav className={`absolute top-0 right-0 h-full w-72 bg-background shadow-tech-lg flex flex-col pt-24 pb-12 px-8 transition-transform duration-500 ${menuOpen ? "translate-x-0" : "translate-x-full"}`}>
          {visibleNavLinks.map((link, i) => (
            <Link
              key={link.to}
              to={link.to}
              style={{ transitionDelay: menuOpen ? `${i * 60}ms` : "0ms" }}
              className={`font-heading text-xl font-medium py-4 border-b border-border transition-all duration-300 hover:text-primary ${
                location.pathname === link.to ? "text-primary" : "text-foreground"
              } ${menuOpen ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4"}`}
            >
              {link.label}
            </Link>
          ))}
          <Link to="/cart" className="mt-6 btn-accent text-center text-sm">Cart ({totalItems})</Link>
          {user ? (
            <>
              <div className="mt-4 flex items-center gap-3 px-1 py-2 border-b border-border">
                <UserAvatar src={profile?.avatar_url || user?.avatar_url} name={profile?.full_name || user?.name} className="h-10 w-10" />
                <div className="min-w-0 text-left">
                  <p className="font-sans text-sm font-medium text-foreground truncate">{profile?.full_name || user?.name || "Account"}</p>
                  <p className="font-sans text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
              </div>
              <Link to="/dashboard" className="mt-3 btn-primary text-center text-sm">Dashboard</Link>
              {isAdmin && <Link to="/admin" className="mt-2 btn-outline text-center text-sm">Admin Panel</Link>}
              <button onClick={signOut} className="mt-3 flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-destructive transition-colors">
                <LogOut size={16} /> Sign Out
              </button>
            </>
          ) : (
            <Link to="/auth" className="mt-3 btn-primary text-center text-sm">Login</Link>
          )}
        </nav>
      </div>
    </>
  );
}
