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
      setError('Please enter valid numeric values for both controls.');
      return;
    }

    if (posValue === negValue) {
      setError('Positive and negative control values must be different to calculate relative viability.');
      return;
    }

    onSubmit({ positiveControl: posValue, negativeControl: negValue });
  };

  return (
    <div className="w-full max-w-lg mx-auto p-6 bg-white rounded-xl shadow-sm border border-gray-200">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Specify Control Values</h2>

      {/* Data summary */}
      <div className="mb-6 p-4 bg-gray-50 rounded-md text-sm text-gray-700">
        <p>
          Found <span className="font-medium text-gray-900">{parseResult.data.length}</span> data points
          in columns: <span className="font-medium text-gray-900">{parseResult.concentrationColumn}</span>,{' '}
          <span className="font-medium text-gray-900">{parseResult.viabilityColumn}</span>
        </p>
        {parseResult.excludedRowCount > 0 && (
          <p className="mt-1 text-amber-700">
            {parseResult.excludedRowCount} row{parseResult.excludedRowCount > 1 ? 's' : ''} excluded due to
            non-numeric values.
          </p>
        )}
      </div>

      {/* Control inputs */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="positive-control" className="block text-sm font-medium text-gray-700 mb-1">
            Positive Control (100% viability)
          </label>
          <input
            id="positive-control"
            type="number"
            step="any"
            value={positiveControl}
            onChange={(e) => setPositiveControl(e.target.value)}
            placeholder="e.g. 1.0"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg shadow-sm text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>

        <div>
          <label htmlFor="negative-control" className="block text-sm font-medium text-gray-700 mb-1">
            Negative Control (0% viability)
          </label>
          <input
            id="negative-control"
            type="number"
            step="any"
            value={negativeControl}
            onChange={(e) => setNegativeControl(e.target.value)}
            placeholder="e.g. 0.0"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg shadow-sm text-sm
                       focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>

        {/* Inline error */}
        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full py-2.5 px-4 bg-blue-600 text-white text-sm font-medium rounded-lg
                     hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                     transition-colors shadow-sm"
        >
          Calculate IC50
        </button>
      </form>
    </div>
  );
}
