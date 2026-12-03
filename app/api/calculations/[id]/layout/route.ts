import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { calculations } from '@/lib/db/schema';
import { saveLayout } from '@/lib/db/saveLayout';

// Saves a floor layout edited on the history page (/history/[id])
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  }
  try {
    const body = await req.json().catch(() => null);
    const out = await saveLayout(eq(calculations.id, id), body);
    return NextResponse.json(out.body, { status: out.status });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: 'Save failed', message }, { status: 500 });
  }
}
