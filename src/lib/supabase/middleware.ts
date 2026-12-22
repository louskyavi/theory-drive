import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('your-supabase-project')) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: any[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }: { name: string; value: string; options: any }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const url = request.nextUrl.clone();
  const pathname = url.pathname;

  const publicPaths = ['/login', '/pending', '/blocked', '/auth/callback', '/_next', '/api', '/favicon.ico'];
  if (publicPaths.some((path) => pathname.startsWith(path))) {
    return supabaseResponse;
  }

  if (!user) {
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  const email = user.email?.toLowerCase();
  const initAdminEmail = process.env.INITIAL_ADMIN_EMAIL?.toLowerCase();
  const isAdmin = email && initAdminEmail && email === initAdminEmail;

  // Lookup profile by email case-insensitively
  let profile = null;
  if (email) {
    const { data } = await supabase
      .from('users')
      .select('*')
      .ilike('email', email)
      .single();
    profile = data;
  }

  if (isAdmin) {
    if (!profile || profile.role !== 'admin' || profile.status !== 'active') {
      await supabase.from('users').upsert({
        id: user.id,
        email: user.email!,
        role: 'admin',
        status: 'active',
        last_active_at: new Date().toISOString(),
      }, { onConflict: 'email' });
    }
  } else if (profile) {
    if (profile.status === 'invited') {
      await supabase
        .from('users')
        .update({ status: 'active', id: user.id, last_active_at: new Date().toISOString() })
        .ilike('email', email!);
      profile.status = 'active';
    }

    if (profile.status === 'pending') {
      url.pathname = '/pending';
      return NextResponse.redirect(url);
    }

    if (profile.status === 'deactivated') {
      url.pathname = '/blocked';
      return NextResponse.redirect(url);
    }

    if (pathname.startsWith('/admin') && profile.role !== 'admin') {
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  } else {
    // If no profile exists yet, create as pending
    if (email) {
      await supabase.from('users').insert({
        id: user.id,
        email: user.email!,
        role: 'student',
        status: 'pending',
      });
    }
    if (!pathname.startsWith('/pending') && !pathname.startsWith('/login')) {
      url.pathname = '/pending';
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
