'use client';

import Link from 'next/link';

export default function PendingPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4">
      <div className="card-duo w-full max-w-md p-8 bg-white text-center">
        <div className="text-6xl mb-4">⏳</div>
        <h1 className="text-2xl font-black text-slate-800 mb-3">ממתין לאישור מנהל</h1>
        <p className="text-base font-semibold text-slate-600 mb-6">
          החשבון שלך נוצר בהצלחה! האפליקציה פועלת במתכונת מוזמנים בלבד. בקשתך הועברה למנהל המערכת לאישור.
        </p>

        <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 text-xs font-bold text-amber-800 mb-6">
          ברגע שהאישור יינתן, תוכל להתחבר מיד ולהתחיל לתרגל.
        </div>

        <Link
          href="/login"
          className="inline-block btn-duo-primary px-6 py-3 text-sm"
        >
          חזרה למסך התחברות
        </Link>
      </div>
    </div>
  );
}
