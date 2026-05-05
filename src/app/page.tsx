'use client';

import { useState } from 'react';
import { usePipeline } from '@/hooks/usePipeline';
import { UploadZone } from '@/components/UploadZone';
import ControlSelector from '@/components/ControlSelector';
import DoseResponseChart from '@/components/DoseResponseChart';
import ResultsPanel from '@/components/ResultsPanel';
import ErrorDisplay from '@/components/ErrorDisplay';
import DemoSelector from '@/components/DemoSelector';
import ColumnSelectorPanel from '@/components/ColumnSelectorPanel';
import { DemoDataset } from '@/lib/demo-data';

export default function Home() {
  const { state, uploadFile, setControls, runDemo, selectColumns, reset } = usePipeline();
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
    <main className="min-h-screen">
      <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8 lg:py-20">
        {/* Header — asymmetric, left-aligned */}
        <header className="mb-16 max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-teal-500" />
            <span className="text-[11px] font-medium uppercase tracking-widest text-clinical-400">
              Client-side computation
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl leading-[1.05]">
            <span className="text-teal-400">IC50</span>{' '}
            <span className="text-white">Calculator</span>
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-clinical-400 max-w-lg">
            Upload plate reader CSV data to compute IC50 values via 4-parameter
            logistic regression. All computation runs locally.
          </p>
          <p className="mt-3 text-xs text-clinical-500">
            By Amrith Rajesh & Simeon Varghese
          </p>
        </header>

        {/* Upload zone + Demo: shown in idle or error state */}
        {(state.stage === 'idle' || state.stage === 'error') && (
          <section className="mb-12 space-y-10">
            <UploadZone
              onFileAccepted={uploadFile}
              onError={() => {}}
              state={uploadZoneState}
              errorMessage={
                state.stage === 'error' ? state.error.message : undefined
              }
            />

            {state.stage === 'idle' && (
              <DemoSelector onSelectDemo={handleDemoSelect} />
            )}
          </section>
        )}

        {/* Error display */}
        {state.stage === 'error' && (
          <section className="mb-12">
            <ErrorDisplay error={state.error} onReset={handleReset} />
          </section>
        )}

        {/* Processing — precise progress bar, not a spinner */}
        {isProcessing && (
          <section className="mb-12 py-16">
            <div className="max-w-sm mx-auto">
              <div className="flex items-center justify-between mb-3">
                <span className="label-muted">
                  {state.stage === 'parsing' && 'Parsing CSV'}
                  {state.stage === 'normalizing' && 'Normalizing'}
                  {state.stage === 'fitting' && 'Fitting 4PL model'}
                </span>
                <span className="text-xs font-mono text-clinical-500">
                  {state.stage === 'parsing' && '1/3'}
                  {state.stage === 'normalizing' && '2/3'}
                  {state.stage === 'fitting' && '3/3'}
                </span>
              </div>
              <div className="h-1 w-full rounded-full bg-clinical-800 overflow-hidden">
                <div
                  className="h-full bg-teal-500 rounded-full transition-all duration-500 ease-out"
                  style={{
                    width:
                      state.stage === 'parsing'
                        ? '33%'
                        : state.stage === 'normalizing'
                        ? '66%'
                        : '90%',
                  }}
                />
              </div>
            </div>
          </section>
        )}

        {/* Column selector: shown when auto-detection fails */}
        {state.stage === 'column-selection' && (
          <section className="mb-12">
            <ColumnSelectorPanel
              headers={state.headers}
              columnPreviews={state.columnPreviews}
              onConfirm={selectColumns}
              onCancel={handleReset}
            />
          </section>
        )}

        {/* Control selector: shown when parsed */}
        {state.stage === 'parsed' && (
          <section className="mb-12">
            <ControlSelector
              parseResult={state.result}
              onSubmit={setControls}
            />
          </section>
        )}

        {/* Results: chart + panel */}
        {state.stage === 'complete' && (
          <section className="space-y-8">
            {/* Demo info — flat, dense */}
            {activeDemoInfo && (
              <div className="flex items-center justify-between surface-primary rounded-lg px-5 py-3">
                <div>
                  <span className="text-sm font-medium text-clinical-100">
                    {activeDemoInfo.drugName}
                  </span>
                  <span className="mx-2 text-clinical-600">·</span>
                  <span className="text-sm text-clinical-400">
                    {activeDemoInfo.cellLine}
                  </span>
                </div>
                <span className="font-mono text-xs text-clinical-500 bg-clinical-800/40 px-2.5 py-1 rounded border border-clinical-700/40">
                  demo dataset
                </span>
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
                normalizedData={state.normalizedData}
                parseResult={state.parseResult}
                controlValues={state.controlValues}
                exportTargetId="export-target"
              />
            </div>

            <div className="flex justify-start pt-6">
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-2 rounded-md border border-clinical-700 bg-clinical-800/60 px-4 py-2 text-sm font-medium text-clinical-300 hover:text-white hover:border-clinical-500 hover:bg-clinical-800 transition-all duration-150 motion-safe:active:scale-[0.97]"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                </svg>
                Analyze another file
              </button>
            </div>
          </section>
        )}

        {/* Footer — minimal */}
        <footer className="mt-24 pt-8 border-t border-clinical-800/60">
          <p className="text-[11px] text-clinical-600 font-mono">
            4PL Logistic Regression · Levenberg-Marquardt · All data stays in your browser
          </p>
        </footer>
      </div>
    </main>
  );
}
