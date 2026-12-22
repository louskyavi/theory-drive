import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'תיאוריה B - הכנה למבחן תיאוריה לרכב פרטי',
  description: 'אפליקציית תרגול תיאוריה מתקדמת לרכב פרטי (דרגה B) בישראל',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;900&family=Rubik:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-slate-50 text-slate-900 min-h-screen pb-16 md:pb-0 font-heebo antialiased">
        <Navbar />
        <main className="max-w-5xl mx-auto p-4 sm:p-6">{children}</main>
      </body>
    </html>
  );
}
