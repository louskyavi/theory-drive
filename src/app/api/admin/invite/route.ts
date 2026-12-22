import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  try {
    const { email, role } = await request.json();
    if (!email) {
      return NextResponse.json({ success: false, error: 'Email is required' }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ success: false, error: 'Supabase service role credentials not configured' }, { status: 500 });
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // 1. Send official Supabase Auth invitation email
    const { data: inviteData, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/`,
    });

    if (inviteError) {
      console.error('Supabase invite error:', inviteError);
      return NextResponse.json({ success: false, error: inviteError.message }, { status: 400 });
    }

    // 2. Insert or upsert user row into public.users
    const userId = inviteData?.user?.id;
    const { error: dbError } = await supabaseAdmin.from('users').upsert({
      ...(userId ? { id: userId } : {}),
      email: email.toLowerCase(),
      role: role || 'student',
      status: 'invited',
    }, { onConflict: 'email' });

    if (dbError) {
      console.error('Database upsert error:', dbError);
      return NextResponse.json({ success: false, error: dbError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'User invited successfully' });
  } catch (err: any) {
    console.error('Invite API error:', err);
    return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 });
  }
}
