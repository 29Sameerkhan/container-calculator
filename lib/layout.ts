import { CONTAINERS } from '@/lib/constants';
import {
  applyPositions, floorLayout, liveContainerCount, validateLayout, withStackFields, withStackWarnings,
} from '@/lib/engine/floorPlan';
import { PalletPositions, ShipmentResult } from '@/lib/types';

// Shared by the calculator (dashboard) and the editable share link (/plan/[token]),
// and by the server when the share link saves a layout.

// The result as it should be stored: hand-moved floor positions and hand-made
// stacks written into placed (and the pallets' stack fields), so history, the
// share link and the PDF all draw the edited layout. Stacks over a weight or
// height limit add their warnings to the result's list.
export function withLayout(result: ShipmentResult, positions: PalletPositions): ShipmentResult {
  if (Object.keys(positions).length === 0) return result;
  const layout = floorLayout(result.pallets, result.containerRecommendation, result.placed);
  if (!layout) return result;
  const placed = applyPositions(layout.placed, positions, layout.containerLength);
  return {
    ...liveResult(result, positions),
    pallets: withStackFields(result.pallets, placed),
    placed,
    manualLayout: true,
  };
}

// The result as the floor stands now, for the summary card: the current floor's
// stack warnings and, for a split shipment, the container count (1 once every
// pallet has been fitted inside the container by hand)
export function liveResult(result: ShipmentResult, positions: PalletPositions): ShipmentResult {
  const layout = floorLayout(result.pallets, result.containerRecommendation, result.placed);
  if (!layout) return result;
  const placed = applyPositions(layout.placed, positions, layout.containerLength);
  const warnings = withStackWarnings(result.warnings, placed);
  if (!layout.split) return { ...result, warnings };
  const containersNeeded = liveContainerCount(placed, result.containersNeeded, CONTAINERS.FCL_40FT.maxPayloadKg);
  if (containersNeeded !== 1) return { ...result, warnings, containersNeeded };
  return {
    ...result,
    containersNeeded,
    warnings: [
      ...warnings.filter(w => !SPLIT_WARNING_RE.test(w)),
      'All pallets fitted into 1 × 40ft container by hand (the auto layout split them) — verify with Mahendra before loading.',
    ],
  };
}

// The engine's "Requires ~N × 40ft FCL" warning, stale once the load fits one container
const SPLIT_WARNING_RE = /^Requires ~\d+ × 40ft FCL/;

// Floor plan errors for a layout (overlaps, off the floor, over the weight cap);
// errors block saving it
export function layoutErrors(result: ShipmentResult, positions: PalletPositions, maxPalletGrossKg: number) {
  const layout = floorLayout(result.pallets, result.containerRecommendation, result.placed);
  if (!layout) return [];
  const placedNow = applyPositions(layout.placed, positions, layout.containerLength);
  return validateLayout(placedNow, layout.containerLength, maxPalletGrossKg, positions, layout.split)
    .filter(i => i.severity === 'error');
}
