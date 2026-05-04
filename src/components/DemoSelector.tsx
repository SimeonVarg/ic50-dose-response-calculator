'use client';

import { DEMO_DATASETS, createDemoFile, DemoDataset } from '@/lib/demo-data';

interface DemoSelectorProps {
  onSelectDemo: (file: File, dataset: DemoDataset) => void;
}

export default function DemoSelector({ onSelectDemo }: DemoSelectorProps) {
  return (
    <div className="w-full">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-gray-200" />
        <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
          or try a demo
        </span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {DEMO_DATASETS.map((dataset) => (
          <button
            key={dataset.id}
            onClick={() => {
              const file = createDemoFile(dataset);
              onSelectDemo(file, dataset);
            }}
            className="group relative overflow-hidden rounded-xl border border-gray-200 bg-white p-4 text-left transition-all duration-200 hover:border-blue-300 hover:shadow-md hover:shadow-blue-50"
          >
            {/* Subtle gradient accent on hover */}
            <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-blue-500 to-purple-500 opacity-0 transition-opacity group-hover:opacity-100" />

            <div className="mb-2 flex items-center gap-2">
              <DrugIcon className="h-4 w-4 text-blue-500" />
              <h3 className="text-sm font-semibold text-gray-900">
                {dataset.drugName}
              </h3>
            </div>

            <p className="text-xs text-gray-500 leading-relaxed">
              {dataset.cellLine}
            </p>

            <div className="mt-3 flex items-center justify-between">
              <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700">
                IC50 {dataset.expectedIC50}
              </span>
              <span className="text-[10px] text-gray-400 group-hover:text-blue-500 transition-colors">
                Load →
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function DrugIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0 1 12 15a9.065 9.065 0 0 0-6.23.693L5 14.5m14.8.8 1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0 1 12 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5"
      />
    </svg>
  );
}
