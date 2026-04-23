import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Cloud, Eye, EyeOff, Loader2 } from "lucide-react";
import { Seo } from "@/components/Seo";

export default function Auth() {
  const { user, loading, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <>
        <Seo title="Sign in" path="/auth" noindex />
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </>
    );
  }
  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const { error: err } = await signIn(email, password);
    if (err) setError(err.message || "Sign in failed");

    setSubmitting(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4 pt-20">
      <Seo title="Sign in" path="/auth" noindex description="Sign in to your student account to access courses and your dashboard." />
      <div className="bg-card rounded-2xl shadow-tech-lg p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mx-auto mb-4">
            <Cloud size={24} className="text-primary-foreground" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Sign in</h1>
          <p className="font-sans text-sm text-muted-foreground mt-1">
            Accounts are created by an administrator. Use the email and password they gave you. Sign in from the same
            browser profile where your account was first linked, unless an admin reset your browser lock.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Email</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value.trim())}
              className="input-field"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Password</label>
            <div className="relative">
              <input required type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} className="input-field pr-10" placeholder="••••••••" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="font-sans text-[11px] text-muted-foreground mt-1">Tap the eye icon to show or hide what you type.</p>
          </div>

          {error && (
            <div
              role="alert"
              className="text-sm text-destructive font-sans whitespace-pre-line rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2"
            >
              {error}
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-accent w-full flex items-center justify-center gap-2">
            {submitting && <Loader2 size={16} className="animate-spin" />}
            Sign In
          </button>
        </form>

        <p className="text-center font-sans text-sm text-muted-foreground mt-6">
          Forgot your password? Contact your administrator — students cannot reset passwords themselves.
        </p>
      </div>
    </div>
  );
}
