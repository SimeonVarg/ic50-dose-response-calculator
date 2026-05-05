'use client';

import { AppError } from '@/types';

interface ErrorDisplayProps {
  error: AppError;
  onReset: () => void;
}

export default function ErrorDisplay({ error, onReset }: ErrorDisplayProps) {
  return (
    <div className="w-full max-w-xl mx-auto rounded-lg border border-amber-800/40 bg-amber-950/20 p-6">
      {/* Error message */}
      <div className="flex items-start gap-3">
        <svg
          className="h-4 w-4 text-amber-500/80 mt-0.5 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
          />
        </svg>
        <div className="flex-1">
          <h3 className="text-sm font-medium text-amber-300">{error.message}</h3>

          {error.suggestion && (
            <p className="mt-2 text-xs text-amber-400/70">{error.suggestion}</p>
          )}

          {error.code === 'MISSING_COLUMNS' && (
            <div className="mt-4">
              <p className="text-[10px] uppercase tracking-wider text-amber-500/60 mb-1.5">
                Expected format
              </p>
              <pre className="bg-clinical-900 border border-clinical-700/50 rounded-md p-3 text-xs text-clinical-300 font-mono overflow-x-auto">
{`concentration,viability
0.001,95.2
0.01,82.1
0.1,54.7
1,23.4
10,8.9`}
              </pre>
            </div>
          )}

          {error.code === 'CONVERGENCE_FAILURE' && (
            <div className="mt-4">
              <p className="text-[10px] uppercase tracking-wider text-amber-500/60 mb-1.5">
                Possible causes
              </p>
              <ul className="space-y-1 text-xs text-clinical-400">
                <li className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-clinical-600" />
                  Insufficient concentration range
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-clinical-600" />
                  Data does not follow dose-response relationship
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-clinical-600" />
                  Too few data points
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-clinical-600" />
                  Outliers distorting curve fit
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Reset */}
      <div className="mt-6 pt-4 border-t border-amber-800/30">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-md border border-clinical-700 bg-clinical-800/60 px-3 py-1.5 text-xs font-medium text-clinical-300 hover:text-white hover:border-clinical-500"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"
            />
          </svg>
          Try again
        </button>
      </div>
    </div>
  );
}
