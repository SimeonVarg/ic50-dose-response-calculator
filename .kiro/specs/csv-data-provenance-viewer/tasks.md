# Tasks: CSV Data Provenance Viewer

## Task 1 — Add `rawCsv` to `ParseResult` and thread it through the pipeline

**Files:** `src/types/index.ts`, `src/lib/csv-parser.ts`, `src/hooks/usePipeline.ts`, `src/app/page.tsx`

- [ ] Add `rawCsv: string` field to the `ParseResult` interface in `src/types/index.ts`
- [ ] In `src/lib/csv-parser.ts`, capture `const text = await file.text()` (already done) and include `rawCsv: text` in the returned `ParseResult` object
- [ ] Add `parseResult: ParseResult` and `controlValues: ControlValues` to the `complete` stage variant in `PipelineStage` (`src/types/index.ts`)
- [ ] In `src/hooks/usePipeline.ts`, update both the `setControls` and `runDemo` paths to include `parseResult` and `controlValues` in the `complete` state object
- [ ] In `src/app/page.tsx`, pass `state.parseResult` and `state.controlValues` as props to `<ResultsPanel>`

**Acceptance check:** TypeScript compiles with no errors; `state.parseResult.rawCsv` is accessible in the complete stage.

---

## Task 2 — Build `DataProvenancePanel` component

**File:** `src/components/DataProvenancePanel.tsx` (new file)

- [ ] Create the component with props: `parseResult: ParseResult`, `fitResult: FitResult`, `controlValues: ControlValues`
- [ ] Re-parse `parseResult.rawCsv` synchronously with PapaParse (`header: true, skipEmptyLines: true, dynamicTyping: false`) to get all rows including excluded ones
- [ ] Build `validRowIndices: Set<number>` from `parseResult.data.map(d => d.rowIndex)`
- [ ] Find `ic50RowIndex`: the `rowIndex` of the data point in `parseResult.data` whose concentration is closest to `fitResult.parameters.ic50`
- [ ] Determine if IC50 is extrapolated by checking `fitResult.warnings` for a warning with `type === 'extrapolation'`
- [ ] Render the **ControlCallout** above the table: two cells showing positive control value + label and negative control value + label
- [ ] Render the **table**:
  - `<caption>` with descriptive text for screen readers
  - `<thead>` with `<th scope="col">` for each header; append `(concentration)` or `(signal)` suffix to the relevant columns; apply teal/indigo header colour
  - Row number gutter as first column using `<th scope="row">`
  - `<tbody>` with one `<tr>` per row (up to 200); classify each row as valid, excluded, or ic50-nearest
  - Apply column-level cell highlight classes for concentration and signal columns
  - Dim excluded rows with `opacity-40`; show `excluded` badge in the row number cell
  - Show `≈ IC50` (teal) or `IC50 extrapolated` (amber) badge in the row number cell for the nearest row
- [ ] If total rows exceed 200, render a note below the table: "Showing 200 of {n} rows"
- [ ] Render the **Legend** below the table with colour swatches for concentration column and signal column; omit if both columns are the same (edge case)
- [ ] Apply all visual design styles from the design document

**Acceptance check:** Component renders without errors for all three demo datasets; excluded rows are visibly dimmed; IC50 row is annotated; column highlights are visible.

---

## Task 3 — Add "View source data" toggle to `ResultsPanel`

**File:** `src/components/ResultsPanel.tsx`

- [ ] Add `parseResult?: ParseResult` and `controlValues?: ControlValues` to `ResultsPanelProps`
- [ ] Add `const [sourceOpen, setSourceOpen] = useState(false)` state
- [ ] Add a "View source data" / "Hide source data" button below the "How was this calculated?" section, styled identically to the existing "How was this calculated?" button (same `inline-flex`, border, background, text classes)
- [ ] Wrap `<DataProvenancePanel>` in the same `grid-template-rows: 0fr → 1fr` CSS animation container used for the calculation details panel
- [ ] Only render the button and panel when both `parseResult` and `controlValues` are defined (guard with `&&`)
- [ ] Add a `<TableIcon>` SVG inline in the button (a simple 3×3 grid icon, consistent with the existing `DownloadIcon` and `ChevronIcon` style)

**Acceptance check:** Button appears below the calculation details button; clicking it smoothly expands/collapses the provenance panel; both panels can be open simultaneously.

---

## Task 4 — Verify accessibility

**Files:** `src/components/DataProvenancePanel.tsx`

- [ ] Confirm `<table>` has a `<caption>` element
- [ ] Confirm all column headers use `<th scope="col">`
- [ ] Confirm row number cells use `<th scope="row">`
- [ ] Confirm the expand/collapse button has `aria-expanded` set correctly
- [ ] Confirm column role is communicated via text (not colour alone) — header suffix `(concentration)` / `(signal)` is present
- [ ] Run a quick contrast check: teal-300 on teal-950/40 background and indigo-300 on indigo-950/30 background should meet WCAG AA for normal text at 11px (note: at very small sizes AA requires 4.5:1; adjust shades if needed)

**Acceptance check:** No accessibility violations for table structure; `aria-expanded` toggles correctly.
