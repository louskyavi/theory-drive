'use client';

import { useState, useEffect, useCallback } from 'react';
import { Question } from '@/types';
import { CheckCircle2, XCircle, ArrowLeft, ArrowRight } from 'lucide-react';

interface PracticeEngineProps {
  questions: Question[];
  mode: 'topic' | 'simulation' | 'mistakes';
  onAnswerSubmit?: (questionId: string, selectedIdx: number, isCorrect: boolean) => void;
  onFinish?: (answers: Record<string, number>) => void;
  isSimulation?: boolean;
}

export default function PracticeEngine({
  questions,
  mode,
  onAnswerSubmit,
  onFinish,
  isSimulation = false,
}: PracticeEngineProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [isAnswered, setIsAnswered] = useState(false);

  const cur = questions[currentIndex];
  const selectedIdx = selectedAnswers[cur?.id];

  const handleSelect = useCallback((idx: number) => {
    if (!cur || (isAnswered && !isSimulation)) return;
    const isCorrect = idx === cur.correct_index;
    setSelectedAnswers(prev => ({ ...prev, [cur.id]: idx }));
    if (!isSimulation) setIsAnswered(true);
    if (onAnswerSubmit) onAnswerSubmit(cur.id, idx, isCorrect);
  }, [cur, isAnswered, isSimulation, onAnswerSubmit]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) handleSelect(parseInt(e.key, 10) - 1);
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [handleSelect]);

  useEffect(() => {
    if (cur) setIsAnswered(selectedAnswers[cur.id] !== undefined);
  }, [currentIndex, cur, selectedAnswers]);

  if (!questions.length) {
    return (
      <div className="card-duo p-8 text-center bg-white">
        <div className="text-4xl mb-3">🎉</div>
        <h3 className="text-xl font-black text-slate-800">אין שאלות זמינות</h3>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl border-2 border-slate-200">
        <span className="text-sm font-black text-slate-600">שאלה {currentIndex + 1} מתוך {questions.length}</span>
        <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-3 py-1 rounded-xl border border-emerald-300">{cur.category}</span>
      </div>

      <div className="card-duo p-6 bg-white space-y-6">
        <h2 className="text-lg font-black text-slate-800">{cur.question_text}</h2>
        {cur.image_url && (
          <div className="flex justify-center bg-slate-100 p-4 rounded-2xl border-2 border-slate-200">
            <img src={cur.image_url} alt="תמונה" className="max-h-56 object-contain rounded-lg" />
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {cur.options.map((opt, idx) => {
            let style = 'bg-white border-2 border-slate-200 text-slate-800 hover:bg-slate-50';
            if (selectedIdx !== undefined) {
              if (!isSimulation) {
                if (idx === cur.correct_index) style = 'bg-emerald-500 border-2 border-emerald-600 text-white font-bold';
                else if (idx === selectedIdx) style = 'bg-rose-500 border-2 border-rose-600 text-white font-bold';
                else style = 'bg-slate-100 border-2 border-slate-200 text-slate-400 opacity-60';
              } else if (idx === selectedIdx) {
                style = 'bg-emerald-100 border-2 border-emerald-500 text-emerald-900 font-bold';
              }
            }

            return (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                className={`w-full p-4 rounded-2xl text-right font-bold transition-all flex items-center justify-between gap-4 ${style}`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-slate-200/60 text-slate-700 flex items-center justify-center font-black text-sm shrink-0">{idx + 1}</span>
                  <span className="text-sm">{opt}</span>
                </div>
                {!isSimulation && selectedIdx !== undefined && (
                  <div>
                    {idx === cur.correct_index && <CheckCircle2 className="w-6 h-6 text-white" />}
                    {idx === selectedIdx && idx !== cur.correct_index && <XCircle className="w-6 h-6 text-white" />}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => setCurrentIndex(p => Math.max(0, p - 1))}
          disabled={currentIndex === 0}
          className="px-5 py-3 rounded-xl border-2 border-slate-300 font-bold text-slate-600 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" /> <span>קודם</span>
        </button>
        <button
          onClick={() => {
            if (currentIndex < questions.length - 1) setCurrentIndex(p => p + 1);
            else if (onFinish) onFinish(selectedAnswers);
          }}
          disabled={!isSimulation && selectedIdx === undefined}
          className="btn-duo-primary px-6 py-3 text-base flex items-center gap-2 disabled:opacity-50"
        >
          <span>{currentIndex === questions.length - 1 ? 'סיום' : 'הבא'}</span> <ArrowLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
