'use client';

import Link from 'next/link';

export default function BlockedPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4">
      <div className="card-duo w-full max-w-md p-8 bg-white text-center border-rose-300">
        <div className="text-6xl mb-4">🚫</div>
        <h1 className="text-2xl font-black text-rose-600 mb-3">הגישה לחשבון זה הושבתה</h1>
        <p className="text-base font-semibold text-slate-600 mb-6">
          חשבונך הושבת על ידי מנהל המערכת. אם לדעתך מדובר בטעות, אנא צור קשר עם הנהלת האפליקציה.
        </p>

        <Link
          href="/login"
          className="inline-block btn-duo-rose px-6 py-3 text-sm"
        >
          חזרה למסך התחברות
        </Link>
      </div>
    </div>
  );
}
