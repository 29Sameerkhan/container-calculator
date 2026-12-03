import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { calculations } from '@/lib/db/schema';
import { isShareToken } from '@/lib/db/shareToken';
import { saveLayout } from '@/lib/db/saveLayout';

// Saves a floor layout edited on the share link (/plan/[token]), e.g. by the packing team
export async function PUT(req: NextRequest, { params }: { params: { token: string } }) {
  if (!isShareToken(params.token)) {
    return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
  }
  try {
    const body = await req.json().catch(() => null);
    const out = await saveLayout(eq(calculations.shareToken, params.token), body);
    return NextResponse.json(out.body, { status: out.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: 'Save failed', message }, { status: 500 });
  }
}
