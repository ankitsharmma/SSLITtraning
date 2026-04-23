import { useState, useEffect } from "react";
import { couponsApi } from "@/lib/api";
import { Plus, Trash2, X, Check, Edit, Tag, Copy } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Props { courses: any[]; }

export default function CouponManager({ courses }: Props) {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<any>(null);
  const [form, setForm] = useState({ code: "", discount_type: "percentage", discount_value: 10, min_purchase: 0, max_uses: 0, course_id: "", expires_at: "", is_active: true });

  useEffect(() => { fetchCoupons(); }, []);

  async function fetchCoupons() { try { const data = await couponsApi.getAll(); if (data) setCoupons(data); } catch {} }

  async function saveCoupon() {
    if (!form.code) return;
    const payload = { code: form.code.toUpperCase().trim(), discount_type: form.discount_type, discount_value: form.discount_value, min_purchase: form.min_purchase || 0, max_uses: form.max_uses || null, course_id: form.course_id || null, expires_at: form.expires_at || null, is_active: form.is_active };
    try {
      if (editingCoupon) await couponsApi.update(editingCoupon.id || editingCoupon._id, payload);
      else await couponsApi.create(payload);
    } catch {}
    resetForm(); fetchCoupons();
  }

  async function deleteCoupon(id: string) { if (!confirm("Delete this coupon?")) return; try { await couponsApi.delete(id); } catch {} fetchCoupons(); }
  async function toggleActive(c: any) { try { await couponsApi.update(c.id || c._id, { is_active: !c.is_active }); } catch {} fetchCoupons(); }

  function resetForm() { setShowForm(false); setEditingCoupon(null); setForm({ code: "", discount_type: "percentage", discount_value: 10, min_purchase: 0, max_uses: 0, course_id: "", expires_at: "", is_active: true }); }

  function editCoupon(c: any) {
    setEditingCoupon(c);
    setForm({ code: c.code, discount_type: c.discount_type, discount_value: c.discount_value, min_purchase: c.min_purchase || 0, max_uses: c.max_uses || 0, course_id: c.course_id || "", expires_at: c.expires_at ? new Date(c.expires_at).toISOString().slice(0, 16) : "", is_active: c.is_active });
    setShowForm(true);
  }

  function copyCode(code: string) { navigator.clipboard.writeText(code); toast({ title: "Copied!", description: `"${code}" copied.` }); }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-bold text-foreground flex items-center gap-2"><Tag size={24} className="text-accent" /> Coupons & Discounts</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-accent flex items-center gap-2 text-sm"><Plus size={16} /> Create Coupon</button>
      </div>
      {showForm && (
        <div className="bg-card rounded-xl border border-border p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading text-base font-semibold text-foreground">{editingCoupon ? "Edit Coupon" : "New Coupon"}</h3>
            <button onClick={resetForm} className="p-1 hover:bg-muted rounded-lg"><X size={16} className="text-muted-foreground" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Code *</label><input className="input-field uppercase" placeholder="SAVE20" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} /></div>
            <div><label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Discount Type</label><select className="input-field" value={form.discount_type} onChange={e => setForm(f => ({ ...f, discount_type: e.target.value }))}><option value="percentage">Percentage</option><option value="flat">Flat</option></select></div>
            <div><label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Value</label><input type="number" min={0} className="input-field" value={form.discount_value} onChange={e => setForm(f => ({ ...f, discount_value: parseFloat(e.target.value) || 0 }))} /></div>
            <div><label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Max Uses (0=∞)</label><input type="number" min={0} className="input-field" value={form.max_uses} onChange={e => setForm(f => ({ ...f, max_uses: parseInt(e.target.value) || 0 }))} /></div>
            <div><label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Course</label><select className="input-field" value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))}><option value="">All</option>{courses.map(c => <option key={c.id || c._id} value={c.id || c._id}>{c.title}</option>)}</select></div>
            <div><label className="font-sans text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">Expires At</label><input type="datetime-local" className="input-field" value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} /></div>
          </div>
          <div className="flex gap-3 mt-4"><button onClick={saveCoupon} className="btn-primary text-sm flex items-center gap-2"><Check size={16} /> {editingCoupon ? "Update" : "Create"}</button><button onClick={resetForm} className="btn-outline text-sm">Cancel</button></div>
        </div>
      )}
      <div className="space-y-3">
        {coupons.map(c => (
          <div key={c.id || c._id} className="bg-card rounded-xl border border-border p-4 hover:shadow-sm transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-accent/10 text-accent font-mono font-bold text-sm px-3 py-1.5 rounded-lg flex items-center gap-2">{c.code}<button onClick={() => copyCode(c.code)} className="text-accent/60 hover:text-accent"><Copy size={12} /></button></div>
                <div><p className="text-sm font-medium text-foreground">{c.discount_type === "percentage" ? `${c.discount_value}%` : `$${c.discount_value}`} off</p><p className="text-xs text-muted-foreground">Used: {c.used_count || 0}/{c.max_uses || "∞"}</p></div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${c.is_active ? "bg-green-500/10 text-green-600" : "bg-muted text-muted-foreground"}`}>{c.is_active ? "Active" : "Inactive"}</span>
                <button onClick={() => toggleActive(c)} className="text-[10px] px-2 py-1 rounded hover:bg-muted text-muted-foreground">{c.is_active ? "Disable" : "Enable"}</button>
                <button onClick={() => editCoupon(c)} className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground"><Edit size={14} /></button>
                <button onClick={() => deleteCoupon(c.id || c._id)} className="p-1 hover:bg-destructive/10 rounded text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
              </div>
            </div>
          </div>
        ))}
        {coupons.length === 0 && <div className="bg-card rounded-xl border border-border p-12 text-center"><Tag size={32} className="text-muted-foreground mx-auto mb-3" /><p className="font-sans text-sm text-muted-foreground">No coupons created yet.</p></div>}
      </div>
    </div>
  );
}
