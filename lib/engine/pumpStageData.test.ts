// Spot checks of the stage formulas against Yagnik's
// SLEKA PUMP LENGTH & TUBE LENGTH_30.10.2026 Excel. Run: npx tsx lib/engine/pumpStageData.test.ts
import { pumpLength, calcPumpBox, hasStageWeight } from './pumpStageData';

// [series, stages, column (null = no column in the code), Excel pump length, Excel tube length]
const CASES: [string, number, string | null, number, number][] = [
  ['SK02', 10, null, 369, 469],     // SK02-03 4X4, 3 C.S.
  ['SK03', 40, '4X4', 1031, 1131],  // SK02-03 4X4, 4 C.S.
  ['SK03', 75, null, 1817, 1927],   // SK03 6X4 (past the 4X4 table, so 6X4 with no column)
  ['SK05', 10, null, 400, 500],
  ['SK05', 34, null, 1008, 1108],
  ['SK09', 25, null, 1474, 1574],   // 4X4
  ['SK09', 25, '6X4', 1490, 1600],
  ['SK12', 7, null, 704.5, 814.5],
  ['SK17', 7, '4X6', 694, 794],
  ['SK17', 7, '6X6', 704.5, 814.5],
  ['SK30', 13, null, 1529, 1639],
  ['SK46', 20, null, 2541, 2651],
  ['SK60', 28, null, 3445, 3555],
  ['SK77', 4, null, 959, 1079],
];

let failed = 0;
for (const [series, stages, column, pump, tube] of CASES) {
  const p = pumpLength(series, stages, column);
  const L = calcPumpBox(series, stages, column)?.L;
  const ok = p === pump && L === Math.round(tube);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${series} ${stages} stg ${column ?? ''}`.padEnd(26) +
    `pump ${p} (Excel ${pump})  box ${L} (Excel tube ${tube})`);
}
// Net weight from the REV01.2026.11.13 Excel's TOTAL WEIGHT column (SK02-03 and
// SK05 tabs), gross = net + 1 kg packing. null: no weight in the Excel, entered by hand.
// [label, series, stages, column, Excel total weight]
const WEIGHT_CASES: [string, string, number, string | null, number | null][] = [
  // Bangladesh order, plan #122
  ['SK05-17-NK4X4-30NC', 'SK05', 17, '4X4', 7.786],
  ['SK02-18-NK4X4-30NC', 'SK02', 18, '4X4', 7.424],
  ['SK05-21-NK4X4-30NC', 'SK05', 21, '4X4', 9.178],
  ['SK02-23-NK4X4-30NC', 'SK02', 23, '4X4', 9.859],
  ['SK02 first row',     'SK02', 3,  null,  3.419],
  ['SK02 last row',      'SK02', 33, null,  15.279],
  ['SK03 (SK02-03 tab)', 'SK03', 20, '4X4', 8.508],
  ['SK05 4 C.S.',        'SK05', 34, null,  12.516],
  ['SK05 last row',      'SK05', 60, '4X4', 21.564],
  ['SK02 4 C.S.',        'SK02', 40, null,  null],
  ['SK05 6X4',           'SK05', 65, '6X4', null],
  ['SK05 6X4 at 60',     'SK05', 60, '6X4', null],
  ['SK02 below table',   'SK02', 2,  null,  null],
];
for (const [label, series, stages, column, total] of WEIGHT_CASES) {
  const box = calcPumpBox(series, stages, column);
  const gross = total === null ? null : Math.round((total + 1) * 1000) / 1000;
  const ok = box?.netKg === total && box?.grossKg === gross && hasStageWeight(series, stages, column) === (total !== null);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`.padEnd(30) + `net ${box?.netKg} gross ${box?.grossKg} (Excel ${total})`);
}

const total = CASES.length + WEIGHT_CASES.length;
console.log(`\n${total - failed}/${total} passed`);
if (failed > 0) process.exit(1);
