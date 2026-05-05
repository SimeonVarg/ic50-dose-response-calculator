# Implementation Plan: Practical Improvements

## Overview

Three independent improvements implemented in sequence: realistic GDSC-style demo datasets, a more robust CSV parser with a column-selector fallback UI, and purposeful UI micro-animations. Each group is self-contained and can be reviewed independently. The final group verifies the whole feature end-to-end.

## Tasks

---

### Group 1 — Realistic Demo Datasets

- [x] 1. Update `DemoDataset` interface and replace demo CSV content in `src/lib/demo-data.ts`
  - [x] 1.1 Update the `DemoDataset` interface in `src/lib/demo-data.ts`
    - Rename `description` → `assayDescription`; remove `expectedIC50`
    - Add `assayDescription: string` field
    - Update all three dataset objects to use the new field name
    - _Requirements: 4.1_

  - [x] 1.2 Write the Cisplatin / A2780 CSV content
    - 4-row metadata header block: `Instrument: Tecan Infinite 200 PRO`, `Date: 2024-03-15`, `Protocol: 72h MTT Assay`, `Plate_ID: PLT-CIS-001`
    - Column header row: `Plate_ID,Well_ID,Compound,Conc_uM,OD570,Replicate`
    - 9-point 2-fold dilution series: 10, 5, 2.5, 1.25, 0.625, 0.313, 0.156, 0.078, 0.039 µM
    - 3 replicates per concentration (27 data rows); well IDs A1–C9 pattern
    - OD570 signal range 0.05–2.5; positive control ~1.85, negative control ~0.08
    - Apply deterministic per-replicate noise (seed = well row index × column index) so CV is 3–8%
    - Update `positiveControl: 1.85`, `negativeControl: 0.08`, `concentrationUnit: 'µM'`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 1.3 Write the Doxorubicin / MCF-7 CSV content
    - 4-row metadata header block: `Instrument: BioTek Synergy H1`, `Date: 2024-04-02`, `Protocol: 48h Resazurin Assay`, `Plate_ID: PLT-DOX-001`
    - Column header row: `Plate_ID,Well_ID,Compound,Dose_uM,RFU,Replicate`
    - 7-point half-log (√10) dilution series: 10, 3.162, 1.0, 0.316, 0.1, 0.032, 0.010 µM
    - 2 replicates per concentration (14 data rows)
    - RFU signal range 10,000–100,000; positive control ~85,000, negative control ~11,000
    - Apply deterministic per-replicate noise so CV is 4–9%
    - Update `positiveControl: 85000`, `negativeControl: 11000`, `concentrationUnit: 'µM'`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.8, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 1.4 Write the Paclitaxel / HeLa CSV content
    - 4-row metadata header block: `Instrument: PerkinElmer EnVision`, `Date: 2024-05-10`, `Protocol: 72h CellTiter-Glo Assay`, `Plate_ID: PLT-PAC-001`
    - Column header row: `Plate_ID,Well_ID,Compound,Dose_nM,CTG,Replicate`
    - 9-point 3-fold dilution series: 100, 33.3, 11.1, 3.70, 1.23, 0.412, 0.137, 0.046, 0.015 nM
    - 3 replicates per concentration (27 data rows)
    - CTG luminescence range 50,000–500,000 RLU; positive control ~380,000, negative control ~52,000
    - Apply deterministic per-replicate noise so CV is 3–7%
    - Update `positiveControl: 380000`, `negativeControl: 52000`, `concentrationUnit: 'nM'`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.8, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 1.5 Update `DemoSelector.tsx` to use `assayDescription` instead of `description`
    - Replace any reference to `dataset.description` or `dataset.expectedIC50` with `dataset.assayDescription`
    - _Requirements: 4.7_

  - [ ]* 1.6 Write unit tests for demo dataset format invariants in `src/__tests__/demo-data.test.ts`
    - For each of the three datasets: assert metadata row count = 4, assert each metadata row matches `/^[A-Za-z][^,]*:\s*.+/`, assert header row contains required columns, assert data row count matches spec (27, 14, 27), assert `Well_ID` values match `[A-H][1-9]` pattern, assert `Replicate` values are 1–3
    - **Property 9: Demo Dataset Format Invariants**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4**

---

### Group 2 — CSV Parser Robustness

- [x] 2. Extend types in `src/types/index.ts`
  - [x] 2.1 Add new fields to `ParseResult`
    - Add `detectedUnit?: 'µM' | 'nM' | 'mM'`
    - Add `replicateCounts?: Record<number, number>`
    - Add `metadataRowsSkipped?: number`
    - _Requirements: 6.2, 6.3, 9.3_

  - [x] 2.2 Add the `column-selection` variant to `PipelineStage`
    - Add `| { stage: 'column-selection'; headers: string[]; columnPreviews: Record<string, string[]>; rawCsv: string; file: File }` to the `PipelineStage` union in `src/types/index.ts`
    - _Requirements: 10.1_

  - [x] 2.3 Update `ParseCSVOptions` to accept column overrides
    - Add `columnOverrides?: { concentrationColumn: string; viabilityColumn: string }` to the options object accepted by `parseCSV` in `src/lib/csv-parser.ts` (type can be inline or extracted)
    - _Requirements: 10.5_

- [x] 3. Refactor `src/lib/csv-parser.ts` — delimiter detection and metadata skipping
  - [x] 3.1 Implement `detectDelimiter(text: string): ',' | ';'`
    - Count commas and semicolons across the first 5 non-empty lines
    - Return `';'` only when semicolons strictly outnumber commas; otherwise return `','`
    - Export as a named function for unit testing
    - _Requirements: 8.1, 8.2, 8.4_

  - [ ]* 3.2 Write unit tests for `detectDelimiter` in `src/__tests__/csv-parser.test.ts`
    - Comma-heavy file → `','`; semicolon-heavy file → `';'`; tie → `','`; single-column file → `','`
    - **Validates: Requirements 8.1, 8.2, 8.4**

  - [x] 3.3 Implement `stripMetadataRows(text: string, delimiter: ',' | ';'): { cleanText: string; skippedCount: number }`
    - Skip lines matching `/^[A-Za-z][^,;]*:\s*.+/` (key:value) or lines with fewer than 2 non-empty fields after splitting by delimiter
    - Skip up to 20 consecutive leading lines; stop at the first line that fails both conditions
    - Return `{ cleanText, skippedCount }` where `cleanText` starts at the first non-metadata line
    - If 20 lines are skipped without finding a header, throw `AppError` with code `NO_HEADER_ROW`
    - Export as a named function for unit testing
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 3.4 Write unit tests for `stripMetadataRows` in `src/__tests__/csv-parser.test.ts`
    - 0 metadata rows → `skippedCount: 0`, `cleanText` unchanged
    - 1, 4, 20 metadata rows → correct `skippedCount` and `cleanText`
    - 21 metadata rows → throws `NO_HEADER_ROW`
    - File with no metadata (plain CSV) → no regression
    - **Property 1: Metadata-Skipping Idempotency** — parsing text with N metadata rows produces the same `data` array as parsing the same text with those rows removed
    - **Property 2: Metadata Row Count Exclusion** — `totalRowCount` equals data rows only, not metadata rows
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4**

  - [x] 3.5 Implement European decimal normalisation inside `parseCSV`
    - After detecting a semicolon delimiter, scan each token in each row; replace commas with periods in tokens matching `/^\d+,\d+$/` before numeric parsing
    - _Requirements: 8.3_

- [x] 4. Refactor `src/lib/csv-parser.ts` — expanded patterns, unit detection, replicate averaging
  - [x] 4.1 Expand `CONCENTRATION_PATTERNS` and `VIABILITY_PATTERNS` constants
    - Concentration: add `'conc_um'`, `'dose_um'`, `'dose_nm'`, `'drug_concentration'`, `'treatment'`
    - Viability: add `'rfu'`, `'rlu'`, `'od490'`, `'od570'`, `'ctg'`, `'raw_value'`, `'raw_data'`, `'measurement'`, `'intensity'`, `'counts'`
    - _Requirements: 6.1, 6.4, 7.1, 7.2_

  - [ ]* 4.2 Write unit tests for expanded pattern recognition in `src/__tests__/csv-parser.test.ts`
    - For each newly added pattern string, assert `findColumnByPattern([pattern], CONCENTRATION_PATTERNS)` returns the header
    - Same for viability patterns
    - **Property 10: Pattern Recognition Completeness**
    - **Validates: Requirements 6.1, 6.4, 7.1, 7.2**

  - [x] 4.3 Implement `extractUnit(columnName: string): 'µM' | 'nM' | 'mM' | undefined`
    - `nm` (case-insensitive, not part of `mm`) → `'nM'`
    - `um` or `µm` → `'µM'`
    - `mm` → `'mM'`
    - No match → `undefined`
    - Export as a named function for unit testing
    - _Requirements: 6.2, 6.3_

  - [ ]* 4.4 Write unit tests for `extractUnit` in `src/__tests__/csv-parser.test.ts`
    - `'Conc_uM'` → `'µM'`; `'Dose_nM'` → `'nM'`; `'Dose_mM'` → `'mM'`; `'Signal'` → `undefined`; `'Conc_nm'` → `'nM'`
    - **Property 6: Concentration Unit Detection**
    - **Validates: Requirements 6.2, 6.3**

  - [x] 4.5 Implement `groupByConcentration` and `averageReplicates` functions
    - `groupByConcentration(data: RawDataPoint[], tolerance = 0.001): Map<number, RawDataPoint[]>` — group rows whose concentrations differ by ≤ 0.1% relative
    - `averageReplicates(data: RawDataPoint[]): { averaged: RawDataPoint[]; replicateCounts: Record<number, number> }` — for each group, compute arithmetic mean of viability; use the group's first concentration as the representative key; set `rowIndex` to the minimum in the group
    - Export both as named functions for unit testing
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [ ]* 4.6 Write unit tests for `groupByConcentration` and `averageReplicates` in `src/__tests__/csv-parser.test.ts`
    - Exact duplicates → single group; values within 0.1% → same group; values outside 0.1% → separate groups
    - 2 replicates → mean; 3 replicates → mean; single point → unchanged; `replicateCounts` correct
    - **Property 3: Replicate Averaging Correctness** — averaged viability equals arithmetic mean of group
    - **Property 4: Replicate Count Recording** — `replicateCounts[C]` equals group size K
    - **Validates: Requirements 9.1, 9.3, 9.4**

- [x] 5. Wire new parser stages into `parseCSV` and update `identifyColumns`
  - [x] 5.1 Update `identifyColumns` to support `columnOverrides` and return a `'needs-selection'` sentinel
    - When `columnOverrides` is provided, bypass all pattern matching and return those columns directly
    - When pattern matching and numeric fallback both fail but headers exist, return `'needs-selection'` instead of throwing
    - When no headers exist at all, throw `MISSING_COLUMNS` as before
    - _Requirements: 10.1, 10.5, 11.1, 11.2_

  - [x] 5.2 Update the main `parseCSV` function to use all new sub-functions
    - Call `detectDelimiter` → `stripMetadataRows` → PapaParse with detected delimiter → `identifyColumns` → `extractUnit` → row validation → `averageReplicates` → minimum-points check
    - When `identifyColumns` returns `'needs-selection'`, build `columnPreviews` (first 5 non-empty values per column) and return `{ kind: 'column-selection', headers, columnPreviews, rawCsv }` instead of a `ParseResult`
    - Populate `metadataRowsSkipped`, `detectedUnit`, and `replicateCounts` on the returned `ParseResult`
    - _Requirements: 5.1, 5.2, 5.3, 6.2, 8.1, 9.1, 9.3, 10.1_

  - [ ]* 5.3 Write integration tests for `parseCSV` in `src/__tests__/csv-parser.test.ts`
    - Cisplatin demo CSV → `ParseResult` with correct column names, 9 averaged data points, `metadataRowsSkipped: 4`, `detectedUnit: 'µM'`
    - Semicolon-delimited CSV with comma decimals → correct numeric values
    - Unrecognized columns → returns `{ kind: 'column-selection', ... }` (not a throw)
    - `columnOverrides` provided → uses those columns regardless of patterns
    - **Property 5: Delimiter Transparency** — comma CSV and semicolon equivalent produce same `ParseResult`
    - **Property 7: Column Override Bypass**
    - **Validates: Requirements 5.1, 8.1, 8.3, 10.5_

- [x] 6. Update `usePipeline.ts` to handle `column-selection` stage
  - [x] 6.1 Update `uploadFile` and `runDemo` to handle the `column-selection` return from `parseCSV`
    - After `parseCSV` resolves, check if the result has `kind === 'column-selection'`
    - If yes, transition to `{ stage: 'column-selection', headers, columnPreviews, rawCsv, file }`
    - If no, continue with existing `parsed` transition
    - _Requirements: 10.1_

  - [x] 6.2 Add `selectColumns(concentrationColumn: string, signalColumn: string): void` to `usePipeline`
    - Read `rawCsv` and `file` from the current `column-selection` state
    - Call `parseCSV({ file, columnOverrides: { concentrationColumn, viabilityColumn: signalColumn } })`
    - On success, transition to `parsed`; on failure, transition to `error`
    - Export `selectColumns` in the `UsePipelineReturn` interface
    - _Requirements: 10.5_

- [x] 7. Create `src/components/ColumnSelectorPanel.tsx`
  - [x] 7.1 Implement the `ColumnSelectorPanel` component
    - Props: `headers: string[]`, `columnPreviews: Record<string, string[]>`, `onConfirm: (concentrationColumn: string, signalColumn: string) => void`, `onCancel: () => void`
    - Render two `<select>` elements: one for concentration column, one for signal column
    - Each `<option>` shows the header name and a preview of its first 5 values (e.g. `"Conc_uM — 10, 5, 2.5, 1.25, 0.625"`)
    - Pre-select the highest-scoring header for each type by scoring against `CONCENTRATION_PATTERNS` / `VIABILITY_PATTERNS` (partial match count)
    - Show inline validation error `"Please select two different columns."` when both selects have the same value
    - Disable the "Analyze" button until both selections are distinct
    - _Requirements: 10.2, 10.3, 10.4, 10.6, 10.7, 11.3_

  - [x] 7.2 Render `ColumnSelectorPanel` in `src/app/page.tsx`
    - Add a `state.stage === 'column-selection'` branch in the JSX
    - Pass `state.headers`, `state.columnPreviews`, `selectColumns` (from `usePipeline`), and `handleReset` as `onCancel`
    - _Requirements: 10.1_

---

### Group 3 — UI Micro-Animations

- [x] 8. Add CSS keyframes to `src/app/globals.css`
  - [x] 8.1 Add `@keyframes marchingAnts` for the upload zone drag-hover border
    - `to { stroke-dashoffset: -20px; }` — 20px per iteration at `1s linear infinite` gives ~20px/s
    - _Requirements: 13.1_

  - [x] 8.2 Add `@keyframes cellFlash` for the parameter cell entrance animation
    - `0% { background-color: rgba(20, 184, 166, 0.15); }` → `100% { background-color: transparent; }`
    - _Requirements: 14.1, 14.2_

- [x] 9. Implement `useCountUp` hook in `src/hooks/useCountUp.ts`
  - [x] 9.1 Create `src/hooks/useCountUp.ts`
    - Signature: `function useCountUp(target: number, duration = 600): number`
    - On mount, check `window.matchMedia('(prefers-reduced-motion: reduce)').matches`; if true, return `target` immediately without scheduling any animation frame
    - Otherwise, use `requestAnimationFrame` with an ease-out cubic easing: `t => 1 - Math.pow(1 - t, 3)`
    - Reset and re-run the animation whenever `target` changes
    - Return the current animated value as a number
    - _Requirements: 15.1, 15.2, 15.4, 19.1, 19.2_

  - [ ]* 9.2 Write unit tests for `useCountUp` in `src/__tests__/useCountUp.test.ts`
    - Mock `window.matchMedia` to return `matches: true` → hook returns `target` on first render
    - Mock `window.matchMedia` to return `matches: false` → hook starts at 0 and reaches `target` after `duration` ms (advance timers with `vi.useFakeTimers`)
    - Target change → animation resets
    - **Property 8: Reduced-Motion Count-Up**
    - **Validates: Requirements 15.4, 19.2**

- [x] 10. Apply hover animations to `src/components/DemoSelector.tsx`
  - [x] 10.1 Update the card `<button>` className in `DemoSelector.tsx`
    - Add `motion-safe:hover:-translate-y-0.5` and `motion-safe:hover:shadow-[0_0_12px_rgba(20,184,166,0.15)]`
    - Add `hover:border-teal-600/60` (not wrapped in `motion-safe:` — color change is safe)
    - Add `motion-safe:active:scale-[0.97]`
    - Ensure `transition-all duration-150` is present
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 18.1, 18.2, 18.3, 18.4_

- [x] 11. Apply marching-ants animation to `src/components/UploadZone.tsx`
  - [x] 11.1 Add an SVG overlay inside `UploadZone` for the drag-hover border
    - When `effectiveState === 'drag-hover'`, render an absolutely-positioned `<svg>` that fills the container (100% × 100%, `pointer-events: none`)
    - Inside the SVG, render a `<rect>` with `width="100%"` `height="100%"` `rx="8"` `fill="none"` `stroke="#14b8a6"` `strokeWidth="2"` `strokeDasharray="8 4"`
    - Apply `className="motion-safe:animate-[marchingAnts_1s_linear_infinite]"` to the `<rect>`
    - _Requirements: 13.1, 13.2, 13.3, 19.1, 19.2_

- [x] 12. Apply entrance animation and count-up to `src/components/ResultsPanel.tsx`
  - [x] 12.1 Add `index` prop to `ParameterCell` and apply `cellFlash` entrance animation
    - Update `ParameterCell` to accept `index: number`
    - Add `className="motion-safe:animate-[cellFlash_400ms_ease-out_both]"` to the cell's root `<div>`
    - Add `style={{ animationDelay: \`${index * 60}ms\` }}` so cells stagger at 0, 60, 120, 180ms
    - Pass `index={0..3}` to each `ParameterCell` in the grid
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 19.1, 19.2_

  - [x] 12.2 Apply `useCountUp` to the IC50 display in `ResultsPanel`
    - Import `useCountUp` from `@/hooks/useCountUp`
    - Call `const animatedIC50 = useCountUp(ic50, 600)` at the top of `ResultsPanel`
    - Replace `formatConcentration(ic50)` in the IC50 display with `formatConcentration(animatedIC50)`
    - _Requirements: 15.1, 15.2, 15.4_

  - [x] 12.3 Update collapsible section transitions in `ResultsPanel`
    - For the expand state, apply `transition-[grid-template-rows] duration-[250ms] ease-out`
    - For the collapse state, apply `transition-[grid-template-rows] duration-[200ms] ease-in`
    - Update the chevron `<svg>` transition to match the content duration (250ms open, 200ms close)
    - Wrap the `transition-*` classes in `motion-safe:` so reduced-motion users get instant expand/collapse
    - _Requirements: 17.1, 17.2, 17.3, 17.4_

  - [x] 12.4 Add `motion-safe:active:scale-[0.97]` to all interactive buttons in `ResultsPanel`
    - Apply to the "How was this calculated?" toggle, "View source data" toggle, and "Export PNG" button
    - Ensure `transition-all duration-150` is present on each
    - _Requirements: 18.1, 18.2, 18.3, 18.4_

- [x] 13. Apply hover scale to data points in `src/components/DoseResponseChart.tsx`
  - [x] 13.1 Replace the `shape="circle"` prop on `<Scatter>` with a custom shape component
    - Add `useState<number | null>(null)` for `hoveredIndex` at the chart component level
    - Check `window.matchMedia('(prefers-reduced-motion: reduce)').matches` once on mount; store in a ref
    - Render a custom `<circle>` that scales to `r * 1.6` when `hoveredIndex === index`
    - Apply `style={{ transition: 'r 100ms ease-out' }}` only when `prefersReducedMotion` is false
    - Attach `onMouseEnter` / `onMouseLeave` handlers to update `hoveredIndex`
    - _Requirements: 16.1, 16.2, 16.3, 19.1, 19.2_

- [x] 14. Apply button press state to remaining interactive elements in `src/app/page.tsx`
  - [x] 14.1 Add `motion-safe:active:scale-[0.97] transition-all duration-150` to the "Analyze another file" reset button
    - _Requirements: 18.1, 18.2, 18.3, 18.4_

---

### Group 4 — Verification

- [x] 15. TypeScript and build verification
  - [x] 15.1 Run `npx tsc --noEmit` and fix any type errors introduced by the new `PipelineStage` variant, updated `ParseResult`, updated `DemoDataset`, and `UsePipelineReturn` changes
    - Ensure `page.tsx` handles the `column-selection` stage without a TypeScript exhaustiveness error
    - Ensure `DemoSelector.tsx` compiles cleanly after the `assayDescription` rename
    - _Requirements: 4.7, 10.1_

  - [x] 15.2 Run `next build` (or `npx next build`) and confirm zero build errors
    - _Requirements: 1.7, 2.7, 3.7_

- [x] 16. Run the test suite and verify demo pipeline end-to-end
  - [x] 16.1 Run `npx vitest --run` and confirm all tests pass (including the new tests from Groups 1–3)
    - _Requirements: 1.7, 2.7, 3.7_

  - [x] 16.2 Manually verify each demo dataset produces an IC50 in the expected range
    - Cisplatin: IC50 in 1.5–3.0 µM
    - Doxorubicin: IC50 in 0.1–0.5 µM
    - Paclitaxel: IC50 in 2–8 nM
    - If any IC50 is out of range, adjust the signal values in `demo-data.ts` to shift the curve
    - _Requirements: 1.7, 2.7, 3.7_

  - [x] 16.3 Checkpoint — ensure all tests pass and ask the user if questions arise
    - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Groups 1, 2, and 3 are independent — they can be implemented in any order
- Group 4 must run after all other groups are complete
- Property tests use `fast-check` and should run a minimum of 100 iterations per property
- Each property test is tagged with a comment: `// Feature: practical-improvements, Property N: <property text>`
- The `column-selection` pipeline stage is fully recoverable — the user can always cancel back to idle
- All animation classes use `motion-safe:` prefix or equivalent JS `matchMedia` check; color-only transitions do not need `motion-safe:`
