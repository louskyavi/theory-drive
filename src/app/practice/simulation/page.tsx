'use client';

import { useState, useEffect } from 'react';
import { Question } from '@/types';
import { getQuestions } from '@/lib/questions';
import PracticeEngine from '@/components/PracticeEngine';
import { createClient } from '@/lib/supabase/client';
import { Clock, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export default function SimulationPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState(40 * 60); // 40 minutes
  const [scoreResult, setScoreResult] = useState<{ score: number; passed: boolean } | null>(null);

  const supabase = createClient();

  useEffect(() => {
    async function init() {
      const all = await getQuestions();
      // Shuffle & pick 30
      const shuffled = [...all].sort(() => 0.5 - Math.random()).slice(0, 30);
      setQuestions(shuffled);
    }
    init();
  }, []);

  useEffect(() => {
    if (!started || finished) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit({});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [started, finished]);

  const handleSubmit = async (finalAnswers: Record<string, number>) => {
    setFinished(true);
    let correctCount = 0;

    questions.forEach(q => {
      const selected = finalAnswers[q.id];
      if (selected === q.correct_index) correctCount++;
    });

    const passed = correctCount >= 26;
    setScoreResult({ score: correctCount, passed });

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('simulations').insert({
        user_id: user.id,
        score: correctCount,
        total_questions: questions.length,
        passed,
        duration_seconds: 40 * 60 - timeLeft,
        answers_snapshot: finalAnswers,
      });
    }
  };

  if (!started) {
    return (
      <div className="card-duo max-w-lg mx-auto p-8 bg-white text-center space-y-6">
        <div className="text-5xl">⏱️</div>
        <h1 className="text-2xl font-black text-slate-800">מבחן סימולציה רשמי</h1>
        <p className="text-sm font-semibold text-slate-600">
          מבחן תיאוריה מלא הכולל 30 שאלות אמת, בתוך מגבלת זמן של 40 דקות. כדי לעבור את המבחן בהצלחה נדרש ציון של לפחות 26 תשובות נכונות (מקסימום 4 טעויות).
        </p>
        <button onClick={() => setStarted(true)} className="btn-duo-primary w-full py-4 text-lg">
          התחל מבחן סימולציה 🚀
        </button>
      </div>
    );
  }

  if (finished && scoreResult) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pb-12">
        <div className={`card-duo p-8 text-center text-white ${scoreResult.passed ? 'bg-emerald-500 border-emerald-600' : 'bg-rose-500 border-rose-600'}`}>
          <div className="text-6xl mb-3">{scoreResult.passed ? '🎉' : '⚠️'}</div>
          <h1 className="text-3xl font-black">{scoreResult.passed ? 'עברת את הסימולציה בהצלחה!' : 'לא עברת את הסימולציה'}</h1>
          <p className="text-lg font-bold mt-2">ציון: {scoreResult.score} / {questions.length}</p>
          <p className="text-xs font-semibold opacity-90 mt-1">{scoreResult.passed ? 'כל הכבוד! הישאר במגמת שיפור זו.' : 'נדרש לפחות 26 תשובות נכונות מעבר (עד 4 שגיאות).'}</p>
        </div>

        <div className="card-duo p-6 bg-white space-y-4">
          <h3 className="text-lg font-black text-slate-800">סקירת שאלות ומענה</h3>
          <div className="space-y-4">
            {questions.map((q, idx) => {
              const selected = answers[q.id];
              const isCorrect = selected === q.correct_index;
              return (
                <div key={q.id} className={`p-4 rounded-xl border-2 ${isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-black text-sm text-slate-700">שאלה {idx + 1}: {q.question_text}</span>
                    {isCorrect ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" /> : <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                  </div>
                  <div className="text-xs font-bold mt-2 space-y-1">
                    <p className="text-emerald-700">תשובה נכונה: {q.options[q.correct_index]}</p>
                    {selected !== undefined && !isCorrect && (
                      <p className="text-rose-700">התשובה שלך: {q.options[selected]}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl border-2 border-slate-200">
        <div className="flex items-center gap-2 text-rose-600 font-black">
          <Clock className="w-5 h-5" />
          <span>{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}</span>
        </div>
        <span className="text-xs font-bold bg-amber-100 text-amber-800 px-3 py-1 rounded-xl border border-amber-300">
          מצב סימולציה רשמי
        </span>
      </div>

      <PracticeEngine
        questions={questions}
        mode="simulation"
        isSimulation={true}
        onFinish={finalAns => {
          setAnswers(finalAns);
          handleSubmit(finalAns);
        }}
      />
    </div>
  );
}
