'use client';

import { AppError } from '@/types';

interface ErrorDisplayProps {
  error: AppError;
  onReset: () => void;
}

export default function ErrorDisplay({ error, onReset }: ErrorDisplayProps) {
  return (
    <div className="w-full max-w-xl mx-auto rounded-xl border border-red-200 bg-red-50 p-6 shadow-sm">
      {/* Error message */}
      <div className="flex items-start gap-3">
        <svg
          className="h-6 w-6 text-red-500 mt-0.5 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
          />
        </svg>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-red-800">{error.message}</h3>

          {/* Suggestion */}
          {error.suggestion && (
            <p className="mt-2 text-sm text-red-700">{error.suggestion}</p>
          )}

          {/* Missing columns: show expected CSV format */}
          {error.code === 'MISSING_COLUMNS' && (
            <div className="mt-4">
              <p className="text-sm font-medium text-red-700 mb-1">
                Expected CSV format:
              </p>
              <pre className="bg-red-100 border border-red-200 rounded p-3 text-xs text-red-900 font-mono overflow-x-auto">
{`concentration,viability
0.001,95.2
0.01,82.1
0.1,54.7
1,23.4
10,8.9`}
              </pre>
            </div>
          )}

          {/* Convergence failure: show possible causes */}
          {error.code === 'CONVERGENCE_FAILURE' && (
            <div className="mt-4">
              <p className="text-sm font-medium text-red-700 mb-1">
                Possible causes:
              </p>
              <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                <li>Insufficient concentration range to define a sigmoidal curve</li>
                <li>Data does not follow a dose-response relationship</li>
                <li>Too few data points to constrain the model</li>
                <li>Outliers distorting the curve fit</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Reset button */}
      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
        >
          <svg
            className="h-4 w-4"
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
          Upload new file
        </button>
      </div>
    </div>
  );
}
