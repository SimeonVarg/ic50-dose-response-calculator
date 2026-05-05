'use client';

import { useState } from 'react';
import { usePipeline } from '@/hooks/usePipeline';
import { UploadZone } from '@/components/UploadZone';
import ControlSelector from '@/components/ControlSelector';
import DoseResponseChart from '@/components/DoseResponseChart';
import ResultsPanel from '@/components/ResultsPanel';
import ErrorDisplay from '@/components/ErrorDisplay';
import DemoSelector from '@/components/DemoSelector';
import { DemoDataset } from '@/lib/demo-data';

export default function Home() {
  const { state, uploadFile, setControls, runDemo, reset } = usePipeline();
  const [activeDemoInfo, setActiveDemoInfo] = useState<DemoDataset | null>(null);

  const uploadZoneState = (() => {
    switch (state.stage) {
      case 'idle':
        return 'idle' as const;
      case 'parsing':
        return 'processing' as const;
      case 'error':
        return 'error' as const;
      default:
        return 'idle' as const;
    }
  })();

  const isProcessing =
    state.stage === 'parsing' ||
    state.stage === 'normalizing' ||
    state.stage === 'fitting';

  const handleDemoSelect = (file: File, dataset: DemoDataset) => {
    setActiveDemoInfo(dataset);
    runDemo(file, {
      positiveControl: dataset.positiveControl,
      negativeControl: dataset.negativeControl,
    });
  };

  const handleReset = () => {
    setActiveDemoInfo(null);
    reset();
  };

  return (
    <main className="min-h-screen gradient-subtle-bg">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Header */}
        <header className="mb-14 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/50 px-3 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-xs font-medium text-blue-700">Client-side • No data leaves your browser</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            <span className="gradient-text">IC50</span>{' '}
            <span className="text-gray-900">Dose-Response Calculator</span>
          </h1>
          <p className="mx-auto mt-3 text-sm font-medium text-gray-400">
            Made by Amrith Rajesh and Simeon Varghese
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-gray-500">
            Upload plate reader CSV data to compute IC50 values via 4-parameter
            logistic regression. Visualize sigmoidal dose-response curves instantly.
          </p>
          {/* Subtle gradient divider */}
          <div className="mx-auto mt-8 h-px w-32 rounded-full gradient-accent opacity-40" aria-hidden="true" />
        </header>

        {/* Upload zone + Demo: shown in idle or error state */}
        {(state.stage === 'idle' || state.stage === 'error') && (
          <section className="mb-10 space-y-8">
            <UploadZone
              onFileAccepted={uploadFile}
              onError={() => {}}
              state={uploadZoneState}
              errorMessage={
                state.stage === 'error' ? state.error.message : undefined
              }
            />

            {/* Demo selector */}
            {state.stage === 'idle' && (
              <DemoSelector onSelectDemo={handleDemoSelect} />
            )}
          </section>
        )}

        {/* Error display */}
        {state.stage === 'error' && (
          <section className="mb-10">
            <ErrorDisplay error={state.error} onReset={handleReset} />
          </section>
        )}

        {/* Processing indicator */}
        {isProcessing && (
          <section className="mb-10 flex flex-col items-center gap-4 py-12">
            <div className="relative">
              <div className="absolute inset-0 rounded-full gradient-accent opacity-20 blur-lg" aria-hidden="true" />
              <svg
                className="relative h-12 w-12 animate-spin text-blue-600"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-600">
              {state.stage === 'parsing' && 'Parsing CSV…'}
              {state.stage === 'normalizing' && 'Normalizing data…'}
              {state.stage === 'fitting' && 'Fitting 4PL curve…'}
            </p>
          </section>
        )}

        {/* Control selector: shown when parsed */}
        {state.stage === 'parsed' && (
          <section className="mb-10">
            <ControlSelector
              parseResult={state.result}
              onSubmit={setControls}
            />
          </section>
        )}

        {/* Results: chart + panel wrapped for PNG export */}
        {state.stage === 'complete' && (
          <section className="space-y-8">
            {/* Demo info banner */}
            {activeDemoInfo && (
              <div className="rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50 to-purple-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      Demo: {activeDemoInfo.drugName} vs {activeDemoInfo.cellLine}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      {activeDemoInfo.description}
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-blue-700 shadow-sm border border-blue-100">
                    Expected IC50 {activeDemoInfo.expectedIC50}
                  </span>
                </div>
              </div>
            )}

            <div id="export-target" className="space-y-8">
              <DoseResponseChart
                normalizedData={state.normalizedData}
                curvePoints={state.curvePoints}
                ic50={state.fitResult.parameters.ic50}
                chartTitle={
                  activeDemoInfo
                    ? `${activeDemoInfo.drugName} — ${activeDemoInfo.cellLine}`
                    : 'Dose-Response Curve'
                }
              />
              <ResultsPanel
                fitResult={state.fitResult}
                exportTargetId="export-target"
              />
            </div>

            <div className="flex justify-center pt-4">
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-all hover:border-gray-300 hover:shadow-md"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                </svg>
                Analyze another file
              </button>
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="mt-20 border-t border-gray-200/60 pt-8 text-center">
          <p className="text-xs text-gray-400">
            IC50 Dose-Response Calculator • 4PL Logistic Regression • Levenberg-Marquardt Optimization
          </p>
          <p className="mt-1 text-[10px] text-gray-300">
            All computation runs locally in your browser. No data is transmitted to any server.
          </p>
        </footer>
      </div>
    </main>
  );
}
