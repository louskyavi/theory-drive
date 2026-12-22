'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { UserProfile, SimulationRecord } from '@/types';
import { BookOpen, Clock, AlertTriangle, ShieldCheck, CheckCircle, XCircle } from 'lucide-react';

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [simulations, setSimulations] = useState<SimulationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.href = '/login'; return; }
      const { data: up } = await supabase.from('users').select('*').eq('id', user.id).single();
      if (up) setProfile(up);
      const { data: sims } = await supabase.from('simulations').select('*').eq('user_id', user.id).order('completed_at', { ascending: false }).limit(5);
      if (sims) setSimulations(sims);
      setLoading(false);
    }
    loadData();
  }, [supabase]);

  if (loading) return <div className="text-center py-20 font-bold text-slate-500">טוען...</div>;

  const passedConsecutive = simulations.slice(0, 3).filter(s => s.passed).length >= 3;

  return (
    <div className="space-y-6 pb-12">
      <div className="card-duo p-6 bg-white flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 border-2 border-amber-300 flex items-center justify-center text-3xl">🔥</div>
          <div>
            <div className="text-sm font-bold text-slate-500">רצף יומי</div>
            <div className="text-2xl font-black text-slate-800">{profile?.current_streak || 0} ימים ברצף</div>
          </div>
        </div>
        {profile?.role === 'admin' && (
          <Link href="/admin" className="btn-duo-primary px-4 py-2 text-xs flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> <span>פאנל מנהל</span>
          </Link>
        )}
      </div>

      <div className={`card-duo p-6 text-white flex items-center justify-between ${passedConsecutive ? 'bg-emerald-500 border-emerald-600' : 'bg-slate-700 border-slate-800'}`}>
        <div>
          <h3 className="text-lg font-black">{passedConsecutive ? 'מוכן למבחן! 🚀' : 'מוכנות למבחן'}</h3>
          <p className="text-xs font-semibold opacity-90 mt-1">עבור 3 סימולציות ברציפות (ציון &ge; 26) כדי לפתוח חותמת מוכנות.</p>
        </div>
        <div className="text-4xl">🎯</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/practice/topics" className="card-duo p-6 bg-white flex flex-col justify-between gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 border-2 border-emerald-300 flex items-center justify-center text-emerald-700"><BookOpen className="w-6 h-6" /></div>
          <div><h3 className="text-lg font-black text-slate-800">תרגול לפי נושאים</h3><p className="text-xs font-semibold text-slate-500 mt-1">תמרורים, חוקי תנועה, בטיחות.</p></div>
        </Link>
        <Link href="/practice/simulation" className="card-duo p-6 bg-white flex flex-col justify-between gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 border-2 border-amber-300 flex items-center justify-center text-amber-700"><Clock className="w-6 h-6" /></div>
          <div><h3 className="text-lg font-black text-slate-800">מבחן סימולציה</h3><p className="text-xs font-semibold text-slate-500 mt-1">30 שאלות, 40 דקות.</p></div>
        </Link>
        <Link href="/practice/mistakes" className="card-duo p-6 bg-white flex flex-col justify-between gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 border-2 border-rose-300 flex items-center justify-center text-rose-700"><AlertTriangle className="w-6 h-6" /></div>
          <div><h3 className="text-lg font-black text-slate-800">בנק טעויות</h3><p className="text-xs font-semibold text-slate-500 mt-1">תרגול שאלות שטעית בהן.</p></div>
        </Link>
      </div>

      <div className="card-duo p-6 bg-white space-y-4">
        <h3 className="text-lg font-black text-slate-800">סימולציות אחרונות</h3>
        {simulations.length === 0 ? (
          <p className="text-xs font-semibold text-slate-500">אין עדיין סימולציות.</p>
        ) : (
          <div className="space-y-2">
            {simulations.map(sim => (
              <div key={sim.id} className="flex items-center justify-between p-3 rounded-xl border-2 border-slate-200 bg-slate-50">
                <div className="flex items-center gap-3">
                  {sim.passed ? <CheckCircle className="w-5 h-5 text-emerald-600" /> : <XCircle className="w-5 h-5 text-rose-600" />}
                  <span className="text-sm font-black text-slate-800">ציון: {sim.score} / {sim.total_questions}</span>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${sim.passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>{sim.passed ? 'עבר' : 'נכשל'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
