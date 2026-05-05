# Design: CSV Data Provenance Viewer

## Overview

This feature adds a collapsible **Data Provenance** panel to the results view. It renders the user's original CSV as a highlighted table, annotating which columns were used, which rows contributed to the fit, which were excluded, and which row is closest to the IC50.

The implementation is entirely client-side and requires no new libraries — PapaParse (already a dependency) can re-parse the raw CSV text for table rendering, and the existing `ParseResult` already carries the column names and row indices needed for annotation.

---

## Data Flow Changes

### 1. `ParseResult` — add `rawCsv`

```typescript
// src/types/index.ts
interface ParseResult {
  headers: string[];
  concentrationColumn: string;
  viabilityColumn: string;
  data: RawDataPoint[];           // valid rows only
  excludedRowCount: number;
  totalRowCount: number;
  rawCsv: string;                 // NEW: original file text, verbatim
}
```

### 2. `parseCSV` — capture raw text

```typescript
// src/lib/csv-parser.ts
export async function parseCSV(options: { file: File }): Promise<ParseResult> {
  const text = await file.text();
  // ... existing logic ...
  return {
    // ... existing fields ...
    rawCsv: text,   // pass through verbatim
  };
}
```

### 3. Pipeline `complete` stage — add `parseResult`

The `complete` stage currently discards `ParseResult` after normalisation. It needs to carry it forward so the provenance panel can access `rawCsv`, `concentrationColumn`, `viabilityColumn`, and `data` (for row index mapping).

```typescript
// src/types/index.ts — update PipelineStage
| {
    stage: 'complete';
    fitResult: FitResult;
    normalizedData: NormalizedDataPoint[];
    curvePoints: CurvePoint[];
    parseResult: ParseResult;   // NEW
  }
```

```typescript
// src/hooks/usePipeline.ts — pass parseResult into complete state
return {
  stage: 'complete',
  fitResult,
  normalizedData: normalizedResult.data,
  curvePoints,
  parseResult: result,   // NEW — available in both setControls and runDemo paths
};
```

### 4. `page.tsx` — pass `parseResult` to `ResultsPanel`

```tsx
<ResultsPanel
  fitResult={state.fitResult}
  normalizedData={state.normalizedData}
  parseResult={state.parseResult}   // NEW
  exportTargetId="export-target"
/>
```

---

## New Component: `DataProvenancePanel`

```
src/components/DataProvenancePanel.tsx
```

### Props

```typescript
interface DataProvenancePanelProps {
  parseResult: ParseResult;
  fitResult: FitResult;
  controlValues: ControlValues;
}
```

`controlValues` is needed to display the normalisation callout (Requirement 7). It must be threaded through from the pipeline — see the pipeline changes section below.

### Internal structure

```
DataProvenancePanel
├── ControlCallout          — positive/negative control values used
├── <table>
│   ├── <caption>           — screen reader description
│   ├── <thead>
│   │   └── ColumnHeaders   — with highlight + role suffix for a11y
│   └── <tbody>
│       └── DataRow[]       — one per CSV row, with status + IC50 annotation
└── Legend                  — colour key for column highlights
```

### Row classification logic

At render time, build two lookup structures from `parseResult.data`:

```typescript
// Set of valid row indices (1-based, from RawDataPoint.rowIndex)
const validRowIndices = new Set(parseResult.data.map(d => d.rowIndex));

// Row index of the data point whose concentration is closest to IC50
const ic50 = fitResult.parameters.ic50;
const closestRow = parseResult.data.reduce((best, d) =>
  Math.abs(d.concentration - ic50) < Math.abs(best.concentration - ic50) ? d : best
);
const ic50RowIndex = closestRow.rowIndex;
```

Re-parse the raw CSV with PapaParse (synchronously, since the text is already in memory) to get all rows including excluded ones:

```typescript
const allRows = Papa.parse<Record<string, string>>(parseResult.rawCsv, {
  header: true,
  skipEmptyLines: true,
  dynamicTyping: false,
}).data;
```

Each row is then classified as `'valid'`, `'excluded'`, or `'ic50-nearest'` (which is a subtype of valid).

### Table rendering

- Max 200 rows displayed; a note shows total if truncated.
- Row number gutter: `<th scope="row">` with 1-based index.
- Concentration column cells: `bg-teal-950/40 text-teal-300`
- Signal column cells: `bg-indigo-950/40 text-indigo-300`
- Excluded rows: `opacity-40`, badge `<span>excluded</span>`
- IC50-nearest row: teal badge `≈ IC50` (or amber `IC50 extrapolated` if extrapolation warning present)

### Column header rendering

```tsx
// Append role suffix for accessibility (Requirement 8.4)
const headerLabel = (col: string) => {
  if (col === parseResult.concentrationColumn) return `${col} (concentration)`;
  if (col === parseResult.viabilityColumn) return `${col} (signal)`;
  return col;
};
```

---

## Pipeline: `controlValues` threading

`ControlValues` is currently consumed by `normalize()` and then discarded. It needs to be stored in the `complete` stage so the provenance panel can display it.

```typescript
// src/types/index.ts — update PipelineStage complete
| {
    stage: 'complete';
    fitResult: FitResult;
    normalizedData: NormalizedDataPoint[];
    curvePoints: CurvePoint[];
    parseResult: ParseResult;
    controlValues: ControlValues;   // NEW
  }
```

In `usePipeline.ts`, both `setControls` and `runDemo` already have `controls: ControlValues` in scope — pass it through to the complete state.

---

## `ResultsPanel` changes

Add `parseResult` and `controlValues` to `ResultsPanelProps`. Add a second collapsible section below "How was this calculated?" using the same `grid-template-rows` animation pattern:

```tsx
{/* Source data — collapsible */}
<div className="mt-4">
  <button onClick={() => setSourceOpen(v => !v)} ...>
    <SourceIcon />
    {sourceOpen ? 'Hide source data' : 'View source data'}
  </button>
  <div className="grid transition-all duration-300 ease-in-out"
       style={{ gridTemplateRows: sourceOpen ? '1fr' : '0fr' }}>
    <div className="overflow-hidden">
      <DataProvenancePanel
        parseResult={parseResult}
        fitResult={fitResult}
        controlValues={controlValues}
      />
    </div>
  </div>
</div>
```

---

## File changes summary

| File | Change |
|------|--------|
| `src/types/index.ts` | Add `rawCsv` to `ParseResult`; add `parseResult` and `controlValues` to `complete` stage |
| `src/lib/csv-parser.ts` | Capture and return `rawCsv: text` |
| `src/hooks/usePipeline.ts` | Pass `parseResult` and `controlValues` into `complete` state in both `setControls` and `runDemo` |
| `src/app/page.tsx` | Pass `parseResult` and `controlValues` to `ResultsPanel` |
| `src/components/ResultsPanel.tsx` | Add `parseResult` + `controlValues` props; add "View source data" toggle + `DataProvenancePanel` |
| `src/components/DataProvenancePanel.tsx` | New component — full CSV table with highlights and annotations |

---

## Visual design notes (per clinical-ui-designer steering)

- Table background: `bg-clinical-900/50`, border: `border-clinical-700/30`
- Header row: `bg-clinical-800/60`, text: `text-clinical-400 uppercase tracking-wider text-[10px]`
- Concentration column: teal tint (`bg-teal-950/40`, header `text-teal-400`)
- Signal column: indigo tint (`bg-indigo-950/30`, header `text-indigo-400`)
- Excluded rows: `opacity-40`; badge: `border border-clinical-600 text-clinical-500 text-[9px] px-1 rounded`
- IC50 badge: `bg-teal-950/60 border border-teal-700/50 text-teal-400 text-[9px] px-1.5 rounded`
- Extrapolation badge: `bg-amber-950/60 border border-amber-700/50 text-amber-400 text-[9px] px-1.5 rounded`
- Control callout: flat two-column grid, same style as `ParameterCell` in `ResultsPanel`
- No heavy card shadows — use subtle borders only
