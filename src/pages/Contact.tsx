import { useState } from "react";
import { contactApi } from "@/lib/api";
import { MapPin, Clock, Mail, Phone, Linkedin, Twitter } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { Seo } from "@/components/Seo";

export default function Contact() {
  const site = useSiteSettings();
  const addressLines = site.address.split("\n").map((l) => l.trim()).filter(Boolean);
  const hourLines = site.office_hours.split("\n").map((l) => l.trim()).filter(Boolean);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.length === 0 || form.email.length < 4 || form.message.length === 0) return;
    setSending(true);
    try {
      await contactApi.send({
        name: form.name.trim().slice(0, 100),
        email: form.email.trim().slice(0, 255),
        subject: form.subject.trim().slice(0, 200),
        message: form.message.trim().slice(0, 1000),
      });
      setSent(true);
      toast({ title: "Message sent!", description: "We'll get back to you soon." });
    } catch {
      toast({ title: "Error", description: "Failed to send message. Please try again.", variant: "destructive" });
    }
    setSending(false);
  };

  return (
    <main className="min-h-screen pt-24">
      <Seo
        title="Contact"
        path="/contact"
        description="Contact SSL Cloud IT Training for course questions, corporate training, and partnerships. We reply to every message."
      />
      <section className="bg-secondary py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-heading text-4xl md:text-5xl font-bold text-secondary-foreground">
            Get in <span className="text-gradient">Touch</span>
          </h1>
          <p className="font-sans text-secondary-foreground/60 mt-4 max-w-lg">
            Have a question about our courses, corporate training, or partnerships? We'd love to hear from you.
          </p>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16">
          <div>
            {sent ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-20">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <Mail size={24} className="text-primary" />
                </div>
                <h3 className="font-heading text-2xl font-bold text-foreground mb-3">Message Sent!</h3>
                <p className="font-sans text-sm text-muted-foreground max-w-xs">Thank you for reaching out. We'll get back to you within 1–2 business days.</p>
                <button onClick={() => { setSent(false); setForm({ name: "", email: "", subject: "", message: "" }); }} className="btn-primary mt-6 text-sm">Send Another</button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-2">Name *</label>
                    <input required maxLength={100} value={form.name} onChange={e => setForm(s => ({ ...s, name: e.target.value }))} className="input-field" placeholder="Your name" />
                  </div>
                  <div>
                    <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-2">Email *</label>
                    <input required type="email" maxLength={255} value={form.email} onChange={e => setForm(s => ({ ...s, email: e.target.value }))} className="input-field" placeholder="you@example.com" />
                  </div>
                </div>
                <div>
                  <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-2">Subject</label>
                  <select value={form.subject} onChange={e => setForm(s => ({ ...s, subject: e.target.value }))} className="input-field">
                    <option value="">Select inquiry type</option>
                    <option value="Course Inquiry">Course Inquiry</option>
                    <option value="Corporate Training">Corporate Training</option>
                    <option value="Partnership">Partnership</option>
                    <option value="Support">Technical Support</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-2">Message *</label>
                  <textarea required rows={6} maxLength={1000} value={form.message} onChange={e => setForm(s => ({ ...s, message: e.target.value }))} className="input-field resize-none" placeholder="Tell us how we can help..." />
                </div>
                <button type="submit" disabled={sending} className="btn-accent w-full">
                  {sending ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </div>

          <div className="space-y-8">
            <div className="relative overflow-hidden rounded-2xl shadow-tech h-64 bg-secondary">
              <img src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80" alt="Office" className="w-full h-full object-cover opacity-50" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="glass rounded-2xl px-6 py-4 text-center">
                  <p className="font-heading text-sm font-semibold text-foreground">{site.site_name}</p>
                  <p className="font-sans text-xs text-muted-foreground">{addressLines[0] || "Get in touch"}</p>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              {[
                { icon: MapPin, title: "Office", lines: addressLines },
                { icon: Clock, title: "Office Hours", lines: hourLines },
                { icon: Mail, title: "Email", lines: [site.contact_email] },
                { icon: Phone, title: "Phone", lines: [site.phone] },
              ].map((item, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                    <item.icon size={16} className="text-primary" />
                  </div>
                  <div>
                    <p className="font-sans text-sm font-medium text-foreground mb-1">{item.title}</p>
                    {item.lines.map((line, j) => <p key={j} className="font-sans text-sm text-muted-foreground">{line}</p>)}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <p className="font-sans text-xs tracking-widest uppercase text-muted-foreground mb-3">Follow Us</p>
              <div className="flex gap-3">
                {[
                  { icon: Linkedin, label: "LinkedIn" },
                  { icon: Twitter, label: "Twitter" },
                ].map((s, i) => (
                  <a key={i} href="#" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors">
                    <div className="w-9 h-9 border border-border rounded-lg flex items-center justify-center hover:border-primary transition-colors">
                      <s.icon size={14} />
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
