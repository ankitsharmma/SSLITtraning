import { useState, useEffect } from "react";
import { quizzesApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { HelpCircle, CheckCircle, XCircle, Clock, Trophy, RotateCcw } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface Props { courseId: string; }

export default function QuizTaker({ courseId }: Props) {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [selectedQuiz, setSelectedQuiz] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchQuizzes(); }, [courseId]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;
    const timer = setInterval(() => { setTimeLeft(prev => { if (prev && prev <= 1) { clearInterval(timer); handleSubmit(); return 0; } return prev ? prev - 1 : null; }); }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  async function fetchQuizzes() {
    setLoading(true);
    try {
      const data = await quizzesApi.getByCourse(courseId);
      if (data) setQuizzes(data);
      if (user) {
        try {
          const att = await quizzesApi.getMyAttempts();
          if (att?.length && data?.length) {
            const quizIds = new Set(data.map((q: any) => String(q._id || q.id)));
            setAttempts(att.filter((a: any) => quizIds.has(String(a.quiz_id?._id || a.quiz_id))));
          } else if (att) setAttempts(att);
        } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
    setLoading(false);
  }

  async function startQuiz(quiz: any) {
    try {
      const data = await quizzesApi.getById(quiz.id || quiz._id);
      if (!data?.questions?.length) return;
      setSelectedQuiz(quiz); setQuestions(data.questions); setCurrentIdx(0); setAnswers({}); setSubmitted(false); setResult(null);
      if (quiz.time_limit_minutes) setTimeLeft(quiz.time_limit_minutes * 60); else setTimeLeft(null);
    } catch {}
  }

  async function handleSubmit() {
    if (!user || !selectedQuiz) return;
    let score = 0, totalPoints = 0;
    questions.forEach((q: any) => { totalPoints += q.points; if (answers[q.id || q._id] === q.correct_option) score += q.points; });
    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const passed = percentage >= selectedQuiz.pass_percentage;
    try { await quizzesApi.submitAttempt({ quiz_id: selectedQuiz.id || selectedQuiz._id, answers: Object.entries(answers).map(([qId, ans]) => ({ question_id: qId, selected: ans })) }); } catch {}
    setResult({ score, totalPoints, percentage, passed }); setSubmitted(true); setTimeLeft(null);
  }

  if (loading) return <div className="animate-pulse p-4"><div className="h-4 bg-muted rounded w-48" /></div>;

  if (selectedQuiz && !submitted) {
    const q = questions[currentIdx];
    if (!q) return null;
    const progress = ((currentIdx + 1) / questions.length) * 100;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-lg font-semibold text-foreground">{selectedQuiz.title}</h3>
          {timeLeft !== null && <span className={`flex items-center gap-1 text-sm font-mono ${timeLeft < 60 ? "text-destructive" : "text-muted-foreground"}`}><Clock size={14} /> {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}</span>}
        </div>
        <Progress value={progress} className="h-2" />
        <p className="text-xs text-muted-foreground">Question {currentIdx + 1} of {questions.length}</p>
        <div className="bg-card rounded-xl border border-border p-5">
          <p className="font-sans text-base font-medium text-foreground mb-4">{q.question}</p>
          <div className="space-y-2">
            {(q.options as string[]).map((opt: string, i: number) => (
              <button key={i} onClick={() => setAnswers(a => ({ ...a, [q.id || q._id]: i }))} className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${answers[q.id || q._id] === i ? "border-primary bg-primary/5 text-primary font-medium" : "border-border text-foreground hover:border-primary/50"}`}>
                <span className="font-semibold mr-2">{String.fromCharCode(65 + i)}.</span> {opt}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <button onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))} disabled={currentIdx === 0} className="btn-outline text-sm disabled:opacity-30">Previous</button>
          {currentIdx < questions.length - 1 ? <button onClick={() => setCurrentIdx(currentIdx + 1)} className="btn-primary text-sm">Next</button> : <button onClick={handleSubmit} className="btn-accent text-sm">Submit Quiz</button>}
        </div>
      </div>
    );
  }

  if (submitted && result) {
    return (
      <div className="text-center py-8">
        <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center ${result.passed ? "bg-green-500/10" : "bg-destructive/10"}`}>
          {result.passed ? <Trophy size={36} className="text-green-600" /> : <XCircle size={36} className="text-destructive" />}
        </div>
        <h2 className="font-heading text-2xl font-bold text-foreground mb-2">{result.passed ? "🎉 Congratulations!" : "Keep Trying!"}</h2>
        <p className="text-muted-foreground mb-4">Score: {result.score}/{result.totalPoints} ({result.percentage}%)</p>
        <div className="flex items-center justify-center gap-3 mt-6">
          <button onClick={() => startQuiz(selectedQuiz)} className="btn-primary text-sm flex items-center gap-2"><RotateCcw size={14} /> Retake</button>
          <button onClick={() => { setSelectedQuiz(null); setSubmitted(false); fetchQuizzes(); }} className="btn-outline text-sm">Back</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h3 className="font-heading text-lg font-semibold text-foreground mb-4 flex items-center gap-2"><HelpCircle size={20} className="text-primary" /> Course Quizzes</h3>
      {quizzes.length === 0 ? <p className="text-sm text-muted-foreground">No quizzes available yet.</p> : (
        <div className="space-y-3">
          {quizzes.map((q: any) => {
            const myAttempts = attempts.filter((a: any) => a.quiz_id === (q.id || q._id));
            const hasPassed = myAttempts.some((a: any) => a.passed);
            return (
              <div key={q.id || q._id} className="bg-card rounded-xl border border-border p-4">
                <div className="flex items-center justify-between">
                  <div><h4 className="font-sans text-sm font-semibold text-foreground">{q.title}</h4><p className="text-xs text-muted-foreground mt-0.5">Pass: {q.pass_percentage}%{q.time_limit_minutes ? ` · ${q.time_limit_minutes} min` : ""}</p></div>
                  <button onClick={() => startQuiz(q)} className={`text-xs font-semibold px-4 py-2 rounded-lg ${hasPassed ? "bg-green-500/10 text-green-600" : "bg-primary/10 text-primary"}`}>{hasPassed ? "Retake" : "Start Quiz"}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
