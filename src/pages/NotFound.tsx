import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <main className="min-h-screen flex items-center justify-center pt-20 px-6">
      <Seo title="Page not found" noindex description="The page you requested does not exist on this site." />
      <div className="text-center">
        <p className="font-sans text-xs tracking-[0.4em] uppercase text-accent mb-4">404</p>
        <h1 className="font-serif text-5xl md:text-6xl font-light text-foreground mb-4">
          Page Not Found
        </h1>
        <p className="font-sans text-sm text-muted-foreground mb-10 max-w-sm mx-auto leading-relaxed">
          We couldn't find what you were looking for — perhaps it's been whisked away like a fresh batch of cookies.
        </p>
        <Link to="/" className="btn-luxury">
          Return Home
        </Link>
      </div>
    </main>
  );
};

export default NotFound;

