'use client';

import { useCallback } from 'react';
import { toPng } from 'html-to-image';
import { FitResult, FitWarning } from '@/types';
import { formatSignificantFigures, formatConcentration } from '@/lib/formatters';

interface ResultsPanelProps {
  fitResult: FitResult;
  exportTargetId?: string; // ID of the DOM element to capture for PNG export
}

export default function ResultsPanel({ fitResult, exportTargetId }: ResultsPanelProps) {
  const { parameters, rSquared, warnings } = fitResult;
  const { top, bottom, ic50, hillSlope } = parameters;

  const poorFitWarning = warnings.find(
    (w): w is Extract<FitWarning, { type: 'poor-fit' }> => w.type === 'poor-fit'
  );
  const extrapolationWarning = warnings.find(
    (w): w is Extract<FitWarning, { type: 'extrapolation' }> => w.type === 'extrapolation'
  );

  const handleExport = useCallback(async () => {
    if (!exportTargetId) return;
    const element = document.getElementById(exportTargetId);
    if (!element) return;

    try {
      const dataUrl = await toPng(element, {
        backgroundColor: '#ffffff',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = 'dose-response-results.png';
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Failed to export PNG:', error);
    }
  }, [exportTargetId]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold text-gray-900">Fitted Parameters</h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ParameterRow label="IC50" value={formatConcentration(ic50)} />
        <ParameterRow label="Hill Slope" value={formatSignificantFigures(hillSlope, 4)} />
        <ParameterRow label="Top" value={formatSignificantFigures(top, 4)} />
        <ParameterRow label="Bottom" value={formatSignificantFigures(bottom, 4)} />
        <ParameterRow label="R²" value={formatSignificantFigures(rSquared, 4)} />
      </div>

      {(poorFitWarning || extrapolationWarning) && (
        <div className="mt-4 space-y-2">
          {poorFitWarning && (
            <WarningBanner message={poorFitWarning.message} />
          )}
          {extrapolationWarning && (
            <WarningBanner message={extrapolationWarning.message} />
          )}
        </div>
      )}

      <div className="mt-5">
        <button
          onClick={handleExport}
          disabled={!exportTargetId}
          className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Download results as PNG image"
        >
          <DownloadIcon />
          Download as PNG
        </button>
      </div>
    </div>
  );
}

function ParameterRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2">
      <span className="text-sm font-medium text-gray-600">{label}</span>
      <span className="text-sm font-mono font-semibold text-gray-900">{value}</span>
    </div>
  );
}

function WarningBanner({ message }: { message: string }) {
  return (
    <div
      className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2"
      role="alert"
    >
      <WarningIcon />
      <p className="text-sm text-amber-800">{message}</p>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-0.5 flex-shrink-0 text-amber-500"
      aria-hidden="true"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
