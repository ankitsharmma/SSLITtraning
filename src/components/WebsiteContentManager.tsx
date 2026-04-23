import { useState, useEffect, useCallback } from "react";
import { cmsApi } from "@/lib/api";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { getCmsIcon } from "@/lib/cmsIcons";
import { CmsImageUpload } from "@/components/CmsImageUpload";
import { toast } from "@/hooks/use-toast";
import {
  CMS_FALLBACK_SERVICES,
  CMS_FALLBACK_TEAM,
  CMS_FALLBACK_OFFERS,
  CMS_FALLBACK_TESTIMONIALS,
} from "@/data/cmsFallback";

const SERVICE_ICONS = ["Code", "Server", "Shield", "BarChart3", "Users", "Headphones"];

export default function WebsiteContentManager() {
  const [tab, setTab] = useState<"services" | "team" | "offers" | "testimonials">("services");
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<any[]>([]);
  const [team, setTeam] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const bundle = await cmsApi.getAdminContentBundle();
      setServices(bundle.services || []);
      setTeam(bundle.team || []);
      setOffers(bundle.offers || []);
      let tm = bundle.testimonials;
      if (!Array.isArray(tm)) {
        try {
          tm = await cmsApi.manageTestimonials();
        } catch {
          tm = [];
        }
      }
      setTestimonials(tm);
    } catch (e1) {
      try {
        const [s, t, o, tm] = await Promise.all([
          cmsApi.getServices(),
          cmsApi.getTeam(),
          cmsApi.getOffers(),
          cmsApi.getTestimonials(),
        ]);
        setServices(s?.length ? s : CMS_FALLBACK_SERVICES);
        setTeam(t?.length ? t : CMS_FALLBACK_TEAM);
        setOffers(o?.length ? o : CMS_FALLBACK_OFFERS);
        setTestimonials(tm?.length ? tm : CMS_FALLBACK_TESTIMONIALS);
        toast({
          title: "Loaded public content",
          description:
            "Admin bundle unavailable. Restart the backend on port 5000 so saves and drafts work. " +
            (e1 instanceof Error ? e1.message : ""),
        });
      } catch (e2) {
        console.error(e1, e2);
        setServices(CMS_FALLBACK_SERVICES);
        setTeam(CMS_FALLBACK_TEAM);
        setOffers(CMS_FALLBACK_OFFERS);
        setTestimonials(CMS_FALLBACK_TESTIMONIALS);
        toast({
          title: "Showing sample content",
          description:
            "API unreachable. Start MongoDB + backend (node backend/server.js), then refresh. " +
            (e2 instanceof Error ? e2.message : ""),
          variant: "destructive",
        });
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground mb-6">Website content</h1>
      <div className="flex flex-wrap gap-2 mb-6">
        {(["services", "team", "offers", "testimonials"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-lg text-sm font-sans font-medium transition-colors ${
              tab === id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {id === "services"
              ? "Services"
              : id === "team"
                ? "Meet our team"
                : id === "offers"
                  ? "Offers"
                  : "Success stories"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="animate-spin" size={18} /> Loading…
        </div>
      ) : (
        <>
          {tab === "services" && (
            <ServicesEditor items={services} onRefresh={loadAll} iconOptions={SERVICE_ICONS} />
          )}
          {tab === "team" && <TeamEditor items={team} onRefresh={loadAll} />}
          {tab === "offers" && <OffersEditor items={offers} onRefresh={loadAll} />}
          {tab === "testimonials" && <TestimonialsEditor items={testimonials} onRefresh={loadAll} />}
        </>
      )}
    </div>
  );
}

function ServicesEditor({
  items,
  onRefresh,
  iconOptions,
}: {
  items: any[];
  onRefresh: () => void;
  iconOptions: string[];
}) {
  const [editing, setEditing] = useState<any | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    features: "",
    icon: "Code",
    image: "",
    detail: "",
    order: 0,
    published: true,
  });

  function startCreate() {
    setCreating(true);
    setEditing(null);
    setForm({
      title: "",
      description: "",
      features: "",
      icon: "Code",
      image: "",
      detail: "",
      order: items.length,
      published: true,
    });
  }

  function startEdit(s: any) {
    setCreating(false);
    setEditing(s);
    setForm({
      title: s.title || "",
      description: s.description || "",
      features: (s.features || []).join("\n"),
      icon: s.icon || "Code",
      image: s.image || "",
      detail: s.detail || "",
      order: s.order ?? 0,
      published: s.published !== false,
    });
  }

  async function save() {
    const payload = {
      title: form.title,
      description: form.description,
      features: form.features.split("\n").map((x) => x.trim()).filter(Boolean),
      icon: form.icon,
      image: form.image,
      detail: form.detail,
      order: Number(form.order) || 0,
      published: form.published,
    };
    if (!payload.title) return;
    try {
      if (editing) {
        await cmsApi.updateService(String(editing._id || editing.id), payload);
      } else {
        await cmsApi.createService(payload);
      }
      setCreating(false);
      setEditing(null);
      onRefresh();
      toast({ title: "Saved", description: "Service updated." });
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Could not save service",
        variant: "destructive",
      });
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this service?")) return;
    try {
      await cmsApi.deleteService(id);
      onRefresh();
    } catch (e) {
      toast({
        title: "Delete failed",
        description: e instanceof Error ? e.message : "Request failed",
        variant: "destructive",
      });
    }
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={startCreate} className="btn-accent text-sm flex items-center gap-1">
        <Plus size={14} /> Add service
      </button>

      {(creating || editing) && (
        <div className="bg-card rounded-xl border border-border p-6 space-y-4 max-w-2xl">
          <h3 className="font-heading font-semibold">{editing ? "Edit service" : "New service"}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="text-xs text-muted-foreground uppercase">Title</label>
              <input className="input-field mt-1" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Icon</label>
              <select className="input-field mt-1" value={form.icon} onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}>
                {iconOptions.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Order</label>
              <input type="number" className="input-field mt-1" value={form.order} onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))} />
            </div>
            <div className="md:col-span-2">
              <CmsImageUpload
                label="Card image (optional)"
                value={form.image}
                onChange={(url) => setForm((f) => ({ ...f, image: url }))}
                previewSize={120}
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-muted-foreground uppercase">Description</label>
              <textarea className="input-field mt-1 min-h-[72px]" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-muted-foreground uppercase">Features (one per line)</label>
              <textarea className="input-field mt-1 min-h-[100px] font-mono text-sm" value={form.features} onChange={(e) => setForm((f) => ({ ...f, features: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-muted-foreground uppercase">Detail page (HTML)</label>
              <textarea className="input-field mt-1 min-h-[100px] font-mono text-sm" value={form.detail} onChange={(e) => setForm((f) => ({ ...f, detail: e.target.value }))} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} />
              Published
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-primary text-sm" onClick={save}>
              Save
            </button>
            <button
              type="button"
              className="text-sm text-muted-foreground"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30 text-left text-xs text-muted-foreground uppercase">
              <th className="p-3">Preview</th>
              <th className="p-3">Title</th>
              <th className="p-3">Order</th>
              <th className="p-3">Published</th>
              <th className="p-3 w-28" />
            </tr>
          </thead>
          <tbody>
            {items.map((s) => {
              const Icon = getCmsIcon(s.icon);
              const id = String(s._id || s.id);
              return (
                <tr key={id} className="border-b border-border/50">
                  <td className="p-3">
                    {s.image ? (
                      <img src={s.image} alt="" className="w-12 h-12 rounded-lg object-cover border border-border" />
                    ) : (
                      <Icon size={20} className="text-primary" />
                    )}
                  </td>
                  <td className="p-3 font-medium">{s.title}</td>
                  <td className="p-3">{s.order}</td>
                  <td className="p-3">{s.published ? "Yes" : "No"}</td>
                  <td className="p-3 flex gap-1">
                    <button type="button" className="p-2 rounded-lg hover:bg-muted" onClick={() => startEdit(s)} title="Edit">
                      <Pencil size={14} />
                    </button>
                    <button type="button" className="p-2 rounded-lg hover:bg-destructive/10 text-destructive" onClick={() => remove(id)} title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TeamEditor({ items, onRefresh }: { items: any[]; onRefresh: () => void }) {
  const [editing, setEditing] = useState<any | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    role: "",
    image: "",
    bio: "",
    detail: "",
    order: 0,
    published: true,
  });

  function startCreate() {
    setCreating(true);
    setEditing(null);
    setForm({ name: "", role: "", image: "", bio: "", detail: "", order: items.length, published: true });
  }

  function startEdit(m: any) {
    setCreating(false);
    setEditing(m);
    setForm({
      name: m.name || "",
      role: m.role || "",
      image: m.image || "",
      bio: m.bio || "",
      detail: m.detail || "",
      order: m.order ?? 0,
      published: m.published !== false,
    });
  }

  async function save() {
    if (!form.name) return;
    const payload = { ...form, order: Number(form.order) || 0 };
    try {
      if (editing) {
        await cmsApi.updateTeamMember(String(editing._id || editing.id), payload);
      } else {
        await cmsApi.createTeamMember(payload);
      }
      setCreating(false);
      setEditing(null);
      onRefresh();
      toast({ title: "Saved", description: "Team member updated." });
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Could not save",
        variant: "destructive",
      });
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this team member?")) return;
    try {
      await cmsApi.deleteTeamMember(id);
      onRefresh();
    } catch (e) {
      toast({
        title: "Delete failed",
        description: e instanceof Error ? e.message : "Request failed",
        variant: "destructive",
      });
    }
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={startCreate} className="btn-accent text-sm flex items-center gap-1">
        <Plus size={14} /> Add team member
      </button>

      {(creating || editing) && (
        <div className="bg-card rounded-xl border border-border p-6 space-y-4 max-w-2xl">
          <h3 className="font-heading font-semibold">{editing ? "Edit member" : "New member"}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="text-xs text-muted-foreground uppercase">Name</label>
              <input className="input-field mt-1" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Role</label>
              <input className="input-field mt-1" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <CmsImageUpload
                label="Photo"
                value={form.image}
                onChange={(url) => setForm((f) => ({ ...f, image: url }))}
                previewSize={96}
                dropzone
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-muted-foreground uppercase">Short bio</label>
              <textarea className="input-field mt-1 min-h-[64px]" value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-muted-foreground uppercase">Detail page (HTML)</label>
              <textarea className="input-field mt-1 min-h-[100px] font-mono text-sm" value={form.detail} onChange={(e) => setForm((f) => ({ ...f, detail: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Order</label>
              <input type="number" className="input-field mt-1" value={form.order} onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))} />
            </div>
            <label className="flex items-center gap-2 text-sm mt-6">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} />
              Published
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-primary text-sm" onClick={save}>
              Save
            </button>
            <button
              type="button"
              className="text-sm text-muted-foreground"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        {items.map((m) => {
          const id = String(m._id || m.id);
          return (
            <div key={id} className="bg-card rounded-xl border border-border p-4 flex gap-4">
              <img src={m.image || "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=200&q=80"} alt="" className="w-20 h-20 rounded-lg object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{m.name}</p>
                <p className="text-xs text-primary">{m.role}</p>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{m.bio}</p>
                <div className="flex gap-2 mt-2">
                  <button type="button" className="text-xs text-primary" onClick={() => startEdit(m)}>
                    Edit
                  </button>
                  <button type="button" className="text-xs text-destructive" onClick={() => remove(id)}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OffersEditor({ items, onRefresh }: { items: any[]; onRefresh: () => void }) {
  const [editing, setEditing] = useState<any | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    badge: "",
    cta_label: "View courses",
    cta_link: "/courses",
    image: "",
    order: 0,
    published: true,
  });

  function startCreate() {
    setCreating(true);
    setEditing(null);
    setForm({
      title: "",
      description: "",
      badge: "",
      cta_label: "View courses",
      cta_link: "/courses",
      image: "",
      order: items.length,
      published: true,
    });
  }

  function startEdit(o: any) {
    setCreating(false);
    setEditing(o);
    setForm({
      title: o.title || "",
      description: o.description || "",
      badge: o.badge || "",
      cta_label: o.cta_label || "View courses",
      cta_link: o.cta_link || "/courses",
      image: o.image || "",
      order: o.order ?? 0,
      published: o.published !== false,
    });
  }

  async function save() {
    if (!form.title) return;
    const payload = { ...form, order: Number(form.order) || 0 };
    try {
      if (editing) {
        await cmsApi.updateOffer(String(editing._id || editing.id), payload);
      } else {
        await cmsApi.createOffer(payload);
      }
      setCreating(false);
      setEditing(null);
      onRefresh();
      toast({ title: "Saved", description: "Offer updated." });
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Could not save offer",
        variant: "destructive",
      });
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this offer?")) return;
    try {
      await cmsApi.deleteOffer(id);
      onRefresh();
    } catch (e) {
      toast({
        title: "Delete failed",
        description: e instanceof Error ? e.message : "Request failed",
        variant: "destructive",
      });
    }
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={startCreate} className="btn-accent text-sm flex items-center gap-1">
        <Plus size={14} /> Add offer
      </button>

      {(creating || editing) && (
        <div className="bg-card rounded-xl border border-border p-6 space-y-4 max-w-2xl">
          <h3 className="font-heading font-semibold">{editing ? "Edit offer" : "New offer"}</h3>
          <div className="grid gap-3">
            <div>
              <label className="text-xs text-muted-foreground uppercase">Title</label>
              <input className="input-field mt-1" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Badge</label>
              <input className="input-field mt-1" value={form.badge} onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))} placeholder="Limited, Promo…" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Description</label>
              <textarea className="input-field mt-1 min-h-[72px]" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground uppercase">CTA label</label>
                <input className="input-field mt-1" value={form.cta_label} onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground uppercase">CTA link</label>
                <input className="input-field mt-1" value={form.cta_link} onChange={(e) => setForm((f) => ({ ...f, cta_link: e.target.value }))} />
              </div>
            </div>
            <div>
              <CmsImageUpload
                label="Banner image (optional)"
                value={form.image}
                onChange={(url) => setForm((f) => ({ ...f, image: url }))}
                previewSize={160}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Order</label>
              <input type="number" className="input-field mt-1 w-32" value={form.order} onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))} />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} />
              Published
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-primary text-sm" onClick={save}>
              Save
            </button>
            <button
              type="button"
              className="text-sm text-muted-foreground"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {items.map((o) => {
          const id = String(o._id || o.id);
          return (
            <div key={id} className="bg-card rounded-xl border border-border p-4">
              {o.badge && (
                <span className="text-[10px] uppercase font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">{o.badge}</span>
              )}
              <h4 className="font-heading font-semibold mt-2">{o.title}</h4>
              <p className="text-sm text-muted-foreground mt-1">{o.description}</p>
              <div className="flex gap-2 mt-3">
                <button type="button" className="text-xs text-primary" onClick={() => startEdit(o)}>
                  Edit
                </button>
                <button type="button" className="text-xs text-destructive" onClick={() => remove(id)}>
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TestimonialsEditor({ items, onRefresh }: { items: any[]; onRefresh: () => void }) {
  const [editing, setEditing] = useState<any | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    role: "",
    text: "",
    image: "",
    rating: 5,
    order: 0,
    published: true,
  });

  function startCreate() {
    setCreating(true);
    setEditing(null);
    setForm({
      name: "",
      role: "",
      text: "",
      image: "",
      rating: 5,
      order: items.length,
      published: true,
    });
  }

  function startEdit(t: any) {
    setCreating(false);
    setEditing(t);
    setForm({
      name: t.name || "",
      role: t.role || "",
      text: t.text || "",
      image: t.image || "",
      rating: Math.min(5, Math.max(1, Number(t.rating) || 5)),
      order: t.order ?? 0,
      published: t.published !== false,
    });
  }

  function isMongoId(id: string) {
    return /^[a-f\d]{24}$/i.test(id);
  }

  async function save() {
    if (!form.name.trim()) {
      toast({ title: "Name required", description: "Enter the student name.", variant: "destructive" });
      return;
    }
    if (!form.text.trim()) {
      toast({ title: "Quote required", description: "Enter the testimonial quote.", variant: "destructive" });
      return;
    }
    const orderNum = Number(form.order);
    const payload = {
      name: form.name.trim(),
      role: form.role.trim(),
      text: form.text.trim(),
      image: form.image.trim(),
      rating: Number(form.rating) || 5,
      order: Number.isFinite(orderNum) ? orderNum : 0,
      published: form.published,
    };
    try {
      if (editing) {
        const tid = String(editing._id || editing.id || "");
        if (!isMongoId(tid)) {
          toast({
            title: "Cannot update",
            description: "This item is offline sample data. Connect the API and use stories from the server.",
            variant: "destructive",
          });
          return;
        }
        await cmsApi.updateTestimonial(tid, payload);
        toast({ title: "Updated", description: "Success story saved." });
      } else {
        await cmsApi.createTestimonial(payload);
        toast({ title: "Created", description: "Success story added. It appears on the home page if published." });
      }
      setCreating(false);
      setEditing(null);
      await onRefresh();
    } catch (e) {
      toast({
        title: "Save failed",
        description: e instanceof Error ? e.message : "Could not save",
        variant: "destructive",
      });
    }
  }

  async function remove(id: string) {
    if (!isMongoId(id)) {
      toast({
        title: "Cannot delete",
        description: "Sample stories (offline mode) can be cleared when the API is connected.",
        variant: "destructive",
      });
      return;
    }
    if (!confirm("Delete this success story?")) return;
    try {
      await cmsApi.deleteTestimonial(id);
      await onRefresh();
      toast({ title: "Deleted", description: "Removed from the website." });
    } catch (e) {
      toast({
        title: "Delete failed",
        description: e instanceof Error ? e.message : "Request failed",
        variant: "destructive",
      });
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground max-w-2xl">
        These appear in the <strong>Student Success Stories</strong> section on the home page. Only published items are shown to visitors.
      </p>
      <button type="button" onClick={startCreate} className="btn-accent text-sm flex items-center gap-1">
        <Plus size={14} /> Add success story
      </button>

      {(creating || editing) && (
        <div className="bg-card rounded-xl border border-border p-6 space-y-4 max-w-2xl">
          <h3 className="font-heading font-semibold">{editing ? "Edit story" : "New story"}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="text-xs text-muted-foreground uppercase">Student name</label>
              <input className="input-field mt-1" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Role / headline</label>
              <input
                className="input-field mt-1"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                placeholder="e.g. Cloud Engineer at AWS"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs text-muted-foreground uppercase">Quote</label>
              <textarea className="input-field mt-1 min-h-[100px]" value={form.text} onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Star rating</label>
              <select
                className="input-field mt-1"
                value={form.rating}
                onChange={(e) => setForm((f) => ({ ...f, rating: Number(e.target.value) }))}
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} stars
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase">Order</label>
              <input type="number" className="input-field mt-1" value={form.order} onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) }))} />
            </div>
            <div className="md:col-span-2">
              <CmsImageUpload label="Photo" value={form.image} onChange={(url) => setForm((f) => ({ ...f, image: url }))} previewSize={120} />
            </div>
            <label className="flex items-center gap-2 text-sm md:col-span-2">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} />
              Published on website
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-primary text-sm" onClick={save}>
              Save
            </button>
            <button
              type="button"
              className="text-sm text-muted-foreground"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground rounded-xl border border-dashed border-border px-4 py-8 text-center">
          No stories yet. Click <strong>Add success story</strong>, fill name + quote, keep <strong>Published</strong> on, then save.
        </p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((t) => {
            const id = String(t._id || t.id);
            const canMutate = /^[a-f\d]{24}$/i.test(id);
            return (
              <div key={id} className="bg-card rounded-xl border border-border p-4 flex gap-4">
                <img
                  src={t.image || "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=200&q=80"}
                  alt=""
                  className="w-16 h-16 rounded-full object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{t.name}</p>
                  <p className="text-xs text-primary">{t.role}</p>
                  <p className="text-xs text-muted-foreground line-clamp-3 mt-1">{t.text}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {t.published === false ? "Draft" : "Published"} · {t.rating ?? 5}★
                    {!canMutate ? " · sample (API offline)" : ""}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button type="button" className="btn-outline text-xs px-3 py-1.5" onClick={() => startEdit(t)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-xs font-medium text-destructive border border-destructive/30 rounded-lg px-3 py-1.5 hover:bg-destructive/10"
                      onClick={() => remove(id)}
                      disabled={!canMutate}
                      title={!canMutate ? "Connect API to delete" : undefined}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
