# Requirements: CSV Data Provenance Viewer

## Introduction

After an IC50 calculation completes, users currently see a results panel and a chart but have no way to trace those results back to the raw data in their file. This feature adds a **Data Provenance** panel — a view of the original CSV file with visual highlights showing exactly which columns were used, which rows contributed to the fit, and which rows were excluded. It also surfaces the control values used for normalisation and annotates the row closest to the IC50.

The goal is scientific transparency: a researcher should be able to look at the raw numbers and understand every decision the pipeline made.

---

## Requirements

### Requirement 1: Preserve raw CSV text through the pipeline

**User Story:** As a researcher, I want the application to remember the original CSV text so it can be shown back to me after calculation.

#### Acceptance Criteria

1. WHEN a CSV file is parsed, THE pipeline SHALL retain the original raw CSV text string alongside the `ParseResult`.
2. THE raw CSV text SHALL be stored in the `ParseResult` type as a `rawCsv: string` field.
3. THE raw CSV text SHALL be passed through to the `complete` pipeline stage so it is available when results are displayed.
4. THE raw CSV text SHALL NOT be modified, trimmed, or re-serialised — it must reflect exactly what was in the uploaded file.

---

### Requirement 2: Data Provenance panel toggle

**User Story:** As a researcher, I want to optionally reveal the raw data view without it cluttering the default results layout.

#### Acceptance Criteria

1. THE results area SHALL include a **"View source data"** button styled consistently with the existing "How was this calculated?" button.
2. WHEN the button is clicked, THE Data Provenance panel SHALL expand below the results panel using the same CSS grid-rows animation pattern used elsewhere.
3. WHEN the panel is open, THE button label SHALL change to **"Hide source data"**.
4. THE panel SHALL be collapsed by default.

---

### Requirement 3: CSV table rendering

**User Story:** As a researcher, I want to see my raw CSV data rendered as a readable table, not as raw text.

#### Acceptance Criteria

1. THE panel SHALL render the CSV as an HTML table with one column per CSV header and one row per data row.
2. THE table SHALL display the original header names exactly as they appeared in the file.
3. THE table SHALL be horizontally scrollable if the number of columns exceeds the panel width.
4. THE table SHALL use a monospace font for all cell values.
5. THE table SHALL display a maximum of 200 rows; if the file contains more, a note SHALL indicate how many rows are not shown.
6. Row numbers (1-based, matching the original file row index) SHALL be shown in a fixed left column, styled as a gutter.

---

### Requirement 4: Column highlights

**User Story:** As a researcher, I want to immediately see which columns the parser selected for concentration and viability.

#### Acceptance Criteria

1. THE concentration column header and all its cells SHALL receive a distinct teal highlight (background tint + coloured header label).
2. THE viability/signal column header and all its cells SHALL receive a distinct violet/indigo highlight, visually distinct from the concentration column.
3. All other columns SHALL be rendered without highlight.
4. A legend below the table SHALL label what each highlight colour represents (e.g. "Concentration column", "Signal column").

---

### Requirement 5: Row-level status indicators

**User Story:** As a researcher, I want to see which rows were used in the fit and which were excluded.

#### Acceptance Criteria

1. Rows that contributed a valid data point to the fit SHALL be rendered normally (no special row styling beyond column highlights).
2. Rows that were excluded due to non-numeric values SHALL be visually dimmed (reduced opacity) and SHALL display a small inline badge reading **"excluded"**.
3. THE row number gutter SHALL use a muted colour for excluded rows.
4. IF zero rows were excluded, no exclusion UI SHALL be shown (no empty legend entries, no badges).

---

### Requirement 6: IC50 row annotation

**User Story:** As a researcher, I want to see which data row is closest to the calculated IC50 concentration.

#### Acceptance Criteria

1. THE row whose concentration value is numerically closest to the fitted IC50 SHALL be annotated with a small inline badge reading **"≈ IC50"**.
2. THE badge SHALL use the teal accent colour consistent with the IC50 display elsewhere in the UI.
3. IF the IC50 is extrapolated (outside the tested range), the annotation SHALL instead read **"IC50 extrapolated"** and use the amber warning colour.

---

### Requirement 7: Control value callout

**User Story:** As a researcher, I want to see the positive and negative control values that were used for normalisation, referenced back to the raw data.

#### Acceptance Criteria

1. Above the table, THE panel SHALL display a compact callout showing the positive control value and negative control value used for normalisation.
2. Each value SHALL be shown with its raw numeric value as it appeared in the CSV (or as entered by the user).
3. THE callout SHALL label each value clearly: **"Positive control (100% viability)"** and **"Negative control (0% viability)"**.
4. THE callout SHALL use the same flat, dense information style as the rest of the results panel.

---

### Requirement 8: Accessibility

#### Acceptance Criteria

1. THE table SHALL include a `<caption>` element describing its contents for screen readers.
2. Column header cells SHALL use `<th scope="col">` elements.
3. THE row number gutter cells SHALL use `<th scope="row">` elements.
4. Highlight colours SHALL NOT be the sole means of conveying information — column role SHALL also be indicated by the header label text (e.g. "(concentration)" appended to the header).
5. THE expand/collapse button SHALL have an `aria-expanded` attribute reflecting the current state.
