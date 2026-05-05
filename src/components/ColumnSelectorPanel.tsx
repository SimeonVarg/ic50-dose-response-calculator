'use client';

import { useState, useMemo } from 'react';
import { CONCENTRATION_PATTERNS, VIABILITY_PATTERNS } from '@/lib/csv-parser';

interface ColumnSelectorPanelProps {
  headers: string[];
  columnPreviews: Record<string, string[]>;
  onConfirm: (concentrationColumn: string, signalColumn: string) => void;
  onCancel: () => void;
}

/**
 * Scores a header against a list of patterns.
 * Returns the number of patterns that partially match the header (case-insensitive).
 */
function scoreHeader(header: string, patterns: string[]): number {
  const lower = header.toLowerCase().trim();
  return patterns.filter((p) => lower === p || lower.includes(p)).length;
}

/**
 * Finds the best-matching header for a given pattern list.
 * Returns the header with the highest score, or the first header if no match.
 */
function bestMatch(headers: string[], patterns: string[]): string {
  let best = headers[0];
  let bestScore = -1;
  for (const h of headers) {
    const score = scoreHeader(h, patterns);
    if (score > bestScore) {
      bestScore = score;
      best = h;
    }
  }
  return best;
}

export default function ColumnSelectorPanel({
  headers,
  columnPreviews,
  onConfirm,
  onCancel,
}: ColumnSelectorPanelProps) {
  const defaultConc = useMemo(
    () => bestMatch(headers, CONCENTRATION_PATTERNS),
    [headers]
  );
  const defaultSignal = useMemo(() => {
    const best = bestMatch(headers, VIABILITY_PATTERNS);
    // Avoid pre-selecting the same column for both
    return best === defaultConc && headers.length > 1
      ? headers.find((h) => h !== defaultConc) ?? headers[0]
      : best;
  }, [headers, defaultConc]);

  const [concCol, setConcCol] = useState(defaultConc);
  const [signalCol, setSignalCol] = useState(defaultSignal);

  const sameColumn = concCol === signalCol;

  const formatPreview = (header: string) => {
    const vals = columnPreviews[header] ?? [];
    if (vals.length === 0) return header;
    return `${header} — ${vals.slice(0, 5).join(', ')}`;
  };

  return (
    <div className="surface-primary rounded-lg p-6 sm:p-8 max-w-2xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2.5 mb-3">
          <svg
            className="h-4 w-4 text-amber-400 flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
          <span className="text-sm font-medium text-clinical-200">
            Column identification required
          </span>
        </div>
        <p className="text-[11px] text-clinical-500 leading-relaxed">
          The parser could not automatically identify the concentration and signal columns
          in your file. Select which columns to use below. Each option shows a preview of
          the first few values.
        </p>
      </div>

      {/* Selectors */}
      <div className="space-y-5">
        <div>
          <label
            htmlFor="conc-col-select"
            className="block text-[10px] font-medium uppercase tracking-wider text-clinical-500 mb-2"
          >
            Concentration column
          </label>
          <select
            id="conc-col-select"
            value={concCol}
            onChange={(e) => setConcCol(e.target.value)}
            className="w-full rounded-md bg-clinical-800 border border-clinical-600/50 px-3 py-2 text-xs font-mono text-clinical-200 focus:outline-none focus:border-teal-600/60 focus:ring-1 focus:ring-teal-600/30"
          >
            {headers.map((h) => (
              <option key={h} value={h}>
                {formatPreview(h)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="signal-col-select"
            className="block text-[10px] font-medium uppercase tracking-wider text-clinical-500 mb-2"
          >
            Signal / viability column
          </label>
          <select
            id="signal-col-select"
            value={signalCol}
            onChange={(e) => setSignalCol(e.target.value)}
            className="w-full rounded-md bg-clinical-800 border border-clinical-600/50 px-3 py-2 text-xs font-mono text-clinical-200 focus:outline-none focus:border-teal-600/60 focus:ring-1 focus:ring-teal-600/30"
          >
            {headers.map((h) => (
              <option key={h} value={h}>
                {formatPreview(h)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Validation error */}
      {sameColumn && (
        <div className="mt-4 flex items-center gap-2 text-[11px] text-amber-400">
          <svg
            className="h-3.5 w-3.5 flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
          Please select two different columns.
        </div>
      )}

      {/* Actions */}
      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={() => onConfirm(concCol, signalCol)}
          disabled={sameColumn}
          className="inline-flex items-center gap-2 rounded-md bg-teal-900/40 border border-teal-700/50 px-4 py-2 text-sm font-medium text-teal-300 hover:bg-teal-900/60 hover:border-teal-600/60 hover:text-teal-200 disabled:cursor-not-allowed disabled:opacity-40 transition-all duration-150 motion-safe:active:scale-[0.97]"
        >
          Analyze
        </button>
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-2 rounded-md border border-clinical-700 bg-clinical-800/60 px-4 py-2 text-sm font-medium text-clinical-300 hover:text-white hover:border-clinical-500 hover:bg-clinical-800 transition-all duration-150 motion-safe:active:scale-[0.97]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
