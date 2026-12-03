import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { calculations } from '@/lib/db/schema';
import { isShareToken } from '@/lib/db/shareToken';
import { planVersion } from '@/lib/db/planVersion';
import { DEFAULT_PRESET, PRESET_CONFIGS } from '@/lib/constants';
import { layoutErrors, withLayout } from '@/lib/layout';
import { PalletPositions, ShipmentResult } from '@/lib/types';

// Saves a floor layout edited on the share link (/plan/[token]), e.g. by the
// packing team. Only the hand-set positions are sent: the stored result is
// rebuilt from them here, so the link can move pallets but can't rewrite the
// order, weights or anything else in the plan.
const BodySchema = z.object({
  version: z.string().min(1),
  positions: z.record(
    z.string().max(64),
    z.object({
      x: z.number().finite(),
      y: z.number().finite(),
      stackedOn: z.string().max(64).optional(),
      unstacked: z.boolean().optional(),
    }),
  ),
});

export async function PUT(req: NextRequest, { params }: { params: { token: string } }) {
  if (!isShareToken(params.token)) {
    return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
  }
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  }
  const { version, positions } = parsed.data as { version: string; positions: PalletPositions };

  try {
    const [row] = await db
      .select({ id: calculations.id, resultJson: calculations.resultJson })
      .from(calculations)
      .where(eq(calculations.shareToken, params.token))
      .limit(1);
    if (!row) return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
    if (planVersion(row.resultJson) !== version) {
      return NextResponse.json(
        { error: 'This plan was changed by someone else since you opened it. Reload the page and make your changes again.' },
        { status: 409 },
      );
    }

    const saved: ShipmentResult = JSON.parse(row.resultJson);
    const maxPalletGrossKg = PRESET_CONFIGS[saved.preset ?? DEFAULT_PRESET].maxPalletGrossKg;
    const errors = layoutErrors(saved, positions, maxPalletGrossKg);
    if (errors.length > 0) {
      return NextResponse.json({ error: `Fix the floor plan first: ${errors[0].message}` }, { status: 400 });
    }

    const resultJson = JSON.stringify(withLayout(saved, positions));
    // Conditional on the result still being the one checked above
    const [updated] = await db
      .update(calculations)
      .set({ resultJson })
      .where(and(eq(calculations.id, row.id), eq(calculations.resultJson, row.resultJson)))
      .returning({ id: calculations.id });
    if (!updated) {
      return NextResponse.json(
        { error: 'This plan was changed by someone else while saving. Reload the page and try again.' },
        { status: 409 },
      );
    }
    return NextResponse.json({ success: true, version: planVersion(resultJson) });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: 'Save failed', message }, { status: 500 });
  }
}
