// Stage-based box size and net weight for pump families whose tube box grows
// with the number of stages. Lengths in mm, weights in kg.
//
// Lengths come from Yagnik's SLEKA PUMP LENGTH & TUBE LENGTH_30.10.2026 Excel:
// each table is pumpLength = base + perStage × stages, and the tube (the box)
// is pumpLength + tubeOffset. A series can have several tables, one per pump
// column (the NKaXb part of the item code, e.g. NK6X6) and stage range.

interface LengthTable {
  column: string;         // pump column from the item code, e.g. '4X4'
  fromStage: number;      // stage range of the Excel table
  toStage: number;
  base: number;           // pump length at 0 stages (the Excel formula's constant)
  perStage: number;
  tubeOffset: number;     // tube (box) length beyond the pump
}

interface WeightData {
  basePumpWt: number;     // 1-stage pump weight
  wtPerStage: number;
  baseTubeWt: number;     // 1-stage tube weight
  tubeWtPerStage: number;
  packingKg: number;      // box packing added to net for gross weight
}

// Per-stage weights for series whose weight doesn't follow a straight line
// (SK02's pump weight jumps at 20 stages, then alternates), so they are listed
// row by row instead of as a formula
interface StageWeightTable {
  column: string;         // pump column the Excel's weights are for
  totalKg: Readonly<Record<number, number>>; // stages → pump + tube weight per unit
  packingKg: number;      // box packing added to net for gross weight
}

interface SeriesData {
  // The first table for the stage count is used when the code names no column
  // (or one this series doesn't have)
  lengths: LengthTable[];
  tubeMm: number;         // square tube cross-section (box W = H)
  weight: WeightData | null; // null: no weight formula, see weightTable
  weightTable?: StageWeightTable; // stages outside it have no weight: entered by hand
}

// TOTAL WEIGHT (pump + tube, kg per unit) by stage count, from Yagnik's
// SLEKA PUMP LENGTH & TUBE LENGTH_REV01.2026.11.13 Excel, 4X4 column only:
// tab SK02-03 has weights for 3 C.S. (3–33 stages); its 4 C.S. and 6X4 tables
// have none. Tab SK05 has 3 C.S. and 4 C.S. (3–60); its 6X4 table has none.
// SK05 34 stages weighs less than 33 in the Excel (the 4 C.S. pump weight
// restarts lower); kept as given (to confirm with Yagnik)
export const PUMP_TOTAL_WEIGHT_KG: Record<'SK02' | 'SK05', Readonly<Record<number, number>>> = {
  SK02: {
    3: 3.419, 4: 3.686, 5: 3.953, 6: 4.22, 7: 4.487, 8: 4.754, 9: 5.021, 10: 5.288,
    11: 5.555, 12: 5.822, 13: 6.089, 14: 6.356, 15: 6.623, 16: 6.89, 17: 7.157, 18: 7.424,
    19: 7.691, 20: 8.508, 21: 8.775, 22: 9.592, 23: 9.859, 24: 10.676, 25: 10.943, 26: 11.76,
    27: 12.027, 28: 12.844, 29: 13.111, 30: 13.928, 31: 14.195, 32: 15.012, 33: 15.279,
  },
  SK05: {
    3: 2.914, 4: 3.262, 5: 3.61, 6: 3.958, 7: 4.306, 8: 4.654, 9: 5.002, 10: 5.35,
    11: 5.698, 12: 6.046, 13: 6.394, 14: 6.742, 15: 7.09, 16: 7.438, 17: 7.786, 18: 8.134,
    19: 8.482, 20: 8.83, 21: 9.178, 22: 9.526, 23: 9.874, 24: 10.222, 25: 10.57, 26: 10.918,
    27: 11.266, 28: 11.614, 29: 11.962, 30: 12.31, 31: 12.658, 32: 13.006, 33: 13.354, 34: 12.516,
    35: 12.864, 36: 13.212, 37: 13.56, 38: 13.908, 39: 14.256, 40: 14.604, 41: 14.952, 42: 15.3,
    43: 15.648, 44: 15.996, 45: 16.344, 46: 16.692, 47: 17.04, 48: 17.388, 49: 17.736, 50: 18.084,
    51: 18.432, 52: 18.78, 53: 19.128, 54: 19.476, 55: 19.824, 56: 20.172, 57: 20.52, 58: 20.868,
    59: 21.216, 60: 21.564,
  },
};

const PUMP_STAGE_DATA: Record<string, SeriesData> = {
  // Tab SK02-03. 3 C.S. up to 33 stages, 4 C.S. from 34; SK03 also comes in a 6X4 column from 60.
  // Tube size not in the Excel: 100 mm assumed, as for SK09's 4X4 tube (to confirm with Yagnik)
  SK02: {
    lengths: [
      { column: '4X4', fromStage: 1,  toStage: 33, base: 159, perStage: 21, tubeOffset: 100 },
      { column: '4X4', fromStage: 34, toStage: 60, base: 191, perStage: 21, tubeOffset: 100 },
    ],
    tubeMm: 100,
    weight: null,
    weightTable: { column: '4X4', totalKg: PUMP_TOTAL_WEIGHT_KG.SK02, packingKg: 1.0 },
  },
  // Same tab as SK02, so the same weights
  SK03: {
    lengths: [
      { column: '4X4', fromStage: 1,  toStage: 33, base: 159, perStage: 21, tubeOffset: 100 },
      { column: '4X4', fromStage: 34, toStage: 60, base: 191, perStage: 21, tubeOffset: 100 },
      { column: '6X4', fromStage: 60, toStage: 90, base: 242, perStage: 21, tubeOffset: 110 },
    ],
    tubeMm: 100,
    weight: null,
    weightTable: { column: '4X4', totalKg: PUMP_TOTAL_WEIGHT_KG.SK02, packingKg: 1.0 },
  },
  // Tab SK05. Same layout as SK02-03. The 6X4 table's tube is pump + 90 in the Excel, and its
  // 60-stage row uses base 211 while 65–85 use 242; 242 is used here (to confirm with Yagnik)
  SK05: {
    lengths: [
      { column: '4X4', fromStage: 1,  toStage: 33, base: 160, perStage: 24, tubeOffset: 100 },
      { column: '4X4', fromStage: 34, toStage: 60, base: 192, perStage: 24, tubeOffset: 100 },
      { column: '6X4', fromStage: 60, toStage: 85, base: 242, perStage: 24, tubeOffset: 90 },
    ],
    tubeMm: 100,
    weight: null,
    weightTable: { column: '4X4', totalKg: PUMP_TOTAL_WEIGHT_KG.SK05, packingKg: 1.0 },
  },
  SK09: {
    lengths: [
      { column: '4X4', fromStage: 1, toStage: 60, base: 224, perStage: 50, tubeOffset: 100 },
      { column: '6X4', fromStage: 1, toStage: 60, base: 240, perStage: 50, tubeOffset: 110 },
    ],
    tubeMm: 100,
    weight: { basePumpWt: 1.896, wtPerStage: 0.4760, baseTubeWt: 0.6814, tubeWtPerStage: 0.0850, packingKg: 1.0 },
  },
  // Tab SK12-14_6X6BC (SK13 and SK14 use it too)
  SK12: {
    lengths: [{ column: '6X6', fromStage: 1, toStage: 75, base: 281, perStage: 60.5, tubeOffset: 110 }],
    tubeMm: 152,
    weight: { basePumpWt: 7.079, wtPerStage: 0.9790, baseTubeWt: 1.7395, tubeWtPerStage: 0.1815, packingKg: 1.0 },
  },
  // Tabs SK17_6X6BC (1–75 stages) and SK17_4X6BC (1–20)
  SK17: {
    lengths: [
      { column: '6X6', fromStage: 1, toStage: 75, base: 281,   perStage: 60.5, tubeOffset: 110 },
      { column: '4X6', fromStage: 1, toStage: 20, base: 270.5, perStage: 60.5, tubeOffset: 100 },
    ],
    tubeMm: 152,
    weight: { basePumpWt: 7.089, wtPerStage: 0.9890, baseTubeWt: 1.7395, tubeWtPerStage: 0.1815, packingKg: 1.0 },
  },
  SK30: {
    lengths: [{ column: '6X6', fromStage: 1, toStage: 54, base: 281, perStage: 96, tubeOffset: 110 }],
    tubeMm: 152,
    weight: { basePumpWt: 8.10, wtPerStage: 1.8500, baseTubeWt: 1.846, tubeWtPerStage: 0.2880, packingKg: 1.0 },
  },
  SK46: {
    lengths: [{ column: '6X6', fromStage: 1, toStage: 34, base: 281, perStage: 113, tubeOffset: 110 }],
    tubeMm: 152,
    weight: { basePumpWt: 8.5775, wtPerStage: 1.7775, baseTubeWt: 1.918, tubeWtPerStage: 0.3390, packingKg: 1.0 },
  },
  SK60: {
    lengths: [{ column: '6X6', fromStage: 1, toStage: 28, base: 281, perStage: 113, tubeOffset: 110 }],
    tubeMm: 152,
    weight: { basePumpWt: 8.5225, wtPerStage: 1.7225, baseTubeWt: 1.918, tubeWtPerStage: 0.3390, packingKg: 1.0 },
  },
  // Tab SK77-6X8BC, 8" tube. Weight is the earlier SK77 sheet's total (pump + tube)
  // weight per stage: 24.635 kg at 1 stage, +15.7728 kg per stage
  SK77: {
    lengths: [{ column: '6X8', fromStage: 1, toStage: 28, base: 447, perStage: 128, tubeOffset: 120 }],
    tubeMm: 203,
    weight: { basePumpWt: 24.635, wtPerStage: 141.955 / 9, baseTubeWt: 0, tubeWtPerStage: 0, packingKg: 1.0 },
  },
};

// 8X6 column rows from the Excel (tab V6-8X6, plus the rows tagged 8X6 in the
// SK30/SK46/SK60 tabs). Not used yet: they apply to the 8" motor variant, and
// are kept here to switch on when the 8SK motor data arrives.
// Key: `${series}-${stages}`, values in mm as in the Excel.
export const SK_8X6_EXCEPTIONS: Record<string, { pumpLen: number; tubeLen: number }> = {
  'SK17-23': { pumpLen: 1728,   tubeLen: 1828 },
  'SK17-24': { pumpLen: 1788.5, tubeLen: 1888.5 },
  'SK17-27': { pumpLen: 1970,   tubeLen: 2070 },
  'SK30-3':  { pumpLen: 624.5,  tubeLen: 724.5 },
  'SK30-17': { pumpLen: 1968.5, tubeLen: 2068.5 },
  'SK30-26': { pumpLen: 2832.5, tubeLen: 2932.5 },
  'SK30-49': { pumpLen: 5040.5, tubeLen: 5140.5 },
  // SK30 54 stages appears twice: 5520.5 (+100 tube) in V6-8X6, 5518 (+110 tube) in the SK30 tab
  'SK30-54': { pumpLen: 5518,   tubeLen: 5628 },
  'SK46-3':  { pumpLen: 680,    tubeLen: 780 },
  'SK46-16': { pumpLen: 2149,   tubeLen: 2249 },
  'SK46-22': { pumpLen: 2827,   tubeLen: 2927 },
  'SK46-37': { pumpLen: 4521,   tubeLen: 4631 },
  'SK60-17': { pumpLen: 2262,   tubeLen: 2362 },
  'SK60-18': { pumpLen: 2375,   tubeLen: 2475 },
  'SK60-30': { pumpLen: 3731,   tubeLen: 3841 },
};

export const MIN_STAGES = 1;
// The longest tables run to 90 stages (SK03 6X4); boxes this long get a long
// pallet, and the engine warns when one passes the pallet length limit
export const MAX_STAGES = 90;

// Stage series for a pallet family, or null if its box is entered manually.
// SK09 is split into size families (SK09-large/-medium/-small) that share one series;
// SK60B uses the SK60 formula (confirmed by Yagnik); SK95 is the same pump as SK77;
// SK13 and SK14 use the SK12 formula (Excel tab SK12-14_6X6BC).
export function stageSeriesFor(family: string): string | null {
  if (family in PUMP_STAGE_DATA) return family;
  if (family.startsWith('SK09-')) return 'SK09';
  if (family === 'SK60B') return 'SK60';
  if (family === 'SK95') return 'SK77';
  if (family === 'SK13') return 'SK12';
  if (family === 'SK14') return 'SK12';
  return null;
}

// True when the series has weight data, so gross weight is filled from the
// formula. A series with a stage table (SK02, SK03, SK05) only has it for some
// stage counts and columns: pass them to check those; without them it's true
// if any are covered.
export function hasStageWeight(series: string, stages?: number, column: string | null = null): boolean {
  const s = PUMP_STAGE_DATA[series];
  if (!s) return false;
  if (s.weight) return true;
  if (!s.weightTable) return false;
  return stages === undefined || stageWeight(s, stages, column) !== null;
}

// Net and gross kg per unit for a stage count, or null when there is no data for it
function stageWeight(s: SeriesData, stages: number, column: string | null): { netKg: number; grossKg: number } | null {
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const w = s.weight;
  if (w) {
    const netKg = round(w.basePumpWt + (stages - 1) * w.wtPerStage + w.baseTubeWt + (stages - 1) * w.tubeWtPerStage);
    return { netKg, grossKg: round(netKg + w.packingKg) };
  }
  const table = s.weightTable;
  // The table's weights are for one column's pump: none for the box from another table
  if (!table || lengthTableFor(s, stages, column).column !== table.column) return null;
  const netKg = table.totalKg[stages];
  return netKg === undefined ? null : { netKg, grossKg: round(netKg + table.packingKg) };
}

export function isValidStages(stages: number | undefined): stages is number {
  return Number.isInteger(stages) && stages! >= MIN_STAGES && stages! <= MAX_STAGES;
}

// Pump column from an item code, e.g. SK17-07-NK6X6-25BC → '6X6'
export function pumpColumnFromCode(code: string): string | null {
  const m = code.toUpperCase().match(/NK(\d+)X(\d+)/);
  return m ? `${m[1]}X${m[2]}` : null;
}

// The length table for a stage count. When the code names a column this series
// has, that column's table is used (extended past its last stage if needed);
// otherwise the first listed table whose stage range covers the count, else the
// nearest table below it.
function lengthTableFor(s: SeriesData, stages: number, column: string | null): LengthTable {
  const inColumn = s.lengths.filter(t => t.column === column);
  const tables = inColumn.length > 0 ? inColumn : s.lengths;
  return tables.find(t => stages >= t.fromStage && stages <= t.toStage)
    ?? tables.filter(t => t.fromStage <= stages).pop()
    ?? tables[0];
}

// Pump length (mm, unrounded as in the Excel) — exported for the formula checks
export function pumpLength(series: string, stages: number, column: string | null = null): number | null {
  const s = PUMP_STAGE_DATA[series];
  if (!s) return null;
  const t = lengthTableFor(s, stages, column);
  return t.base + t.perStage * stages;
}

// Box for a stage count. netKg/grossKg are null when there is no weight data for it yet.
export function calcPumpBox(series: string, stages: number, column: string | null = null) {
  const s = PUMP_STAGE_DATA[series];
  if (!s) return null;
  const t = lengthTableFor(s, stages, column);
  const tubeLen = t.base + t.perStage * stages + t.tubeOffset;
  const weight = stageWeight(s, stages, column);
  return {
    L: Math.round(tubeLen),
    W: s.tubeMm,
    H: s.tubeMm,
    netKg: weight?.netKg ?? null,
    grossKg: weight?.grossKg ?? null,
  };
}
