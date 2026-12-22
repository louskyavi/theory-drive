'use client';

import { useState, useEffect } from 'react';
import { Question } from '@/types';
import { getQuestions } from '@/lib/questions';
import PracticeEngine from '@/components/PracticeEngine';
import { createClient } from '@/lib/supabase/client';

const CATEGORIES = ['כל הנושאים', 'תמרורים', 'חוקי תנועה', 'בטיחות', 'הכרת הרכב'];

export default function TopicsPracticePage() {
  const [category, setCategory] = useState('כל הנושאים');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    async function load() {
      setLoading(true);
      const data = await getQuestions(category);
      setQuestions(data);
      setLoading(false);
    }
    load();
  }, [category]);

  const handleAnswerSubmit = async (questionId: string, selectedIndex: number, isCorrect: boolean) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('user_answers').insert({
      user_id: user.id,
      question_id: questionId,
      selected_index: selectedIndex,
      is_correct: isCorrect,
      mode: 'topic',
    });

    if (!isCorrect) {
      await supabase.from('mistake_bank').upsert(
        { user_id: user.id, question_id: questionId, wrong_count: 1, last_wrong_at: new Date().toISOString() },
        { onConflict: 'user_id,question_id' }
      );
    } else {
      await supabase.from('mistake_bank').delete().match({ user_id: user.id, question_id: questionId });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto pb-12">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-black text-slate-800">תרגול לפי נושאים</h1>
        <p className="text-sm font-semibold text-slate-500">בחר נושא והתחל לתרגל עם פידבק מיידי ומקשים מהירים (1-4)</p>
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border-2 ${
              category === cat
                ? 'bg-emerald-500 border-emerald-600 text-white shadow-sm'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 font-bold text-slate-500">טוען שאלות...</div>
      ) : (
        <PracticeEngine questions={questions} mode="topic" onAnswerSubmit={handleAnswerSubmit} />
      )}
    </div>
  );
}
