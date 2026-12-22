'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, BookOpen, Clock, AlertTriangle, ShieldCheck, LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface NavbarProps {
  userRole?: 'student' | 'admin';
  userEmail?: string;
}

export default function Navbar({ userRole = 'student', userEmail }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  if (pathname === '/login' || pathname === '/pending' || pathname === '/blocked') {
    return null;
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const navItems = [
    { label: 'ראשי', href: '/', icon: Home },
    { label: 'לימוד תיאוריה', href: '/learn', icon: BookOpen },
    { label: 'נושאים', href: '/practice/topics', icon: BookOpen },
    { label: 'סימולציה', href: '/practice/simulation', icon: Clock },
    { label: 'בנק טעויות', href: '/practice/mistakes', icon: AlertTriangle },
  ];

  return (
    <>
      {/* Desktop Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b-2 border-slate-200 shadow-sm px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-black text-xl text-emerald-600">
            <span className="text-2xl">🚗</span>
            <span>תיאוריה B</span>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden md:flex items-center gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-emerald-100 text-emerald-800 border-2 border-emerald-400'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <Link
              href="/admin"
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                pathname === '/admin'
                  ? 'bg-amber-100 text-amber-900 border-2 border-amber-400'
                  : 'text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>ניהול מערכת</span>
            </Link>
          </nav>

          <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
            {userEmail && <span className="hidden sm:inline bg-slate-100 px-3 py-1.5 rounded-lg">{userEmail}</span>}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600 text-slate-700 font-bold transition-all shadow-sm"
              title="התנתק מהמערכת"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">התנתקות</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t-2 border-slate-200 px-1 py-2 flex justify-around items-center shadow-lg">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold transition-all ${
                isActive ? 'text-emerald-600 bg-emerald-50 scale-105' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <Link
          href="/admin"
          className={`flex flex-col items-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold transition-all ${
            pathname === '/admin' ? 'text-amber-800 bg-amber-100 scale-105' : 'text-amber-700 bg-amber-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>ניהול</span>
        </Link>

        <button
          onClick={handleLogout}
          className="flex flex-col items-center gap-1 px-2 py-1 rounded-xl text-[10px] font-bold text-rose-600 bg-rose-50"
        >
          <LogOut className="w-4 h-4" />
          <span>יציאה</span>
        </button>
      </nav>
    </>
  );
}
