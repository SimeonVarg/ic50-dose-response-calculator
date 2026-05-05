'use client';

import { DEMO_DATASETS, createDemoFile, DemoDataset } from '@/lib/demo-data';

interface DemoSelectorProps {
  onSelectDemo: (file: File, dataset: DemoDataset) => void;
}

export default function DemoSelector({ onSelectDemo }: DemoSelectorProps) {
  return (
    <div className="w-full">
      <div className="mb-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-clinical-800" />
        <span className="text-[10px] font-mono uppercase tracking-widest text-clinical-600">
          demo datasets
        </span>
        <div className="h-px flex-1 bg-clinical-800" />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {DEMO_DATASETS.map((dataset) => (
          <button
            key={dataset.id}
            onClick={() => {
              const file = createDemoFile(dataset);
              onSelectDemo(file, dataset);
            }}
            className="group text-left rounded-md border border-clinical-700/50 bg-clinical-900/60 px-4 py-3 transition-all duration-150 hover:border-teal-600/60 hover:bg-clinical-800/60 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-[0_0_12px_rgba(20,184,166,0.15)] motion-safe:active:scale-[0.97]"
          >
            <span className="text-sm font-medium text-clinical-200 group-hover:text-white">
              {dataset.drugName}
            </span>
            <p className="mt-1 text-[11px] text-clinical-500">
              {dataset.cellLine}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
