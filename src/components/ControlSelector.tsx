'use client';

import { useState } from 'react';
import type { ParseResult, ControlValues } from '@/types';

interface ControlSelectorProps {
  parseResult: ParseResult;
  onSubmit: (controls: ControlValues) => void;
}

export default function ControlSelector({ parseResult, onSubmit }: ControlSelectorProps) {
  const [positiveControl, setPositiveControl] = useState<string>('');
  const [negativeControl, setNegativeControl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const posValue = parseFloat(positiveControl);
    const negValue = parseFloat(negativeControl);

    if (isNaN(posValue) || isNaN(negValue)) {
      setError('Enter valid numeric values for both controls.');
      return;
    }

    if (posValue === negValue) {
      setError('Controls must differ to calculate relative viability.');
      return;
    }

    onSubmit({ positiveControl: posValue, negativeControl: negValue });
  };

  return (
    <div className="w-full max-w-md mx-auto surface-primary rounded-lg p-6">
      <h2 className="mb-5">Control Values</h2>

      {/* Data summary — dense, monospace */}
      <div className="mb-6 px-3 py-2.5 rounded bg-clinical-800/60 border border-clinical-700/40">
        <p className="text-xs font-mono text-clinical-400">
          <span className="text-clinical-200">{parseResult.data.length}</span> points ·{' '}
          <span className="text-clinical-300">{parseResult.concentrationColumn}</span>,{' '}
          <span className="text-clinical-300">{parseResult.viabilityColumn}</span>
        </p>
        {parseResult.excludedRowCount > 0 && (
          <p className="mt-1 text-xs text-amber-400/80 font-mono">
            {parseResult.excludedRowCount} row{parseResult.excludedRowCount > 1 ? 's' : ''} excluded
          </p>
        )}
      </div>

      {/* Control inputs */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="positive-control" className="block text-[11px] font-medium uppercase tracking-wider text-clinical-400 mb-1.5">
            Positive Control (100% viability)
          </label>
          <input
            id="positive-control"
            type="number"
            step="any"
            value={positiveControl}
            onChange={(e) => setPositiveControl(e.target.value)}
            placeholder="e.g. 1.0"
            className="w-full px-3 py-2 bg-clinical-800/80 border border-clinical-700/60 rounded-md text-sm font-mono text-clinical-100 placeholder:text-clinical-600
                       focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
            required
          />
        </div>

        <div>
          <label htmlFor="negative-control" className="block text-[11px] font-medium uppercase tracking-wider text-clinical-400 mb-1.5">
            Negative Control (0% viability)
          </label>
          <input
            id="negative-control"
            type="number"
            step="any"
            value={negativeControl}
            onChange={(e) => setNegativeControl(e.target.value)}
            placeholder="e.g. 0.0"
            className="w-full px-3 py-2 bg-clinical-800/80 border border-clinical-700/60 rounded-md text-sm font-mono text-clinical-100 placeholder:text-clinical-600
                       focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
            required
          />
        </div>

        {error && (
          <p className="text-xs text-amber-400" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full py-2.5 px-4 bg-teal-700 text-white text-sm font-medium rounded-md
                     hover:bg-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-clinical-900
                     transition-colors"
        >
          Calculate IC50
        </button>
      </form>
    </div>
  );
}
