import { useState, useEffect } from "react";
import { Download, Loader2, Award, ExternalLink, CheckCircle } from "lucide-react";
import { certificatesApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import jsPDF from "jspdf";

interface CertificateGeneratorProps {
  course: {
    id: string;
    title: string;
    instructor?: string;
    category?: string;
  };
  studentName: string;
  completedAt?: string;
}

function generateCertId(courseId: string, studentName: string): string {
  const hash = courseId.slice(0, 8).toUpperCase();
  const nameHash = studentName.split("").reduce((a, c) => a + c.charCodeAt(0), 0).toString(16).toUpperCase().slice(0, 4);
  return `SSL-${hash}-${nameHash}`;
}

async function generateQRDataUrl(text: string): Promise<string> {
  const QRCode = await import("qrcode");
  return QRCode.toDataURL(text, {
    width: 120,
    margin: 1,
    color: { dark: "#0f172a", light: "#ffffff" },
  });
}

export default function CertificateGenerator({ course, studentName, completedAt }: CertificateGeneratorProps) {
  const { user } = useAuth();
  const [generating, setGenerating] = useState(false);
  const [savedToDb, setSavedToDb] = useState(false);
  const certId = generateCertId(course.id, studentName);
  const completionDate = completedAt
    ? new Date(completedAt).toLocaleDateString("en-IN", { dateStyle: "long" })
    : new Date().toLocaleDateString("en-IN", { dateStyle: "long" });
  const verifyUrl = `${window.location.origin}/verify?cert=${certId}`;

  useEffect(() => {
    if (!user) return;
    // Check if certificate already exists via API
    certificatesApi.getMy().then((certs) => {
      if (certs?.some((c: any) => c.cert_id === certId)) setSavedToDb(true);
    }).catch(() => {});
  }, [user, certId]);

  async function saveCertToDb() {
    if (!user || savedToDb) return;
    try {
      await certificatesApi.generate({ course_id: course.id });
      setSavedToDb(true);
    } catch { /* ignore */ }
  }

  async function downloadPDF() {
    setGenerating(true);
    try {
      await saveCertToDb();
      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const W = 297;
      const H = 210;

      // === Background ===
      doc.setFillColor(15, 23, 42); // Deep Navy
      doc.rect(0, 0, W, H, "F");

      // === Outer border ===
      doc.setDrawColor(99, 102, 241); // Electric Blue
      doc.setLineWidth(1.5);
      doc.roundedRect(8, 8, W - 16, H - 16, 4, 4, "S");

      // === Inner border ===
      doc.setDrawColor(99, 102, 241);
      doc.setLineWidth(0.3);
      doc.roundedRect(12, 12, W - 24, H - 24, 3, 3, "S");

      // === Corner accents ===
      doc.setDrawColor(6, 182, 212); // Cyan
      doc.setLineWidth(1);
      // Top-left
      doc.line(14, 20, 14, 14); doc.line(14, 14, 20, 14);
      // Top-right
      doc.line(W - 14, 20, W - 14, 14); doc.line(W - 14, 14, W - 20, 14);
      // Bottom-left
      doc.line(14, H - 20, 14, H - 14); doc.line(14, H - 14, 20, H - 14);
      // Bottom-right
      doc.line(W - 14, H - 20, W - 14, H - 14); doc.line(W - 14, H - 14, W - 20, H - 14);

      // === Top decorative line ===
      doc.setDrawColor(6, 182, 212);
      doc.setLineWidth(0.5);
      doc.line(60, 30, W - 60, 30);

      // === SSL Cloud Logo Text ===
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(6, 182, 212);
      doc.text("SSL CLOUD", W / 2, 26, { align: "center" });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text("IT Training Institute", W / 2, 31, { align: "center" });

      // === Award icon area (circle) ===
      doc.setDrawColor(99, 102, 241);
      doc.setLineWidth(0.8);
      doc.setFillColor(99, 102, 241);
      doc.circle(W / 2, 48, 8, "S");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(99, 102, 241);
      doc.text("★", W / 2, 51.5, { align: "center" });

      // === Title ===
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(226, 232, 240);
      doc.text("CERTIFICATE OF COMPLETION", W / 2, 70, { align: "center" });

      // === Decorative line under title ===
      const grad1 = W / 2 - 50;
      const grad2 = W / 2 + 50;
      doc.setDrawColor(99, 102, 241);
      doc.setLineWidth(0.8);
      doc.line(grad1, 74, grad2, 74);

      // Small accent dots
      doc.setFillColor(6, 182, 212);
      doc.circle(grad1 - 2, 74, 1, "F");
      doc.circle(grad2 + 2, 74, 1, "F");

      // === "This is to certify that" ===
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(148, 163, 184);
      doc.text("This is to certify that", W / 2, 86, { align: "center" });

      // === Student Name ===
      doc.setFont("helvetica", "bold");
      doc.setFontSize(28);
      doc.setTextColor(255, 255, 255);
      doc.text(studentName, W / 2, 100, { align: "center" });

      // === Name underline ===
      const nameWidth = doc.getTextWidth(studentName);
      doc.setDrawColor(249, 115, 22); // Orange accent
      doc.setLineWidth(0.6);
      doc.line(W / 2 - nameWidth / 2, 103, W / 2 + nameWidth / 2, 103);

      // === "has successfully completed" ===
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(148, 163, 184);
      doc.text("has successfully completed the course", W / 2, 114, { align: "center" });

      // === Course Title ===
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(129, 140, 248); // Indigo
      
      // Handle long course titles
      const maxCourseWidth = W - 80;
      const courseTitle = course.title;
      if (doc.getTextWidth(courseTitle) > maxCourseWidth) {
        doc.setFontSize(14);
      }
      doc.text(courseTitle, W / 2, 126, { align: "center", maxWidth: maxCourseWidth });

      // === Category & Instructor ===
      let infoY = 136;
      if (course.category) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Category: ${course.category}`, W / 2, infoY, { align: "center" });
        infoY += 5;
      }
      if (course.instructor) {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text(`Instructor: ${course.instructor}`, W / 2, infoY, { align: "center" });
      }

      // === Bottom section line ===
      doc.setDrawColor(99, 102, 241);
      doc.setLineWidth(0.3);
      doc.line(40, 155, W - 40, 155);

      // === Date (left) ===
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text("Date of Completion", 55, 163, { align: "center" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(226, 232, 240);
      doc.text(completionDate, 55, 169, { align: "center" });

      // === Certificate ID (center) ===
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text("Certificate ID", W / 2, 163, { align: "center" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(6, 182, 212);
      doc.text(certId, W / 2, 169, { align: "center" });

      // === Signature (right) ===
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text("Authorized Signature", W - 55, 163, { align: "center" });
      doc.setDrawColor(148, 163, 184);
      doc.setLineWidth(0.3);
      doc.line(W - 80, 170, W - 30, 170);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(226, 232, 240);
      doc.text("SSL Cloud", W - 55, 175, { align: "center" });

      // === QR Code ===
      try {
        const qrDataUrl = await generateQRDataUrl(verifyUrl);
        doc.addImage(qrDataUrl, "PNG", W / 2 - 10, 176, 20, 20);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(6);
        doc.setTextColor(100, 116, 139);
        doc.text("Scan to verify", W / 2, 199, { align: "center" });
      } catch {
        // QR generation failed, skip
      }

      // === Footer ===
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6);
      doc.setTextColor(71, 85, 105);
      doc.text("This certificate verifies the successful completion of the above course at SSL Cloud IT Training Institute.", W / 2, H - 10, { align: "center" });

      // === Save ===
      doc.save(`Certificate-${course.title.replace(/\s+/g, "-")}-${certId}.pdf`);
    } catch (err) {
      console.error("Certificate generation failed:", err);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="bg-gradient-to-br from-primary/5 via-card to-cyan/5 rounded-2xl border-2 border-primary/20 p-8 text-center relative overflow-hidden group hover:border-primary/40 transition-all duration-300">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-cyan/5 rounded-full translate-y-1/2 -translate-x-1/2" />

      <div className="relative z-10">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
          <Award size={32} className="text-primary" />
        </div>

        <h3 className="font-heading text-lg font-semibold text-foreground">{course.title}</h3>
        {course.instructor && (
          <p className="font-sans text-xs text-muted-foreground mt-1">Instructor: {course.instructor}</p>
        )}
        <p className="font-sans text-sm text-muted-foreground mt-1">Completed on {completionDate}</p>

        <div className="mt-3 inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-mono font-semibold px-3 py-1.5 rounded-lg">
          {certId}
          {savedToDb && <CheckCircle size={12} className="text-green-500" />}
        </div>
        <div className="flex items-center justify-center gap-3 mt-5">
          <button
            onClick={downloadPDF}
            disabled={generating}
            className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50"
          >
            {generating ? (
              <><Loader2 size={16} className="animate-spin" /> Generating...</>
            ) : (
              <><Download size={16} /> Download PDF</>
            )}
          </button>
          <a
            href={verifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline text-sm flex items-center gap-2"
          >
            <ExternalLink size={14} /> Verify
          </a>
        </div>
      </div>
    </div>
  );
}
