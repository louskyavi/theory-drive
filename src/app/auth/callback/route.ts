import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/';

  if (code) {
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet: any[]) {
            try {
              cookiesToSet.forEach(({ name, value, options }: { name: string; value: string; options: any }) =>
                cookieStore.set(name, value, options)
              );
            } catch {}
          },
        },
      }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data?.user) {
      const user = data.user;
      const email = user.email?.toLowerCase();
      const initAdminEmail = process.env.INITIAL_ADMIN_EMAIL?.toLowerCase();
      const isAdmin = email && initAdminEmail && email === initAdminEmail;

      if (email) {
        const { data: existingProfile } = await supabase
          .from('users')
          .select('*')
          .ilike('email', email)
          .single();

        if (isAdmin) {
          await supabase.from('users').upsert({
            id: user.id,
            email: user.email!,
            role: 'admin',
            status: 'active',
            last_active_at: new Date().toISOString(),
          }, { onConflict: 'email' });
        } else if (existingProfile) {
          const newStatus = existingProfile.status === 'invited' || existingProfile.status === 'pending' ? 'active' : existingProfile.status;
          await supabase
            .from('users')
            .update({
              id: user.id,
              status: newStatus,
              last_active_at: new Date().toISOString(),
            })
            .ilike('email', email);
        } else {
          await supabase.from('users').insert({
            id: user.id,
            email: user.email!,
            role: 'student',
            status: 'pending',
          });
        }
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_code_error`);
}
