'use client';

import { useState, useEffect } from 'react';
import { Question, MistakeItem } from '@/types';
import { createClient } from '@/lib/supabase/client';
import PracticeEngine from '@/components/PracticeEngine';

export default function MistakesPracticePage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    async function loadMistakes() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }

      const { data: mistakes } = await supabase
        .from('mistake_bank')
        .select('question_id')
        .eq('user_id', user.id);

      if (!mistakes || mistakes.length === 0) {
        setQuestions([]);
        setLoading(false);
        return;
      }

      const qIds = mistakes.map(m => m.question_id);
      const { data: ques } = await supabase
        .from('questions')
        .select('*')
        .in('id', qIds);

      if (ques) setQuestions(ques as Question[]);
      setLoading(false);
    }

    loadMistakes();
  }, [supabase]);

  const handleAnswerSubmit = async (questionId: string, selectedIndex: number, isCorrect: boolean) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (isCorrect) {
      await supabase.from('mistake_bank').delete().match({ user_id: user.id, question_id: questionId });
      setQuestions(prev => prev.filter(q => q.id !== questionId));
    }
  };

  if (loading) return <div className="text-center py-20 font-bold text-slate-500">טוען בנק טעויות...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-black text-slate-800">בנק טעויות אישי</h1>
        <p className="text-sm font-semibold text-slate-500">שאלות שנכשלית בהן בעבר מופיעות כאן לתרגול ממוקד עד להסרתן.</p>
      </div>

      <PracticeEngine questions={questions} mode="mistakes" onAnswerSubmit={handleAnswerSubmit} />
    </div>
  );
}
