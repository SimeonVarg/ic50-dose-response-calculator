# Design Document: Practical Improvements

## Overview

This document describes the technical design for three independent improvements to the IC50 Dose-Response Calculator:

1. **Realistic demo datasets** — replace the three existing demo CSVs with GDSC-style plate reader exports that include metadata header blocks, well IDs, replicate columns, and signal magnitudes matching real instrument output.
2. **Robust CSV parser** — extend `csv-parser.ts` to handle metadata header skipping, expanded column name patterns, semicolon delimiters, replicate averaging, and a column-selector fallback UI when auto-detection fails.
3. **UI micro-animations** — add purposeful hover states and entrance animations throughout the interface, implemented with CSS custom properties and lightweight React hooks, fully respecting `prefers-reduced-motion`.

All three areas are independent and can be implemented in any order. They share no new runtime dependencies — the parser changes build on the existing PapaParse integration, and the animation work uses only CSS keyframes and `requestAnimationFrame`.

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Metadata skipping | Pre-scan lines before PapaParse | PapaParse `header: true` cannot skip arbitrary leading rows; pre-scanning lets us slice the text before handing it to the parser |
| Replicate averaging | Post-parse, pre-normalize | Averaging belongs in the parser layer so the normalizer always receives one point per concentration |
| Column selector fallback | New `PipelineStage` variant | Avoids throwing an error when columns are unrecognized; keeps the pipeline recoverable |
| Animation approach | CSS keyframes + Tailwind utilities | No animation library needed; `motion-safe:` prefix handles reduced-motion compliance declaratively |
| Count-up hook | Custom `useCountUp` with `requestAnimationFrame` | Lightweight, testable, respects `prefers-reduced-motion` via `matchMedia` |
| Demo CSV format | Inline string in `demo-data.ts` | Keeps the demo data co-located with its metadata; `createDemoFile` already works |

---

## Architecture

The three improvement areas touch different layers of the existing architecture:

```mermaid
graph TD
    subgraph "Data Layer (parser changes)"
        A[Raw CSV text] -->|pre-scan| B[Metadata stripper]
        B -->|clean text| C[Delimiter detector]
        C -->|configured PapaParse| D[Column identifier]
        D -->|pattern match / override| E[Replicate averager]
        E -->|ParseResult| F[Normalizer]
    end

    subgraph "UI Layer (new stage + animations)"
        G[usePipeline] -->|column-selection stage| H[ColumnSelectorPanel]
        H -->|selectColumns action| G
        I[ResultsPanel] -->|useCountUp hook| J[IC50 display]
        K[DemoSelector] -->|CSS hover| L[Animated cards]
        M[UploadZone] -->|CSS keyframe| N[Marching ants border]
    end

    subgraph "Demo Data"
        O[demo-data.ts] -->|createDemoFile| P[File object]
        P -->|uploadFile / runDemo| G
    end
```

### Pipeline State Machine — Extended

The existing pipeline state machine gains one new stage:

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> parsing: uploadFile / runDemo
    parsing --> parsed: parseCSV success
    parsing --> column-selection: columns unrecognized
    parsing --> error: parse failure
    column-selection --> parsing: selectColumns (re-parse with overrides)
    parsed --> complete: setControls
    complete --> idle: reset
    error --> idle: reset
```

The `column-selection` stage is recoverable — the user selects columns and the pipeline re-runs `parseCSV` with `columnOverrides`, transitioning back through `parsing → parsed → complete`.

---

## Components and Interfaces

### New Files

```
src/
├── hooks/
│   └── useCountUp.ts               # Count-up animation hook
└── components/
    └── ColumnSelectorPanel.tsx     # Column selection UI for unrecognized files
```

### Modified Files

```
src/
├── types/index.ts                  # New PipelineStage variant, ParseResult additions
├── lib/
│   ├── demo-data.ts                # Replace all 3 demo datasets
│   └── csv-parser.ts               # Metadata skipping, delimiter detection, replicate averaging, column overrides
├── hooks/
│   └── usePipeline.ts              # selectColumns action, column-selection stage handling
├── app/
│   ├── page.tsx                    # Render ColumnSelectorPanel when stage is column-selection
│   └── globals.css                 # New keyframe animations
└── components/
    ├── DemoSelector.tsx            # Enhanced hover animations
    ├── UploadZone.tsx              # Marching-ants animation on drag-hover
    ├── ResultsPanel.tsx            # IC50 count-up, parameter cell entrance animation
    └── DoseResponseChart.tsx       # Data point hover scale
```

---

## Data Models

### Updated `ParseResult`

```typescript
interface ParseResult {
  headers: string[];
  concentrationColumn: string;
  viabilityColumn: string;
  data: RawDataPoint[];
  excludedRowCount: number;
  totalRowCount: number;
  rawCsv: string;
  // New fields:
  detectedUnit?: 'µM' | 'nM' | 'mM';        // inferred from concentration column name
  replicateCounts?: Record<number, number>;   // concentration → number of replicates averaged
  metadataRowsSkipped?: number;               // count of leading rows skipped
}
```

### New `PipelineStage` Variant

```typescript
| {
    stage: 'column-selection';
    headers: string[];
    columnPreviews: Record<string, string[]>; // header → first 5 values
    rawCsv: string;
    file: File;
  }
```

### Updated `DemoDataset`

```typescript
interface DemoDataset {
  id: string;
  drugName: string;
  cellLine: string;
  assayDescription: string;   // replaces `description`; removed `expectedIC50`
  concentrationUnit: string;
  positiveControl: number;
  negativeControl: number;
  csvContent: string;
}
```

### `parseCSV` Signature Extension

```typescript
interface ParseCSVOptions {
  file: File;
  columnOverrides?: {
    concentrationColumn: string;
    viabilityColumn: string;
  };
}

// Return type is now a discriminated union:
type ParseCSVResult =
  | ParseResult
  | {
      kind: 'column-selection';
      headers: string[];
      columnPreviews: Record<string, string[]>;
      rawCsv: string;
    };
```

---

## Detailed Component Design

### 1. Demo Datasets (`src/lib/demo-data.ts`)

Each dataset is a self-contained string constant. The structure follows real GDSC plate reader exports:

```
Instrument: Tecan Infinite 200 PRO
Date: 2024-03-15
Protocol: 72h MTT Assay
Plate_ID: PLT-CIS-001
Plate_ID,Well_ID,Compound,Conc_uM,OD570,Replicate
PLT-CIS-001,A1,Cisplatin,10.000,0.112,1
...
```

**Cisplatin / A2780** — 9-point 2-fold dilution (10 → 0.039 µM), 3 replicates, OD570 signal (0.05–2.5), MTT assay. Positive control ~1.85 OD, negative control ~0.08 OD. Expected IC50 ~2 µM.

**Doxorubicin / MCF-7** — 7-point half-log dilution (10 → 0.010 µM), 2 replicates, RFU signal (10,000–100,000), resazurin assay. Positive control ~85,000 RFU, negative control ~11,000 RFU. Expected IC50 ~0.3 µM.

**Paclitaxel / HeLa** — 9-point 3-fold dilution (100 → 0.015 nM), 3 replicates, CTG luminescence signal (50,000–500,000 RLU), CellTiter-Glo assay. Positive control ~380,000 RLU, negative control ~52,000 RLU. Expected IC50 ~4 nM.

Noise is applied per-replicate using a deterministic pseudo-random formula (seeded by well position) so the CSV content is stable across builds while still exhibiting realistic CV values (3–9%).

The `DemoSelector` component passes `dataset.positiveControl` and `dataset.negativeControl` directly to `runDemo`, so the demo pathway bypasses the `ControlSelector` step.

### 2. CSV Parser Architecture (`src/lib/csv-parser.ts`)

The parser is restructured into a pipeline of pure functions:

```
parseCSV(options)
  └── readFileText(file)
  └── detectDelimiter(text)           → ',' | ';'
  └── stripMetadataRows(text, delim)  → { cleanText, skippedCount }
  └── parseWithPapaParse(cleanText, delim) → { headers, rows }
  └── identifyColumns(headers, rows, overrides?) → { concCol, viabCol } | 'needs-selection'
  └── extractUnit(concCol)            → 'µM' | 'nM' | 'mM' | undefined
  └── validateAndExtractRows(rows, concCol, viabCol) → { data, excluded }
  └── averageReplicates(data)         → { averaged, replicateCounts }
  └── validateMinimumPoints(averaged) → ParseResult
```

#### Delimiter Detection

```typescript
function detectDelimiter(text: string): ',' | ';' {
  const lines = text.split('\n').filter(l => l.trim()).slice(0, 5);
  let commas = 0, semis = 0;
  for (const line of lines) {
    commas += (line.match(/,/g) ?? []).length;
    semis  += (line.match(/;/g) ?? []).length;
  }
  return semis > commas ? ';' : ',';
}
```

When semicolon is detected, a second pass replaces comma-decimals in numeric fields: any token matching `/^\d+,\d+$/` has its comma replaced with a period before numeric parsing.

#### Metadata Row Skipping

A line is classified as a metadata line if it matches either condition:
- Matches `/^[A-Za-z][^,;]*:\s*.+/` (key: value pattern)
- Splitting by the detected delimiter produces fewer than 2 non-empty fields

Up to 20 consecutive metadata lines are skipped. The first line that fails both conditions is treated as the header row. The clean text passed to PapaParse starts from that header row.

```typescript
function stripMetadataRows(
  text: string,
  delimiter: ',' | ';'
): { cleanText: string; skippedCount: number } {
  const lines = text.split('\n');
  let i = 0;
  const META_RE = /^[A-Za-z][^,;]*:\s*.+/;
  while (i < Math.min(lines.length, 20)) {
    const line = lines[i].trim();
    if (!line) { i++; continue; }
    const fields = line.split(delimiter).filter(f => f.trim());
    if (META_RE.test(line) || fields.length < 2) {
      i++;
    } else {
      break;
    }
  }
  return { cleanText: lines.slice(i).join('\n'), skippedCount: i };
}
```

#### Expanded Column Patterns

```typescript
const CONCENTRATION_PATTERNS = [
  'concentration', 'conc', 'conc_um', 'dose', 'dose_um', 'dose_nm',
  'drug_conc', 'drug_concentration', '[drug]', 'treatment', 'µm', 'nm', 'mm',
];

const VIABILITY_PATTERNS = [
  'viability', 'response', 'signal', 'fluorescence', 'luminescence',
  'od', 'absorbance', 'rfu', 'rlu', 'od490', 'od570', 'ctg',
  'raw_value', 'raw_data', 'measurement', 'intensity', 'counts', '% viability',
];
```

Unit detection inspects the matched concentration column name:
- Contains `nm` (case-insensitive, not part of `mm`) → `'nM'`
- Contains `um` or `µm` → `'µM'`
- Contains `mm` → `'mM'`

#### Column Selector Fallback

When both pattern matching and the numeric-column fallback fail, `parseCSV` returns a `{ kind: 'column-selection', ... }` object instead of throwing. `usePipeline` detects this return type and transitions to the `column-selection` stage.

Column previews are built by taking the first 5 non-empty values from each column in the parsed rows.

#### Replicate Averaging

After row extraction, rows are grouped by concentration using a relative tolerance of 0.1%:

```typescript
function groupByConcentration(
  data: RawDataPoint[],
  tolerance = 0.001
): Map<number, RawDataPoint[]> {
  const groups = new Map<number, RawDataPoint[]>();
  for (const point of data) {
    let matched = false;
    for (const [key] of groups) {
      if (Math.abs(point.concentration - key) / key <= tolerance) {
        groups.get(key)!.push(point);
        matched = true;
        break;
      }
    }
    if (!matched) groups.set(point.concentration, [point]);
  }
  return groups;
}
```

For each group, the averaged data point uses the arithmetic mean of viability values and the group's representative concentration (the first seen). The `rowIndex` of the averaged point is set to the minimum `rowIndex` in the group.

### 3. `ColumnSelectorPanel` Component

```typescript
interface ColumnSelectorPanelProps {
  headers: string[];
  columnPreviews: Record<string, string[]>;
  onConfirm: (concentrationColumn: string, signalColumn: string) => void;
  onCancel: () => void;
}
```

The panel renders two `<select>` elements (one for concentration, one for signal), each listing all available headers. Each option shows the header name and a preview of its first 5 values. A validation error is shown inline if the same column is selected for both. The "Analyze" button is disabled until both selections are distinct.

Suggestions are computed by scoring each header against the concentration and viability pattern lists (partial match count), and the highest-scoring header for each type is pre-selected as the default option.

### 4. `usePipeline` Hook Extensions

```typescript
interface UsePipelineReturn {
  // existing:
  state: PipelineStage;
  uploadFile: (file: File) => void;
  setControls: (controls: ControlValues) => void;
  runDemo: (file: File, controls: ControlValues) => void;
  reset: () => void;
  // new:
  selectColumns: (concentrationColumn: string, signalColumn: string) => void;
}
```

`selectColumns` retrieves the `rawCsv` and `file` from the current `column-selection` state, then calls `parseCSV` with `columnOverrides`. On success it transitions to `parsed`; on failure it transitions to `error`.

### 5. Animation Implementation

#### `useCountUp` Hook (`src/hooks/useCountUp.ts`)

```typescript
function useCountUp(target: number, duration = 600): number
```

- Checks `window.matchMedia('(prefers-reduced-motion: reduce)').matches` on mount; if true, returns `target` immediately.
- Otherwise, uses `requestAnimationFrame` with an ease-out cubic function: `t => 1 - Math.pow(1 - t, 3)`.
- Resets and re-runs whenever `target` changes.
- Returns the current animated value as a number; the caller formats it.

#### CSS Keyframes (`src/app/globals.css`)

```css
@keyframes marchingAnts {
  to { stroke-dashoffset: -20px; }
}

@keyframes cellFlash {
  0%   { background-color: rgba(20, 184, 166, 0.15); }
  100% { background-color: transparent; }
}
```

#### Demo Card Hover (`DemoSelector.tsx`)

Added to the card `<button>`:
```
motion-safe:hover:-translate-y-0.5
motion-safe:hover:shadow-[0_0_12px_rgba(20,184,166,0.15)]
hover:border-teal-600/60
motion-safe:active:scale-[0.97]
transition-all duration-150
```

The `motion-safe:` prefix ensures translate, shadow, and scale are suppressed when `prefers-reduced-motion` is active. The border color change (`hover:border-teal-600/60`) is not wrapped in `motion-safe:` because color changes are safe for vestibular sensitivity.

#### Upload Zone Marching Ants (`UploadZone.tsx`)

When `effectiveState === 'drag-hover'`, an `<svg>` overlay is rendered inside the upload zone with a `<rect>` using `stroke-dasharray="8 4"`. The animation class `animate-[marchingAnts_1s_linear_infinite]` is applied conditionally, wrapped in `motion-safe:`.

#### Parameter Cell Entrance (`ResultsPanel.tsx`)

Each `ParameterCell` receives an `index` prop (0–3). The animation is applied via inline style:

```tsx
style={{
  animationDelay: `${index * 60}ms`,
}}
className="motion-safe:animate-[cellFlash_400ms_ease-out_both] ..."
```

The `both` fill mode ensures the cell starts at the teal-tinted background before the animation begins.

#### IC50 Count-Up (`ResultsPanel.tsx`)

```tsx
const animatedIC50 = useCountUp(ic50, 600);
// Display: formatConcentration(animatedIC50)
// Unit suffix rendered separately, appears immediately
```

#### Chart Data Point Hover Scale (`DoseResponseChart.tsx`)

A custom `shape` prop on `<Scatter>` renders an SVG `<circle>`. Hover state is tracked with `useState<number | null>(null)` (storing the hovered point index). The circle uses:

```tsx
<circle
  r={hoveredIndex === index ? r * 1.6 : r}
  style={{ transition: 'r 100ms ease-out' }}
  onMouseEnter={() => setHoveredIndex(index)}
  onMouseLeave={() => setHoveredIndex(null)}
/>
```

For reduced-motion, the `transition` style is omitted when `prefersReducedMotion` is true (checked once on mount via `matchMedia`).

#### Collapsible Sections (`ResultsPanel.tsx`)

The existing `grid-template-rows: 0fr → 1fr` trick is already in place. The transition duration is updated to `250ms ease-out` for open and `200ms ease-in` for close by applying different classes based on the open state:

```tsx
className={`grid ${open ? 'transition-[grid-template-rows] duration-250 ease-out' : 'transition-[grid-template-rows] duration-200 ease-in'}`}
```

The chevron `rotate-180` transition uses the same duration as the content.

#### Button Press State

All interactive buttons receive `motion-safe:active:scale-[0.97]`. The existing `transition-all duration-150` in `globals.css` covers the return animation.

---

## Error Handling

### Parser Error Taxonomy

| Code | Trigger | User Message |
|------|---------|--------------|
| `MISSING_COLUMNS` | Pattern match and numeric fallback both fail, but column-selection UI is not available (e.g. no headers at all) | "Could not identify concentration and signal columns. Headers found: [list]" |
| `INSUFFICIENT_DATA` | Fewer than 4 unique concentration points after replicate averaging | "Only N unique concentration points found after averaging replicates. At least 4 are required." |
| `NO_HEADER_ROW` | 20 metadata rows skipped with no valid header found | "No column header row found in the first 20 lines of the file." |
| `INVALID_EXTENSION` | File extension is not `.csv` | (unchanged) |

When `MISSING_COLUMNS` would be thrown but headers are available, the parser instead returns a `column-selection` result. The error code is only used when there are no headers at all (e.g. an empty file or a file with only metadata rows).

Error messages never include stack traces, internal field names, or module paths. The `details` field on `AppError` is for internal logging only and is not rendered in the UI.

### Column Selector Validation

- Same column selected for both → inline error: "Please select two different columns."
- No selection made → "Analyze" button disabled.
- After re-parse with overrides, if the selected columns still produce fewer than 4 valid rows → transitions to `error` stage with `INSUFFICIENT_DATA`.

---

## Testing Strategy

### Unit Tests

**`src/lib/csv-parser.ts`**
- `detectDelimiter`: comma-heavy files → `','`; semicolon-heavy files → `';'`; tie → `','`
- `stripMetadataRows`: files with 0, 1, 4, 20 metadata rows; file with 21 metadata rows (returns error)
- `groupByConcentration`: exact duplicates; values within 0.1% tolerance; values outside tolerance
- `averageReplicates`: 2 replicates → mean; 3 replicates → mean; single point → unchanged
- `identifyColumns`: each new pattern in `CONCENTRATION_PATTERNS` and `VIABILITY_PATTERNS`; `columnOverrides` bypass
- `extractUnit`: `Conc_uM` → `'µM'`; `Dose_nM` → `'nM'`; `Dose_mM` → `'mM'`; `Signal` → `undefined`
- Full `parseCSV` integration: cisplatin demo CSV → correct data; semicolon CSV → correct data; unrecognized columns → `column-selection` result

**`src/hooks/useCountUp.ts`**
- `prefers-reduced-motion: reduce` → returns `target` immediately
- Normal mode → starts at 0, reaches `target` after `duration` ms
- Target change → resets and re-animates

**`src/lib/demo-data.ts`**
- Each demo CSV: correct column headers, correct row count, metadata rows present, signal values in range, CV within spec

### Property-Based Tests

See Correctness Properties section below. Property tests use [fast-check](https://github.com/dubzzz/fast-check) and are configured to run a minimum of 100 iterations per property.

Each property test is tagged with a comment in the format:
```
// Feature: practical-improvements, Property N: <property text>
```

### Integration Tests

- Full pipeline with each demo dataset: `runDemo` → `complete` stage with IC50 in expected range
- Column selector flow: upload unrecognized CSV → `column-selection` stage → `selectColumns` → `complete` stage
- Semicolon CSV with comma decimals: full parse → correct numeric values

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Metadata-Skipping Idempotency

*For any* valid CSV text with N leading metadata rows (lines matching the key:value pattern or having fewer than 2 fields), parsing that text should produce the same `data` array as parsing the same text with those N rows removed.

**Validates: Requirements 5.1, 5.4**

### Property 2: Metadata Row Count Exclusion

*For any* CSV file with M metadata rows and N data rows, the `totalRowCount` in the `ParseResult` should equal N (the number of data rows), not N + M.

**Validates: Requirements 5.3**

### Property 3: Replicate Averaging Correctness

*For any* set of rows sharing the same concentration value C (within 0.1% relative tolerance), the signal value of the averaged data point should equal the arithmetic mean of the individual signal values in that group.

**Validates: Requirements 9.1, 9.3**

### Property 4: Replicate Count Recording

*For any* concentration group with K rows, `replicateCounts[C]` in the `ParseResult` should equal K.

**Validates: Requirements 9.3**

### Property 5: Delimiter Transparency

*For any* valid CSV content using commas as delimiters, replacing all field-delimiter commas with semicolons (while preserving quoted fields and decimal points) should produce a `ParseResult` with the same column names and the same numeric data values.

**Validates: Requirements 8.1, 8.2**

### Property 6: Concentration Unit Detection

*For any* column name containing the substring `nm` (case-insensitive, not part of `mm`), the `detectedUnit` in the `ParseResult` should be `'nM'`. For any column name containing `um` or `µm`, `detectedUnit` should be `'µM'`.

**Validates: Requirements 6.2, 6.3**

### Property 7: Column Override Bypass

*For any* CSV file and any valid pair of column names present in that file, when `columnOverrides` specifies those columns, the `ParseResult` should use exactly those columns regardless of whether they match any pattern in `CONCENTRATION_PATTERNS` or `VIABILITY_PATTERNS`.

**Validates: Requirements 10.5**

### Property 8: Reduced-Motion Count-Up

*For any* numeric target value, when `prefers-reduced-motion: reduce` is active, `useCountUp(target)` should return `target` immediately (on the first render, without waiting for any animation frame).

**Validates: Requirements 15.4, 19.2**

### Property 9: Demo Dataset Format Invariants

*For any* demo dataset in `DEMO_DATASETS`, the CSV content should satisfy all of the following simultaneously: (a) the first 4 lines match the key:value metadata pattern, (b) line 5 is a comma-delimited header row containing the required columns, (c) every data row's `Well_ID` value matches `[A-H][1-12]`, and (d) every data row's `Replicate` value is 1, 2, or 3.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

### Property 10: Pattern Recognition Completeness

*For any* column name that is an exact match or contains as a substring any string in `CONCENTRATION_PATTERNS` (case-insensitive), `findColumnByPattern` should return that column name. The same holds for `VIABILITY_PATTERNS`.

**Validates: Requirements 6.1, 6.4, 7.1, 7.2**
