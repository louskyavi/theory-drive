import { NextResponse } from 'next/server';
import { runSyncProcess } from '../../../../../scripts/sync-questions';

export async function POST() {
  try {
    await runSyncProcess();
    return NextResponse.json({ success: true, message: 'Sync completed successfully' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
