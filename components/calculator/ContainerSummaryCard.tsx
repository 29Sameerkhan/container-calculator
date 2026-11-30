'use client';

import { ShipmentResult } from '@/lib/types';
import { CONTAINERS, LCL_SUGGEST_BELOW_KG, PRESET_LABELS } from '@/lib/constants';
import { palletCountLabel } from '@/lib/format';
import { stackWarningKind } from '@/lib/engine/floorPlan';

interface Props {
  result: ShipmentResult;
  customerName: string;
  orderRef: string;
}

const CONTAINER_LABELS: Record<ShipmentResult['containerRecommendation'], { label: string; color: string; bg: string }> = {
  LCL: { label: 'LCL', color: 'text-yellow-800', bg: 'bg-yellow-100 border-yellow-200' },
  FCL_20FT: { label: '20ft FCL', color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
  FCL_40FT: { label: '40ft FCL', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
  MULTI_CONTAINER: { label: 'Multiple Containers', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
};

export default function ContainerSummaryCard({ result, customerName, orderRef }: Props) {
  const rec = CONTAINER_LABELS[result.containerRecommendation];
  const isMulti = result.containerRecommendation === 'MULTI_CONTAINER';
  // A split shipment whose pallets were all fitted into one container by hand
  const fittedToOne = isMulti && result.containersNeeded === 1;
  const label = fittedToOne
    ? '1 × 40ft Container'
    : isMulti ? `~${result.containersNeeded ?? '?'} × 40ft Containers` : rec.label;
  // Results saved before containerLoads existed have no split to show; once
  // fitted into one container the engine's split no longer applies
  const loads = isMulti && !fittedToOne ? result.containerLoads ?? [] : [];
  const container = result.containerRecommendation === 'FCL_20FT'
    ? CONTAINERS.FCL_20FT
    : CONTAINERS.FCL_40FT;

  // Utilisation only makes sense against a single full container
  const isFcl = result.containerRecommendation === 'FCL_20FT' || result.containerRecommendation === 'FCL_40FT' || fittedToOne;
  const cbmUtil = isFcl
    ? ((result.totalCBM / container.maxCBM) * 100).toFixed(1)
    : null;
  const wtUtil = isFcl
    ? ((result.totalGrossKg / container.maxPayloadKg) * 100).toFixed(1)
    : null;
  // A light load may be cheaper as LCL than a full container; the full breakdown still shows
  const suggestLcl = result.containerRecommendation !== 'LCL' && result.totalGrossKg < LCL_SUGGEST_BELOW_KG;

  return (
    <div className={`rounded-xl border-2 p-6 ${fittedToOne ? CONTAINER_LABELS.FCL_40FT.bg : rec.bg}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">Recommendation</p>
          <p className={`text-3xl font-bold ${fittedToOne ? CONTAINER_LABELS.FCL_40FT.color : rec.color}`}>{label}</p>
          {/* Results saved before presets existed were packed with the Standard rules */}
          <p className="mt-1 inline-block rounded-md border border-gray-300 bg-white/70 px-2 py-0.5 text-xs font-medium text-gray-600">
            Rules: {PRESET_LABELS[result.preset ?? 'standard']}
            {result.manualLayout && ' · floor layout adjusted by hand'}
          </p>
          {customerName && (
            <p className="text-sm text-gray-600 mt-1">{customerName}{orderRef ? ` · ${orderRef}` : ''}</p>
          )}
        </div>
        <div className="text-right">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-xs text-gray-500 mb-0.5">Total CBM</p>
              <p className="text-2xl font-semibold text-gray-800">{result.totalCBM}</p>
              {cbmUtil && <p className="text-xs text-gray-500">{cbmUtil}% utilised</p>}
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-0.5">Total Gross</p>
              <p className="text-2xl font-semibold text-gray-800">{result.totalGrossKg.toLocaleString()} kg</p>
              {wtUtil && <p className="text-xs text-gray-500">{wtUtil}% of payload</p>}
            </div>
          </div>
        </div>
      </div>

      {suggestLcl && (
        <p className="mt-4 rounded-lg border border-yellow-300 bg-yellow-50 px-3 py-2 text-sm text-yellow-900">
          💡 Total gross weight is under {LCL_SUGGEST_BELOW_KG.toLocaleString()} kg — consider LCL shipment instead
          of booking a full {isMulti ? 'container' : `${rec.label.replace(' FCL', '')} container`}.
        </p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t border-current/10">
        <div>
          <p className="text-xs text-gray-500">Total Pallets</p>
          <p className="text-lg font-semibold text-gray-800">
            {result.pallets.some(p => p.kind) ? palletCountLabel(result.pallets) : result.pallets.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Net Weight</p>
          <p className="text-lg font-semibold text-gray-800">
            {result.pallets.reduce((s, p) => s + p.netWeightKg, 0).toLocaleString()} kg
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Wood Weight</p>
          <p className="text-lg font-semibold text-gray-800">
            {result.pallets.reduce((s, p) => s + p.woodWeightKg, 0)} kg
          </p>
        </div>
      </div>

      {/* Pallets in each container, as loaded by the engine — only for MULTI_CONTAINER */}
      {loads.length > 0 && (
        <div className="mt-4 rounded-xl overflow-hidden border border-blue-100 bg-white">
          <p className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white" style={{ background: '#1E4D8C' }}>
            Pallets by Container
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="uppercase tracking-wide border-b border-blue-100" style={{ color: '#1E4D8C', background: '#f0f4ff' }}>
                  <th className="text-left px-4 py-2 font-semibold">Container</th>
                  <th className="text-left px-4 py-2 font-semibold">Pallets</th>
                  <th className="text-right px-4 py-2 font-semibold">CBM</th>
                  <th className="text-right px-4 py-2 font-semibold">Gross KG</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {loads.map((load, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 font-semibold whitespace-nowrap" style={{ color: '#1E4D8C' }}>Container {i + 1}</td>
                    <td className="px-4 py-2 font-mono text-gray-700">{load.palletIds.join(', ')}</td>
                    <td className="px-4 py-2 text-right font-mono">{load.cbm}</td>
                    <td className="px-4 py-2 text-right">{load.grossKg.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Per-order split — only for consolidated shipments. Results saved before
          perCustomer existed have no such field, hence the fallback. */}
      {(result.perCustomer ?? []).length > 1 && (
        <div className="mt-4 rounded-xl overflow-hidden border border-blue-100 bg-white">
          <p
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white"
            style={{ background: 'linear-gradient(90deg, #1E4D8C 0%, #1a3f74 100%)' }}
          >
            Per Customer Breakdown
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="uppercase tracking-wide border-b border-blue-100" style={{ color: '#1E4D8C', background: '#f0f4ff' }}>
                  <th className="text-left px-4 py-2 font-semibold">Customer</th>
                  <th className="text-left px-4 py-2 font-semibold">Order Ref</th>
                  <th className="text-right px-4 py-2 font-semibold">CBM</th>
                  <th className="text-right px-4 py-2 font-semibold">Gross KG</th>
                  <th className="text-right px-4 py-2 font-semibold">Pallets</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {(result.perCustomer ?? []).map((c, i) => (
                  <tr key={`${c.customerName}-${c.orderRef}-${i}`}>
                    <td className="px-4 py-2 font-medium text-gray-800">
                      {c.customerName || <span className="text-gray-400 italic">—</span>}
                    </td>
                    <td className="px-4 py-2 text-gray-600">
                      {c.orderRef || <span className="text-gray-400 italic">—</span>}
                    </td>
                    <td className="px-4 py-2 text-right font-mono">{c.totalCBM}</td>
                    <td className="px-4 py-2 text-right">{c.totalGrossKg.toLocaleString()}</td>
                    <td className="px-4 py-2 text-right font-semibold" style={{ color: '#1E4D8C' }}>{c.palletCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result.warnings.length > 0 && (
        <div className="mt-4 space-y-1.5">
          {result.warnings.map((w, i) => {
            // Stack warnings: orange for an overload, red outline for a stack taller than the container
            const kind = stackWarningKind(w);
            const tone = kind === 'height-overflow'
              ? { box: 'bg-white border-dashed border-red-400', icon: 'text-red-600', text: 'text-red-700' }
              : kind === 'overload'
                ? { box: 'bg-orange-50 border-orange-300', icon: 'text-orange-600', text: 'text-orange-800' }
                : { box: 'bg-amber-50 border-amber-200', icon: 'text-amber-500', text: 'text-amber-800' };
            return (
              <div key={i} className={`flex items-start gap-2 border rounded-lg px-3 py-2 ${tone.box}`}>
                <span className={`mt-0.5 text-xs ${tone.icon}`}>⚠</span>
                <p className={`text-xs ${tone.text}`}>{w}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
