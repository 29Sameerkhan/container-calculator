'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import ContainerSummaryCard from '@/components/calculator/ContainerSummaryCard';
import ContainerViewTabs from '@/components/calculator/ContainerViewTabs';
import { DEFAULT_PRESET, PRESET_CONFIGS } from '@/lib/constants';
import { layoutErrors, liveResult } from '@/lib/layout';
import { PalletPositions, ShipmentResult } from '@/lib/types';

interface Props {
  saveUrl: string; // PUT endpoint for the layout
  version: string; // fingerprint of the saved result this page was opened with
  result: ShipmentResult;
  customerName: string;
  orderRef: string;
  // Called with the saved plan; without it the page reloads from the server
  onSaved?: (saved: { version: string; result: ShipmentResult }) => void;
}

// A saved plan's floor plan, editable (the history page and the share link):
// pallets can be dragged and stacked and the layout saved back to the same plan,
// so history, the share link and a fresh PDF all see the change.
export default function PlanLayoutEditor({ saveUrl, version, result, customerName, orderRef, onSaved }: Props) {
  const router = useRouter();
  const [positions, setPositions] = useState<PalletPositions>({});
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const dirty = Object.keys(positions).length > 0;

  // After a save the page reloads with the saved layout (a new version): the
  // moves are part of it now, so start again from no hand-set positions
  useEffect(() => { setPositions({}); }, [version]);

  const maxPalletGrossKg = PRESET_CONFIGS[result.preset ?? DEFAULT_PRESET].maxPalletGrossKg;
  const errors = useMemo(() => layoutErrors(result, positions, maxPalletGrossKg), [result, positions, maxPalletGrossKg]);

  // Leaving with unsaved moves asks first
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function handlePositionsChange(next: PalletPositions) {
    setPositions(next);
    setStatus('idle');
    setMessage(null);
  }

  async function handleSave() {
    setStatus('saving');
    setMessage(null);
    try {
      const res = await fetch(saveUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version, positions }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Save failed');
      // The page reloads with the saved layout; this editor starts again from it
      setStatus('saved');
      if (onSaved) onSaved({ version: data.version, result: data.result });
      else router.refresh();
    } catch (e) {
      setStatus('error');
      setMessage(e instanceof Error ? e.message : 'Save failed');
    }
  }

  function handleUndo() {
    setPositions({});
    setStatus('idle');
    setMessage(null);
  }

  return (
    <>
      <ContainerSummaryCard result={liveResult(result, positions)} customerName={customerName} orderRef={orderRef} />

      <div className="bg-white rounded-2xl shadow-sm border border-blue-100 px-6 py-4 flex items-center gap-3 flex-wrap">
        <p className="text-sm text-gray-600 flex-1 min-w-[16rem]">
          {dirty
            ? 'Layout changed — Save so history and the share link show it.'
            : 'Drag pallets on the floor plan to change the layout, or drop one on another to stack them.'}
        </p>
        {dirty && (
          <button
            onClick={handleUndo}
            disabled={status === 'saving'}
            className="text-sm font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 transition-colors"
          >
            Undo changes
          </button>
        )}
        <button
          onClick={handleSave}
          disabled={!dirty || errors.length > 0 || status === 'saving'}
          title={errors.length > 0 ? `Fix the floor plan first: ${errors[0].message}` : undefined}
          className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-medium px-5 py-2 rounded-xl text-sm transition-colors"
        >
          {status === 'saving' ? 'Saving…' : 'Save layout'}
        </button>
        {errors.length > 0 && (
          <p className="w-full text-sm text-red-600">
            Can&apos;t save — {errors.length} floor plan error{errors.length > 1 ? 's' : ''}: {errors[0].message}
          </p>
        )}
        {status === 'saved' && !dirty && <p className="w-full text-sm text-green-700">Layout saved.</p>}
        {status === 'error' && message && <p className="w-full text-sm text-red-600">{message}</p>}
      </div>

      <ContainerViewTabs
        pallets={result.pallets}
        recommendation={result.containerRecommendation}
        placed={result.placed}
        positions={positions}
        onPositionsChange={handlePositionsChange}
        maxPalletGrossKg={maxPalletGrossKg}
      />
    </>
  );
}
