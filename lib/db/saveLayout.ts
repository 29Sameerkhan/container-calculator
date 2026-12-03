import { and, eq, SQL } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { calculations } from '@/lib/db/schema';
import { planVersion } from '@/lib/db/planVersion';
import { DEFAULT_PRESET, PRESET_CONFIGS } from '@/lib/constants';
import { layoutErrors, withLayout } from '@/lib/layout';
import { PalletPositions, ShipmentResult } from '@/lib/types';

// Saves a floor layout edited on a saved plan (the history page or the share
// link). Only the hand-set positions come from the browser: the stored result is
// rebuilt from them here, so a layout save can move pallets but can't rewrite
// the order, weights or anything else in the plan.
export const LayoutBodySchema = z.object({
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

const STALE = 'This plan was changed by someone else since you opened it. Reload the page and make your changes again.';

export async function saveLayout(
  where: SQL,
  body: unknown,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const parsed = LayoutBodySchema.safeParse(body);
  if (!parsed.success) return { status: 400, body: { error: 'Invalid input' } };
  const { version, positions } = parsed.data as { version: string; positions: PalletPositions };

  const [row] = await db
    .select({ id: calculations.id, resultJson: calculations.resultJson })
    .from(calculations)
    .where(where)
    .limit(1);
  if (!row) return { status: 404, body: { error: 'Plan not found' } };
  if (planVersion(row.resultJson) !== version) return { status: 409, body: { error: STALE } };

  const saved: ShipmentResult = JSON.parse(row.resultJson);
  const maxPalletGrossKg = PRESET_CONFIGS[saved.preset ?? DEFAULT_PRESET].maxPalletGrossKg;
  const errors = layoutErrors(saved, positions, maxPalletGrossKg);
  if (errors.length > 0) {
    return { status: 400, body: { error: `Fix the floor plan first: ${errors[0].message}` } };
  }

  const result = withLayout(saved, positions);
  const resultJson = JSON.stringify(result);
  // Conditional on the result still being the one checked above
  const [updated] = await db
    .update(calculations)
    .set({ resultJson })
    .where(and(eq(calculations.id, row.id), eq(calculations.resultJson, row.resultJson)))
    .returning({ id: calculations.id });
  if (!updated) return { status: 409, body: { error: STALE } };
  return { status: 200, body: { success: true, version: planVersion(resultJson), result } };
}
