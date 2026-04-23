import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle, Lock, Loader2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { paymentsApi } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { resolveCourseMongoId } from "@/lib/resolveCourseId";
import { Seo } from "@/components/Seo";

export default function Checkout() {
  const { items, subtotal, discount, appliedCoupon, total, clearCart } = useCart();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState<"card" | "paypal" | "upi">("card");
  const [isComplete, setIsComplete] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    cardNumber: "", expiry: "", cvv: "", cardName: "",
  });

  const update = (field: string, value: string) => setForm(p => ({ ...p, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName || !form.lastName || !form.email) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }
    if (!user) {
      toast({ title: "Please sign in to enroll", variant: "destructive" });
      navigate("/auth");
      return;
    }

    setProcessing(true);
    try {
      const resolved: { course_id: string; amount: number }[] = [];
      for (const item of items) {
        const course_id = await resolveCourseMongoId(item.course);
        if (!course_id) {
          toast({
            title: "Course could not be enrolled",
            description: `"${item.course.title}" is not linked to the database. Remove it from the cart and add the course again from /courses.`,
            variant: "destructive",
          });
          setProcessing(false);
          return;
        }
        resolved.push({ course_id, amount: item.course.price ?? 0 });
      }

      await paymentsApi.demoCheckout({
        items: resolved,
        total,
        currency: "USD",
        payment_method: paymentMethod,
      });
      setIsComplete(true);
      clearCart();
    } catch (err) {
      console.error("Checkout error:", err);
      toast({
        title: "Checkout failed",
        description: err instanceof Error ? err.message : "Something went wrong",
        variant: "destructive",
      });
    }
    setProcessing(false);
  };

  if (authLoading) {
    return (
      <>
        <Seo title="Checkout" path="/checkout" noindex />
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </>
    );
  }

  if (items.length === 0 && !isComplete) { navigate("/cart"); return null; }

  if (isComplete) {
    return (
      <div className="pt-32 min-h-screen flex flex-col items-center justify-center text-center px-6">
        <Seo title="Enrollment complete" path="/checkout" noindex />
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 animate-scale-in">
          <CheckCircle size={40} className="text-primary" />
        </div>
        <h1 className="font-heading text-3xl font-bold text-foreground">Enrollment Successful!</h1>
        <p className="font-sans text-muted-foreground mt-3 max-w-md">Your courses are now available in your dashboard.</p>
        <div className="flex gap-4 mt-8">
          <Link to="/dashboard" className="btn-primary">Go to Dashboard</Link>
          <Link to="/courses" className="btn-outline">Browse More Courses</Link>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="pt-32 min-h-screen flex flex-col items-center justify-center text-center px-6">
        <Seo title="Checkout" path="/checkout" noindex />
        <Lock size={48} className="text-muted-foreground mb-4" />
        <h1 className="font-heading text-2xl font-bold text-foreground">Sign In Required</h1>
        <p className="font-sans text-muted-foreground mt-2">You need to sign in before enrolling.</p>
        <Link to="/auth" className="btn-primary mt-6">Sign In / Create Account</Link>
      </div>
    );
  }

  return (
    <div className="pt-24 min-h-screen">
      <Seo
        title="Checkout"
        path="/checkout"
        noindex
        description="Complete your course enrollment: review your cart and confirm payment details."
      />
      <section className="section-padding">
        <div className="max-w-5xl mx-auto">
          <Link to="/cart" className="inline-flex items-center gap-2 font-sans text-sm text-muted-foreground hover:text-primary transition-colors mb-6">
            <ArrowLeft size={16} /> Back to Cart
          </Link>
          <h1 className="font-heading text-3xl font-bold text-foreground mb-8">Checkout</h1>

          <form onSubmit={handleSubmit}>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="md:col-span-2 space-y-8">
                <div className="card-tech p-6">
                  <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Personal Information</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label className="font-sans text-sm font-medium text-foreground mb-1.5 block">First Name *</label><input value={form.firstName} onChange={e => update("firstName", e.target.value)} className="input-field" maxLength={50} /></div>
                    <div><label className="font-sans text-sm font-medium text-foreground mb-1.5 block">Last Name *</label><input value={form.lastName} onChange={e => update("lastName", e.target.value)} className="input-field" maxLength={50} /></div>
                    <div><label className="font-sans text-sm font-medium text-foreground mb-1.5 block">Email *</label><input type="email" value={form.email} onChange={e => update("email", e.target.value)} className="input-field" maxLength={255} /></div>
                    <div><label className="font-sans text-sm font-medium text-foreground mb-1.5 block">Phone</label><input type="tel" value={form.phone} onChange={e => update("phone", e.target.value)} className="input-field" maxLength={20} /></div>
                  </div>
                </div>

                <div className="card-tech p-6">
                  <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Payment Method</h2>
                  <div className="flex gap-3 mb-6">
                    {([{ id: "card" as const, label: "Credit Card" }, { id: "paypal" as const, label: "PayPal" }, { id: "upi" as const, label: "UPI" }]).map(pm => (
                      <button key={pm.id} type="button" onClick={() => setPaymentMethod(pm.id)} className={`font-sans text-sm font-medium px-5 py-2.5 rounded-xl border-2 transition-all duration-300 ${paymentMethod === pm.id ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>{pm.label}</button>
                    ))}
                  </div>
                  {paymentMethod === "card" && (
                    <div className="space-y-4">
                      <div><label className="font-sans text-sm font-medium text-foreground mb-1.5 block">Card Number</label><input value={form.cardNumber} onChange={e => update("cardNumber", e.target.value)} className="input-field" placeholder="1234 5678 9012 3456" maxLength={19} /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div><label className="font-sans text-sm font-medium text-foreground mb-1.5 block">Expiry</label><input value={form.expiry} onChange={e => update("expiry", e.target.value)} className="input-field" placeholder="MM/YY" maxLength={5} /></div>
                        <div><label className="font-sans text-sm font-medium text-foreground mb-1.5 block">CVV</label><input value={form.cvv} onChange={e => update("cvv", e.target.value)} className="input-field" placeholder="123" maxLength={4} /></div>
                      </div>
                    </div>
                  )}
                  {paymentMethod === "paypal" && <div className="bg-muted/50 rounded-xl p-6 text-center"><p className="font-sans text-sm text-muted-foreground">You'll be redirected to PayPal.</p></div>}
                  {paymentMethod === "upi" && <div><label className="font-sans text-sm font-medium text-foreground mb-1.5 block">UPI ID</label><input className="input-field" placeholder="yourname@upi" maxLength={50} /></div>}
                </div>
              </div>

              <div className="card-tech p-6 h-fit sticky top-28">
                <h2 className="font-heading text-lg font-semibold text-foreground mb-4">Order Summary</h2>
                <div className="space-y-3 mb-4">
                  {items.map(item => (
                    <div key={item.course.id} className="flex justify-between text-sm">
                      <span className="text-foreground/80 truncate pr-2">{item.course.title}</span>
                      <span className="font-medium text-foreground shrink-0">${item.course.price}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 text-sm border-t border-border pt-4">
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                  {discount > 0 && <div className="flex justify-between text-primary"><span>Discount ({appliedCoupon})</span><span>-${discount.toFixed(2)}</span></div>}
                  <div className="flex justify-between border-t border-border pt-3 text-base">
                    <span className="font-semibold">Total</span>
                    <span className="font-heading text-xl font-bold">${total.toFixed(2)}</span>
                  </div>
                </div>
                <button type="submit" disabled={processing} className="btn-accent w-full mt-6 inline-flex items-center justify-center gap-2 disabled:opacity-50">
                  {processing ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                  {processing ? "Processing..." : "Complete Enrollment"}
                </button>
                <p className="font-sans text-xs text-muted-foreground text-center mt-3">
                  Demo checkout: Card / PayPal / UPI labels are for testing only — enrollment runs on the server. Add courses from <Link to="/courses" className="text-primary underline">/courses</Link> so IDs match the database.
                </p>
              </div>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
