import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Award, ShieldCheck, XCircle, ArrowLeft, CheckCircle, BookOpen, User, Calendar, Hash, Loader2 } from "lucide-react";
import { certificatesApi } from "@/lib/api";
import { Seo } from "@/components/Seo";

interface CertRecord {
  cert_id: string;
  student_name: string;
  course_title: string;
  instructor: string;
  category: string;
  issued_at: string;
}

export default function VerifyCertificate() {
  const [searchParams] = useSearchParams();
  const certId = searchParams.get("cert") || "";
  const [loading, setLoading] = useState(!!certId);
  const [cert, setCert] = useState<CertRecord | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!certId) return;
    setLoading(true);
    certificatesApi.verify(certId)
      .then(data => {
        if (data) setCert(data as CertRecord);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [certId]);

  const issuedDate = cert?.issued_at ? new Date(cert.issued_at).toLocaleDateString("en-IN", { dateStyle: "long" }) : "";

  const verifyTitle =
    !loading && cert ? "Certificate verified" : !loading && notFound ? "Certificate not found" : "Verify certificate";
  const verifyDesc =
    cert && !loading
      ? `Verified training certificate for ${cert.course_title}.`
      : "Check whether a certificate was issued by SSL Cloud IT Training using the certificate ID.";

  return (
    <div className="min-h-screen bg-background pt-24 pb-16">
      <Seo
        title={verifyTitle}
        path="/verify"
        description={verifyDesc}
        noindex={!!cert || notFound}
      />
      <div className="max-w-2xl mx-auto px-4">
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck size={40} className="text-primary" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-foreground">Certificate Verification</h1>
          <p className="font-sans text-sm text-muted-foreground mt-2">Verify the authenticity of an SSL Cloud certificate</p>
        </div>

        {loading && (
          <div className="bg-card rounded-2xl border border-border p-12 text-center">
            <Loader2 size={32} className="text-primary animate-spin mx-auto mb-3" />
            <p className="font-sans text-sm text-muted-foreground">Verifying certificate...</p>
          </div>
        )}

        {!loading && cert && (
          <div className="bg-card rounded-2xl border-2 border-green-500/30 overflow-hidden">
            <div className="bg-green-500/10 border-b border-green-500/20 px-6 py-4 flex items-center gap-3">
              <CheckCircle size={24} className="text-green-500 shrink-0" />
              <div>
                <p className="font-heading text-base font-semibold text-green-600">Certificate Verified</p>
                <p className="font-sans text-xs text-green-600/70">This certificate was issued by SSL Cloud IT Training Institute</p>
              </div>
            </div>
            <div className="p-6 space-y-5">
              {[
                { icon: Hash, color: "bg-primary/10 text-primary", label: "Certificate ID", value: cert.cert_id, mono: true },
                { icon: User, color: "bg-cyan/10 text-cyan", label: "Student Name", value: cert.student_name },
                { icon: BookOpen, color: "bg-accent/10 text-accent", label: "Course", value: cert.course_title, sub: cert.instructor ? `Instructor: ${cert.instructor}` : undefined },
                { icon: Calendar, color: "bg-primary/10 text-primary", label: "Date of Issue", value: issuedDate },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${item.color}`}>
                    <item.icon size={18} />
                  </div>
                  <div>
                    <p className="font-sans text-xs text-muted-foreground uppercase tracking-wider">{item.label}</p>
                    <p className={`${item.mono ? "font-mono" : "font-sans"} text-sm font-semibold text-foreground mt-0.5`}>{item.value}</p>
                    {item.sub && <p className="font-sans text-xs text-muted-foreground">{item.sub}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && !cert && certId && notFound && (
          <div className="bg-card rounded-2xl border-2 border-destructive/30 overflow-hidden">
            <div className="bg-destructive/10 border-b border-destructive/20 px-6 py-4 flex items-center gap-3">
              <XCircle size={24} className="text-destructive shrink-0" />
              <div>
                <p className="font-heading text-base font-semibold text-destructive">Certificate Not Found</p>
                <p className="font-sans text-xs text-destructive/70">This certificate could not be verified</p>
              </div>
            </div>
          </div>
        )}

        {!loading && !certId && (
          <div className="bg-card rounded-2xl border border-border p-8 text-center">
            <ShieldCheck size={48} className="text-muted-foreground mx-auto mb-4" />
            <p className="font-sans text-sm text-muted-foreground">No certificate ID provided. Scan the QR code on a certificate to verify.</p>
          </div>
        )}

        <div className="text-center mt-8">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-primary hover:underline font-sans">
            <ArrowLeft size={16} /> Back to SSL Cloud
          </Link>
        </div>
      </div>
    </div>
  );
}
