import { useState, useEffect } from "react";
import { quizzesApi } from "@/lib/api";
import { Plus, Trash2, X, Check, Edit, HelpCircle } from "lucide-react";

interface Props { courses: any[]; }

export default function QuizManager({ courses }: Props) {
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<any>(null);
  const [form, setForm] = useState({ title: "", description: "", course_id: "", pass_percentage: 70, time_limit_minutes: 0 });
  const [questions, setQuestions] = useState<any[]>([]);
  const [managingQuiz, setManagingQuiz] = useState<any>(null);
  const [qForm, setQForm] = useState({ question: "", options: ["", "", "", ""], correct_option: 0, explanation: "", points: 1 });

  useEffect(() => { fetchQuizzes(); }, []);

  async function fetchQuizzes() { try { const data = await quizzesApi.getAllAdmin(); if (data) setQuizzes(data); } catch {} }

  async function saveQuiz() {
    if (!form.title || !form.course_id) return;
    try {
      if (editingQuiz) await quizzesApi.update(editingQuiz.id || editingQuiz._id, { ...form, time_limit_minutes: form.time_limit_minutes || null, is_active: true });
      else await quizzesApi.create({ ...form, time_limit_minutes: form.time_limit_minutes || null, is_active: true });
    } catch {} resetForm(); fetchQuizzes();
  }

  async function deleteQuiz(id: string) { if (!confirm("Delete quiz?")) return; try { await quizzesApi.delete(id); } catch {} fetchQuizzes(); }
  function resetForm() { setShowForm(false); setEditingQuiz(null); setForm({ title: "", description: "", course_id: "", pass_percentage: 70, time_limit_minutes: 0 }); }
  function editQuiz(q: any) {
    const cid = q.course_id && typeof q.course_id === "object" ? q.course_id._id : q.course_id;
    setEditingQuiz(q);
    setForm({ title: q.title, description: q.description || "", course_id: String(cid || ""), pass_percentage: q.pass_percentage, time_limit_minutes: q.time_limit_minutes || 0 });
    setShowForm(true);
  }

  async function openQuestionManager(quiz: any) {
    setManagingQuiz(quiz);
    try { const data = await quizzesApi.getById(quiz.id || quiz._id); if (data?.questions) setQuestions(data.questions); } catch {}
  }

  async function saveQuestion() {
    // Question saving via backend not fully implemented here — placeholder
    setQForm({ question: "", options: ["", "", "", ""], correct_option: 0, explanation: "", points: 1 });
  }

  if (managingQuiz) {
    return (
      <div>
        <button onClick={() => setManagingQuiz(null)} className="text-xs text-primary hover:underline mb-2">← Back</button>
        <h2 className="font-heading text-xl font-bold text-foreground mb-4">Questions: {managingQuiz.title}</h2>
        <div className="space-y-3">
          {questions.map((q: any, i: number) => (
            <div key={q.id || q._id || i} className="bg-card rounded-xl border border-border p-4">
              <p className="font-sans text-sm font-medium text-foreground"><span className="text-primary font-semibold mr-2">Q{i + 1}.</span>{q.question}</p>
            </div>
          ))}
          {questions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No questions yet.</p>}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-bold text-foreground flex items-center gap-2"><HelpCircle size={24} className="text-primary" /> Quizzes</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-accent flex items-center gap-2 text-sm"><Plus size={16} /> Create Quiz</button>
      </div>
      {showForm && (
        <div className="bg-card rounded-xl border border-border p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading text-base font-semibold text-foreground">{editingQuiz ? "Edit" : "Create"} Quiz</h3>
            <button onClick={resetForm} className="p-1 hover:bg-muted rounded-lg"><X size={16} className="text-muted-foreground" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="font-sans text-xs text-muted-foreground uppercase block mb-1.5">Title *</label><input className="input-field" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div><label className="font-sans text-xs text-muted-foreground uppercase block mb-1.5">Course *</label><select className="input-field" value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))}><option value="">Select...</option>{courses.map(c => <option key={c.id || c._id} value={c.id || c._id}>{c.title}</option>)}</select></div>
            <div><label className="font-sans text-xs text-muted-foreground uppercase block mb-1.5">Pass %</label><input type="number" className="input-field" value={form.pass_percentage} onChange={e => setForm(f => ({ ...f, pass_percentage: parseInt(e.target.value) || 70 }))} /></div>
            <div><label className="font-sans text-xs text-muted-foreground uppercase block mb-1.5">Time (min)</label><input type="number" className="input-field" value={form.time_limit_minutes} onChange={e => setForm(f => ({ ...f, time_limit_minutes: parseInt(e.target.value) || 0 }))} /></div>
          </div>
          <div className="flex gap-3 mt-4"><button onClick={saveQuiz} className="btn-primary text-sm"><Check size={16} /> {editingQuiz ? "Update" : "Create"}</button><button onClick={resetForm} className="btn-outline text-sm">Cancel</button></div>
        </div>
      )}
      <div className="space-y-3">
        {quizzes.map(q => (
          <div key={q.id || q._id} className="bg-card rounded-xl border border-border p-4">
            <div className="flex items-center justify-between">
              <div><h3 className="font-sans text-sm font-semibold text-foreground">{q.title}</h3><p className="text-xs text-muted-foreground">Pass: {q.pass_percentage}%{q.time_limit_minutes ? ` · ${q.time_limit_minutes} min` : ""}</p></div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => openQuestionManager(q)} className="text-[10px] font-semibold px-2.5 py-1.5 rounded-lg bg-primary/10 text-primary">Questions</button>
                <button onClick={() => editQuiz(q)} className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground"><Edit size={14} /></button>
                <button onClick={() => deleteQuiz(q.id || q._id)} className="p-1.5 hover:bg-destructive/10 rounded-lg text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
              </div>
            </div>
          </div>
        ))}
        {quizzes.length === 0 && <div className="bg-card rounded-xl border border-border p-12 text-center"><HelpCircle size={32} className="text-muted-foreground mx-auto mb-3" /><p className="text-sm text-muted-foreground">No quizzes yet.</p></div>}
      </div>
    </div>
  );
}
