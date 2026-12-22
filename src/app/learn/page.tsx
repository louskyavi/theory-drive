'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, AlertCircle, ArrowLeft } from 'lucide-react';
import { ROAD_SIGNS_DATA, ROAD_SIGN_GROUPS } from '@/data/road-signs';
import { STUDY_TOPICS_DATA } from '@/data/study-guides';

export default function LearnHubPage() {
  const [tab, setTab] = useState<'תמרורים' | 'חוקי התנועה' | 'בטיחות' | 'הכרת הרכב'>('תמרורים');
  const [group, setGroup] = useState('הכל');
  const [search, setSearch] = useState('');
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const normalizedSearch = search.trim().toLowerCase();

  const filteredSigns = useMemo(() => {
    return ROAD_SIGNS_DATA.filter(s => {
      const mg = group === 'הכל' || s.group === group;
      if (!normalizedSearch) return mg;
      const ms =
        s.code.toLowerCase().includes(normalizedSearch) ||
        s.meaning.toLowerCase().includes(normalizedSearch) ||
        s.validity.toLowerCase().includes(normalizedSearch) ||
        s.group.toLowerCase().includes(normalizedSearch);
      return mg && ms;
    });
  }, [group, normalizedSearch]);

  const filteredTopics = useMemo(() => {
    return STUDY_TOPICS_DATA.filter(t => {
      if (t.category !== tab) return false;
      if (!normalizedSearch) return true;
      const tableText = t.tableData
        ? [...t.tableData.headers, ...t.tableData.rows.flat()].join(' ')
        : '';
      const haystack = `${t.title} ${t.summary} ${t.keyPoints.join(' ')} ${tableText}`.toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [tab, normalizedSearch]);

  const tabs = ['תמרורים', 'חוקי התנועה', 'בטיחות', 'הכרת הרכב'] as const;

  return (
    <div className='space-y-6 pb-16'>
      <div className='card-duo p-6 bg-white space-y-4'>
        <div>
          <h1 className='text-2xl font-black text-slate-800'>מרכז לימוד תיאוריה (דרגה B)</h1>
          <p className='text-xs font-semibold text-slate-500 mt-1'>לימוד מסודר של {ROAD_SIGNS_DATA.length} תמרורים וסמלים רשמיים ו-{STUDY_TOPICS_DATA.length} סיכומי שיעורים.</p>
        </div>
        <div className='flex flex-wrap gap-2 pt-2'>
          {tabs.map(t => (
            <button key={t} onClick={() => { setTab(t); setSearch(''); }} className={`px-4 py-2 rounded-xl text-xs font-bold border-2 ${tab === t ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>{t}</button>
          ))}
        </div>
      </div>

      <div className='card-duo p-6 bg-white space-y-4'>
        <div className='relative'>
          <Search className='absolute right-4 top-3.5 w-5 h-5 text-slate-400' />
          <input type='text' placeholder={tab === 'תמרורים' ? 'חיפוש תמרור לפי קוד, משמעות או כוחו יפה...' : 'חיפוש בנושאי לימוד, חוקים, טבלאות...'} value={search} onChange={e => setSearch(e.target.value)} className='w-full pr-12 pl-4 py-3 border-2 border-slate-300 rounded-xl text-sm' />
        </div>
        {tab === 'תמרורים' && (
          <div className='flex flex-wrap gap-2'>
            {ROAD_SIGN_GROUPS.map(g => (
              <button key={g} onClick={() => setGroup(g)} className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 ${group === g ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>{g}</button>
            ))}
          </div>
        )}
        <div className='text-xs font-bold text-slate-500'>
          {tab === 'תמרורים'
            ? `מציג ${filteredSigns.length} מתוך ${ROAD_SIGNS_DATA.length} תמרורים וסמלים`
            : `מציג ${filteredTopics.length} נושאי לימוד בקטגוריית ${tab}`}
        </div>
      </div>

      {tab === 'תמרורים' && (
        filteredSigns.length === 0 ? (
          <div className='card-duo p-8 bg-white text-center text-sm font-bold text-slate-500'>
            לא נמצאו תמרורים התואמים לחיפוש &quot;{search}&quot;.
          </div>
        ) : (
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
            {filteredSigns.map(s => (
              <div key={s.image} className='card-duo p-6 bg-white flex flex-col justify-between gap-4'>
                <div className='flex items-start justify-between'>
                  <span className='text-xs font-black bg-emerald-100 text-emerald-800 px-3 py-1 rounded-xl'>תמרור {s.code}</span>
                  <span className='text-xs font-bold text-slate-400'>{s.group.split(' ')[0]}</span>
                </div>
                <div className='flex justify-center items-center h-28 bg-slate-50 rounded-2xl border-2 border-slate-200 p-2'>
                  {!failed[s.image] ? (
                    <img src={s.image} alt={`תמרור ${s.code}`} loading='lazy' className='max-h-24 max-w-full object-contain' onError={() => setFailed(prev => ({ ...prev, [s.image]: true }))} />
                  ) : (
                    <div className='w-14 h-14 flex items-center justify-center text-2xl font-black bg-white border-2 border-slate-300 rounded-xl shadow'>{s.symbol}</div>
                  )}
                </div>
                <div className='space-y-1'>
                  <p className='text-xs font-black text-slate-800'><span className='text-slate-500'>פירושו:</span> {s.meaning}</p>
                  <p className='text-[11px] font-semibold text-slate-600'><span className='text-slate-500'>כוחו יפה:</span> {s.validity}</p>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab !== 'תמרורים' && (
        filteredTopics.length === 0 ? (
          <div className='card-duo p-8 bg-white text-center text-sm font-bold text-slate-500'>
            לא נמצאו נושאי לימוד התואמים לחיפוש &quot;{search}&quot;.
          </div>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            {filteredTopics.map((t) => (
              <div key={`${t.category}-${t.title}`} className='card-duo p-6 bg-white flex flex-col justify-between space-y-4'>
                <div className='space-y-3'>
                  <span className='text-xs font-black bg-emerald-100 text-emerald-800 px-3 py-1 rounded-xl'>{t.category}</span>
                  <h3 className='text-xl font-black text-slate-800'>{t.title}</h3>
                  <p className='text-sm font-semibold text-slate-600'>{t.summary}</p>
                  {t.tableData && (
                    <div className='overflow-x-auto pt-2'>
                      <table className='w-full text-right border-collapse text-xs'>
                        <thead>
                          <tr className='bg-slate-100 text-slate-700 font-black'>
                            {t.tableData.headers.map((h, hIdx) => (<th key={hIdx} className='p-2 border border-slate-200'>{h}</th>))}
                          </tr>
                        </thead>
                        <tbody className='font-semibold text-slate-800'>
                          {t.tableData.rows.map((row, rIdx) => (
                            <tr key={rIdx} className='hover:bg-slate-50'>
                              {row.map((cell, cIdx) => (<td key={cIdx} className='p-2 border border-slate-200'>{cell}</td>))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <div className='space-y-2 pt-2'>
                    {t.keyPoints.map((p, pIdx) => (
                      <div key={pIdx} className='flex items-start gap-2 text-xs font-semibold text-slate-700 bg-slate-50 p-2 rounded-xl border border-slate-200'>
                        <span className='text-emerald-600 font-black'>•</span><span>{p}</span>
                      </div>
                    ))}
                  </div>
                  <div className='bg-amber-50 border-2 border-amber-300 rounded-xl p-3 flex items-start gap-2 text-xs font-bold text-amber-900 mt-2'>
                    <AlertCircle className='w-4 h-4 shrink-0 mt-0.5 text-amber-600' />
                    <span>חשוב לזכור: שאלות רבות בבחינה מתבססות ישירות על סעיפים אלו.</span>
                  </div>
                </div>
                <div className='pt-4 border-t-2 border-slate-100 flex justify-end'>
                  <Link href='/practice/topics' className='btn-duo-primary px-4 py-2 text-xs flex items-center gap-2'>
                    <span>תרגל שאלות בנושא זה</span><ArrowLeft className='w-4 h-4' />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
