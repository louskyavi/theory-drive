'use client';

import { useEffect, useState, useCallback } from 'react';
import { createBrowserClient } from '@supabase/ssr';

type UserRow = {
  id: string;
  email: string;
  role: 'student' | 'admin';
  status: 'invited' | 'pending' | 'active' | 'deactivated';
  current_streak: number;
  last_active_at: string | null;
};

type QuestionRow = {
  id: string;
  gov_id: string;
  category: string;
  question_text: string;
  is_active: boolean;
};

export default function AdminPage() {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [tab, setTab] = useState<'users' | 'content' | 'usage'>('users');
  const [users, setUsers] = useState<UserRow[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({ totalUsers: 0, activeUsers: 0, totalAnswers: 0, passedSims: 0 });
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'student' | 'admin'>('student');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [uRes, qRes, aRes, sRes] = await Promise.all([
      supabase.from('users').select('id, email, role, status, current_streak, last_active_at').order('created_at', { ascending: false }),
      supabase.from('questions').select('id, gov_id, category, question_text, is_active').order('gov_id', { ascending: true }).limit(200),
      supabase.from('user_answers').select('id', { count: 'exact', head: true }),
      supabase.from('simulations').select('id', { count: 'exact', head: true }).eq('passed', true),
    ]);

    const userList = (uRes.data as UserRow[]) ?? [];
    setUsers(userList);
    setQuestions((qRes.data as QuestionRow[]) ?? []);
    setStats({
      totalUsers: userList.length,
      activeUsers: userList.filter((u) => u.status === 'active').length,
      totalAnswers: aRes.count ?? 0,
      passedSims: sRes.count ?? 0,
    });
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email) return;

    const { error } = await supabase.from('users').upsert(
      { email, role: inviteRole, status: 'invited' },
      { onConflict: 'email' }
    );

    if (error) {
      setMessage(`שגיאה בהזמנה: ${error.message}`);
    } else {
      setMessage(`המשתמש ${email} הוזמן בהצלחה.`);
      setInviteEmail('');
      loadData();
    }
  }

  async function updateUserStatus(id: string, status: UserRow['status']) {
    await supabase.from('users').update({ status }).eq('id', id);
    loadData();
  }

  async function deleteUser(id: string) {
    if (!confirm('למחוק משתמש זה ואת כל היסטוריית התרגול שלו?')) return;
    await supabase.from('users').delete().eq('id', id);
    loadData();
  }

  async function toggleQuestion(id: string, current: boolean) {
    await supabase.from('questions').update({ is_active: !current }).eq('id', id);
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, is_active: !current } : q)));
  }

  const filteredQuestions = questions.filter(
    (q) =>
      q.question_text.includes(search) ||
      q.gov_id.includes(search) ||
      q.category.includes(search)
  );

  return (
    <div dir="rtl" className="mx-auto max-w-6xl p-4 sm:p-6">
      <h1 className="mb-4 text-2xl font-bold text-slate-900">ניהול מערכת</h1>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setTab('users')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === 'users' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
        >
          ניהול משתמשים ({users.length})
        </button>
        <button
          onClick={() => setTab('content')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === 'content' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
        >
          ניהול תוכן
        </button>
        <button
          onClick={() => setTab('usage')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === 'usage' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
        >
          שימוש באפליקציה
        </button>
      </div>

      {loading ? (
        <p className="text-slate-500">טוען נתונים...</p>
      ) : tab === 'users' ? (
        <div className="space-y-6">
          <form onSubmit={handleInvite} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="הזן אימייל להזמנה"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as 'student' | 'admin')}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="student">תלמיד</option>
              <option value="admin">מנהל</option>
            </select>
            <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
              הזמן משתמש
            </button>
            {message && <p className="w-full text-sm text-blue-700">{message}</p>}
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-3">אימייל</th>
                  <th className="p-3">תפקיד</th>
                  <th className="p-3">סטטוס</th>
                  <th className="p-3">רצף</th>
                  <th className="p-3">פעולות</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-slate-100">
                    <td className="p-3 font-medium">{u.email}</td>
                    <td className="p-3">{u.role === 'admin' ? 'מנהל' : 'תלמיד'}</td>
                    <td className="p-3">{u.status}</td>
                    <td className="p-3">{u.current_streak}</td>
                    <td className="flex flex-wrap gap-2 p-3">
                      {u.status === 'pending' && (
                        <button onClick={() => updateUserStatus(u.id, 'active')} className="rounded bg-emerald-100 px-2 py-1 text-xs text-emerald-800">
                          אשר
                        </button>
                      )}
                      {u.status === 'active' ? (
                        <button onClick={() => updateUserStatus(u.id, 'deactivated')} className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">
                          השבת
                        </button>
                      ) : (
                        <button onClick={() => updateUserStatus(u.id, 'active')} className="rounded bg-blue-100 px-2 py-1 text-xs text-blue-800">
                          הפעל
                        </button>
                      )}
                      <button onClick={() => deleteUser(u.id)} className="rounded bg-rose-100 px-2 py-1 text-xs text-rose-800">
                        מחק
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'content' ? (
        <div className="space-y-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="חפש לפי טקסט, מספר שאלה או קטגוריה..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <div className="space-y-2">
            {filteredQuestions.map((q) => (
              <div key={q.id} className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-3">
                <div>
                  <p className="text-xs text-slate-500">
                    #{q.gov_id} · {q.category}
                  </p>
                  <p className="text-sm text-slate-900">{q.question_text}</p>
                </div>
                <button
                  onClick={() => toggleQuestion(q.id, q.is_active)}
                  className={`shrink-0 rounded-lg px-3 py-1 text-xs font-medium ${q.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                >
                  {q.is_active ? 'פעיל' : 'מוסתר'}
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">סה״כ משתמשים</p>
            <p className="mt-1 text-2xl font-bold">{stats.totalUsers}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">משתמשים פעילים</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.activeUsers}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">שאלות שנענו</p>
            <p className="mt-1 text-2xl font-bold text-blue-600">{stats.totalAnswers}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">סימולציות שעברו</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{stats.passedSims}</p>
          </div>
        </div>
      )}
    </div>
  );
}