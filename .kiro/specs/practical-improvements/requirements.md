# Requirements Document

## Introduction

This document defines the requirements for three practical improvements to the IC50 Dose-Response Calculator:

1. **Realistic demo datasets** — replace the three existing demo CSVs with GDSC-style datasets that include plate metadata headers, well IDs, replicate columns, realistic signal magnitudes, and IC50 values matching published literature.
2. **Robust CSV parser** — extend the parser to handle real plate reader exports: metadata header blocks, expanded column name patterns, semicolon-delimited files, replicate averaging, and a column-selector fallback UI when auto-detection fails.
3. **UI micro-animations** — add purposeful hover states and entrance animations throughout the interface, consistent with the existing clinical design system and respecting `prefers-reduced-motion`.

All three areas are independent of each other and can be implemented in any order.

## Glossary

- **CSV_Parser**: The module (`src/lib/csv-parser.ts`) responsible for reading and validating uploaded CSV files
- **Demo_Dataset**: A bundled example CSV file and its associated metadata used to demonstrate the calculator without requiring a user-supplied file
- **GDSC**: Genomics of Drug Sensitivity in Cancer — a large-scale oncology drug screening database whose data format and concentration ranges are used as the realism benchmark for demo datasets
- **Metadata_Header**: One or more rows at the top of a plate reader CSV export containing instrument name, date, protocol, and plate ID — appearing before the actual column-header row
- **Well_ID**: A plate position identifier in the format `[A-P][1-24]` (e.g. `A1`, `H12`) used in 96-well and 384-well plate exports
- **Replicate**: A repeated measurement of the same compound at the same concentration on the same plate; typically 2–3 technical replicates per concentration point
- **Replicate_Averaging**: The process of computing the mean signal across all replicate rows that share the same concentration value, performed before normalization
- **Column_Selector**: A UI component displayed when the CSV_Parser cannot automatically identify the concentration and signal columns; it lists all available columns and lets the user designate which is which
- **RFU**: Relative Fluorescence Units — the signal unit for resazurin-based cell viability assays (typical range 10,000–100,000)
- **RLU**: Relative Luminescence Units — the signal unit for CellTiter-Glo luminescence assays (typical range 50,000–500,000)
- **OD**: Optical Density — the absorbance signal unit for MTT/MTS colorimetric assays (typical range 0.05–2.5)
- **4PL_Regression**: The 4-parameter logistic curve-fitting model used to compute IC50 values
- **Entrance_Animation**: A CSS animation that plays once when a UI element first appears in the DOM
- **Count_Up_Animation**: An animated numeric counter that increments from zero to a target value when an element first renders
- **Upload_Zone**: The drag-and-drop file input component (`src/components/UploadZone.tsx`)
- **Demo_Selector**: The component (`src/components/DemoSelector.tsx`) that renders the three demo dataset cards
- **Results_Panel**: The component (`src/components/ResultsPanel.tsx`) that displays IC50, fitted parameters, and collapsible detail sections
- **Dose_Response_Chart**: The Recharts-based chart component (`src/components/DoseResponseChart.tsx`)

---

## Requirements

### Requirement 1: Realistic Cisplatin / A2780 Demo Dataset

**User Story:** As an oncology researcher, I want the Cisplatin demo to look like a real GDSC plate reader export, so that I can immediately recognize the format and trust that the calculator handles real-world files.

#### Acceptance Criteria

1. THE Demo_Dataset for Cisplatin SHALL use a 9-point, 2-fold serial dilution concentration series with a maximum concentration of 10 µM and a minimum of approximately 0.039 µM (i.e. 10, 5, 2.5, 1.25, 0.625, 0.313, 0.156, 0.078, 0.039 µM)
2. THE Demo_Dataset for Cisplatin SHALL include three technical replicates per concentration point (27 data rows total)
3. THE Demo_Dataset for Cisplatin SHALL use MTT absorbance signal values in the range 0.05–2.5 OD units, with a positive-control mean of approximately 1.85 OD and a negative-control mean of approximately 0.08 OD
4. THE Demo_Dataset for Cisplatin SHALL include the columns: `Plate_ID`, `Well_ID`, `Compound`, `Conc_uM`, `OD570`, `Replicate`
5. THE Demo_Dataset for Cisplatin SHALL include a 4-row metadata header block before the column-header row, containing instrument name, date, protocol name, and plate ID
6. THE Demo_Dataset for Cisplatin SHALL include per-row signal noise such that the coefficient of variation across replicates is between 3% and 8%
7. WHEN the Cisplatin demo is loaded and processed, THE 4PL_Regression SHALL produce an IC50 value in the range 1.5–3.0 µM, consistent with published GDSC literature values for cisplatin against A2780 cells
8. THE Demo_Dataset for Cisplatin SHALL include a human-readable description identifying the instrument as a Tecan Infinite 200 PRO, the assay as a 72-hour MTT assay, and the cell line as A2780 ovarian carcinoma

### Requirement 2: Realistic Doxorubicin / MCF-7 Demo Dataset

**User Story:** As an oncology researcher, I want the Doxorubicin demo to reflect a real resazurin fluorescence export, so that I can verify the calculator handles RFU-scale signals and sub-micromolar IC50 values correctly.

#### Acceptance Criteria

1. THE Demo_Dataset for Doxorubicin SHALL use a 7-point, half-log (√10) dilution series with a maximum concentration of 10 µM and a minimum of approximately 0.003 µM (i.e. 10, 3.162, 1.0, 0.316, 0.1, 0.032, 0.010 µM)
2. THE Demo_Dataset for Doxorubicin SHALL include two technical replicates per concentration point (14 data rows total)
3. THE Demo_Dataset for Doxorubicin SHALL use resazurin fluorescence signal values in the range 10,000–100,000 RFU, with a positive-control mean of approximately 85,000 RFU and a negative-control mean of approximately 11,000 RFU
4. THE Demo_Dataset for Doxorubicin SHALL include the columns: `Plate_ID`, `Well_ID`, `Compound`, `Dose_uM`, `RFU`, `Replicate`
5. THE Demo_Dataset for Doxorubicin SHALL include a 4-row metadata header block before the column-header row, containing instrument name, date, protocol name, and plate ID
6. THE Demo_Dataset for Doxorubicin SHALL include per-row signal noise such that the coefficient of variation across replicates is between 4% and 9%
7. WHEN the Doxorubicin demo is loaded and processed, THE 4PL_Regression SHALL produce an IC50 value in the range 0.1–0.5 µM, consistent with published GDSC literature values for doxorubicin against MCF-7 cells
8. THE Demo_Dataset for Doxorubicin SHALL include a human-readable description identifying the instrument as a BioTek Synergy H1, the assay as a 48-hour resazurin assay, and the cell line as MCF-7 breast adenocarcinoma

### Requirement 3: Realistic Paclitaxel / HeLa Demo Dataset

**User Story:** As an oncology researcher, I want the Paclitaxel demo to reflect a real CellTiter-Glo luminescence export with nanomolar concentrations, so that I can verify the calculator handles RLU-scale signals and sub-10 nM IC50 values correctly.

#### Acceptance Criteria

1. THE Demo_Dataset for Paclitaxel SHALL use a 9-point, 3-fold serial dilution concentration series with a maximum concentration of 100 nM and a minimum of approximately 0.015 nM (i.e. 100, 33.3, 11.1, 3.70, 1.23, 0.412, 0.137, 0.046, 0.015 nM)
2. THE Demo_Dataset for Paclitaxel SHALL include three technical replicates per concentration point (27 data rows total)
3. THE Demo_Dataset for Paclitaxel SHALL use CellTiter-Glo luminescence signal values in the range 50,000–500,000 RLU, with a positive-control mean of approximately 380,000 RLU and a negative-control mean of approximately 52,000 RLU
4. THE Demo_Dataset for Paclitaxel SHALL include the columns: `Plate_ID`, `Well_ID`, `Compound`, `Dose_nM`, `CTG`, `Replicate`
5. THE Demo_Dataset for Paclitaxel SHALL include a 4-row metadata header block before the column-header row, containing instrument name, date, protocol name, and plate ID
6. THE Demo_Dataset for Paclitaxel SHALL include per-row signal noise such that the coefficient of variation across replicates is between 3% and 7%
7. WHEN the Paclitaxel demo is loaded and processed, THE 4PL_Regression SHALL produce an IC50 value in the range 2–8 nM, consistent with published GDSC literature values for paclitaxel against HeLa cells
8. THE Demo_Dataset for Paclitaxel SHALL include a human-readable description identifying the instrument as a PerkinElmer EnVision, the assay as a 72-hour CellTiter-Glo assay, and the cell line as HeLa cervical carcinoma

### Requirement 4: Demo Dataset File Format

**User Story:** As an oncology researcher, I want the demo CSV files to be structurally indistinguishable from real plate reader exports, so that I can use them as reference templates when preparing my own files.

#### Acceptance Criteria

1. THE Demo_Dataset CSV files SHALL each begin with a metadata header block of exactly 4 rows, where each row is a key-value pair in the format `Key: Value`, before the column-header row
2. THE Demo_Dataset CSV files SHALL use comma as the field delimiter
3. THE Demo_Dataset CSV files SHALL include a `Well_ID` column whose values follow the pattern `[A-H][1-12]` for 96-well plate layout
4. THE Demo_Dataset CSV files SHALL include a `Replicate` column containing integer values 1, 2, or 3
5. THE Demo_Dataset CSV files SHALL include a `Compound` column containing the drug name as a string
6. THE Demo_Dataset CSV files SHALL include a `Plate_ID` column containing a plate identifier string
7. WHEN a Demo_Dataset file is uploaded by a user (rather than loaded via the demo button), THE CSV_Parser SHALL successfully parse it and produce the same result as the demo button pathway

### Requirement 5: Parser — Metadata Header Skipping

**User Story:** As an oncology researcher, I want to upload CSV files exported directly from my plate reader software without pre-processing them, so that I can save time and avoid transcription errors.

#### Acceptance Criteria

1. WHEN a CSV file contains one or more leading rows that do not form a valid data table (i.e. rows where fewer than 2 fields are numeric or where the row matches a `Key: Value` metadata pattern), THE CSV_Parser SHALL skip those rows and treat the first row that contains recognizable column headers as the header row
2. THE CSV_Parser SHALL skip up to 20 leading non-data rows before concluding that no valid header row exists
3. WHEN the CSV_Parser skips metadata rows, THE CSV_Parser SHALL not include those rows in the `totalRowCount` or `excludedRowCount` reported to the user
4. WHEN a CSV file has no metadata header rows (i.e. the first row is already the column-header row), THE CSV_Parser SHALL parse it identically to the current behavior, with no regression

### Requirement 6: Parser — Expanded Concentration Column Recognition

**User Story:** As an oncology researcher, I want the calculator to recognize the concentration column regardless of how my plate reader software names it, so that I do not have to rename columns before uploading.

#### Acceptance Criteria

1. THE CSV_Parser SHALL recognize the following strings as concentration column headers (case-insensitive, partial match): `concentration`, `conc`, `conc_um`, `dose`, `dose_um`, `dose_nm`, `drug_conc`, `drug_concentration`, `[drug]`, `treatment`, `µm`, `nm`, `mm`
2. WHEN a concentration column header contains the substring `nm` (case-insensitive), THE CSV_Parser SHALL record the detected unit as nanomolar so that downstream components can display the correct unit label
3. WHEN a concentration column header contains the substring `um` or `µm` (case-insensitive), THE CSV_Parser SHALL record the detected unit as micromolar
4. THE CSV_Parser SHALL continue to recognize all concentration column patterns that were recognized before this change (no regression)

### Requirement 7: Parser — Expanded Signal Column Recognition

**User Story:** As an oncology researcher, I want the calculator to recognize the signal column regardless of whether my assay uses fluorescence, luminescence, or absorbance, so that I do not have to rename columns before uploading.

#### Acceptance Criteria

1. THE CSV_Parser SHALL recognize the following strings as signal column headers (case-insensitive, partial match): `viability`, `response`, `signal`, `fluorescence`, `luminescence`, `od`, `absorbance`, `rfu`, `rlu`, `od490`, `od570`, `ctg`, `raw_value`, `raw_data`, `measurement`, `intensity`, `counts`, `% viability`
2. THE CSV_Parser SHALL continue to recognize all signal column patterns that were recognized before this change (no regression)
3. WHEN both a concentration column and a signal column are identified by pattern matching, THE CSV_Parser SHALL not fall through to the numeric-column fallback

### Requirement 8: Parser — Semicolon Delimiter Support

**User Story:** As an oncology researcher using European locale plate reader software, I want to upload semicolon-delimited CSV files without converting them first, so that I can use the calculator directly with my instrument's exports.

#### Acceptance Criteria

1. WHEN a CSV file uses semicolons as field delimiters throughout, THE CSV_Parser SHALL detect the semicolon delimiter and parse the file correctly
2. WHEN a CSV file uses commas as field delimiters, THE CSV_Parser SHALL continue to parse it correctly (no regression)
3. WHEN a CSV file uses semicolons as delimiters and also uses commas as decimal separators (European number format, e.g. `1,25` meaning 1.25), THE CSV_Parser SHALL convert comma-decimal values to period-decimal values before numeric parsing
4. WHEN delimiter detection is ambiguous (the file contains both commas and semicolons), THE CSV_Parser SHALL prefer the delimiter that produces the greater number of columns in the header row

### Requirement 9: Parser — Replicate Averaging

**User Story:** As an oncology researcher, I want the calculator to automatically average replicate measurements at each concentration, so that I do not have to pre-process my data before uploading.

#### Acceptance Criteria

1. WHEN multiple rows in the parsed CSV share the same concentration value (within a relative tolerance of 0.1%), THE CSV_Parser SHALL average their signal values into a single data point before passing data to the Normalizer
2. THE Replicate_Averaging SHALL occur after metadata-header skipping and column identification, but before normalization
3. WHEN Replicate_Averaging is applied, THE CSV_Parser SHALL record the number of replicates averaged per concentration point and make this count available in the ParseResult for display in the data provenance panel
4. WHEN all rows at a given concentration have the same signal value (i.e. no replicates), THE CSV_Parser SHALL treat that concentration as a single data point with no averaging applied
5. WHEN Replicate_Averaging reduces the number of unique concentration points below 4, THE CSV_Parser SHALL return an INSUFFICIENT_DATA error

### Requirement 10: Parser — Column Selector Fallback UI

**User Story:** As an oncology researcher, I want to manually select which columns contain concentration and signal data when the calculator cannot detect them automatically, so that I can still analyze files with unusual column names.

#### Acceptance Criteria

1. WHEN the CSV_Parser cannot identify a concentration column or a signal column by pattern matching or numeric fallback, THE system SHALL display the Column_Selector component instead of an error
2. THE Column_Selector SHALL list all column headers found in the uploaded file as selectable options
3. THE Column_Selector SHALL require the user to designate exactly one column as the concentration column and exactly one column as the signal column before proceeding
4. THE Column_Selector SHALL display a preview of the first 5 values from each column to help the user identify the correct columns
5. WHEN the user confirms their column selection, THE CSV_Parser SHALL re-parse the file using the user-specified columns and proceed through the normal pipeline
6. THE Column_Selector SHALL display the headers that were found in the file alongside a suggestion of which columns might be concentration or signal based on partial numeric content
7. IF the user selects the same column for both concentration and signal, THEN THE Column_Selector SHALL display an inline validation error and prevent submission

### Requirement 11: Parser — Improved Error Messages for Column Detection Failure

**User Story:** As an oncology researcher, I want error messages that tell me exactly what headers were found and which ones might be the right columns, so that I can fix my file or select the correct columns quickly.

#### Acceptance Criteria

1. WHEN the CSV_Parser fails to identify required columns, THE error message SHALL include the complete list of headers found in the file
2. WHEN the CSV_Parser fails to identify required columns, THE error message SHALL suggest which headers are most likely to be the concentration column and which are most likely to be the signal column, based on partial pattern matching
3. WHEN the CSV_Parser fails to identify required columns and the Column_Selector is shown, THE Column_Selector SHALL display the same header list and suggestions inline rather than in a separate error panel
4. THE CSV_Parser SHALL not expose internal field names, stack traces, or module paths in any user-facing error message

### Requirement 12: Animation — Demo Card Hover State

**User Story:** As a researcher exploring the tool, I want the demo cards to respond visibly to hover, so that the interface feels polished and interactive.

#### Acceptance Criteria

1. WHEN a pointer device hovers over a Demo_Selector card, THE card SHALL translate upward by 2px and increase its border opacity to a teal-toned value within 150ms
2. WHEN a pointer device hovers over a Demo_Selector card, THE card SHALL display a subtle teal border glow (box-shadow) within 150ms
3. WHEN the pointer leaves a Demo_Selector card, THE card SHALL return to its resting state within 150ms
4. WHERE the user has enabled `prefers-reduced-motion`, THE Demo_Selector card SHALL omit the translate and glow transitions while retaining the color change

### Requirement 13: Animation — Upload Zone Drag-Hover Border

**User Story:** As a researcher dragging a file onto the upload zone, I want the dashed border to animate so that I receive clear visual confirmation that the drop target is active.

#### Acceptance Criteria

1. WHEN a file is dragged over the Upload_Zone, THE Upload_Zone SHALL animate its dashed border with a marching-ants (dash-offset) animation at a speed of approximately 20px per second
2. WHEN the file is dropped or the drag leaves the Upload_Zone, THE marching-ants animation SHALL stop immediately
3. WHERE the user has enabled `prefers-reduced-motion`, THE Upload_Zone SHALL display the drag-hover color change without the marching-ants animation

### Requirement 14: Animation — Parameter Cell Entrance

**User Story:** As a researcher viewing results for the first time, I want the parameter cells to animate in so that my attention is drawn to the new data.

#### Acceptance Criteria

1. WHEN the Results_Panel first renders (i.e. the pipeline transitions to the `complete` stage), THE four parameter cells (Hill Slope, Top, Bottom, R²) SHALL each play a highlight-sweep entrance animation lasting 400ms
2. THE highlight-sweep animation SHALL consist of a brief background-color flash from a teal-tinted value to the resting surface color
3. THE four cells SHALL animate with a staggered delay of 60ms between each cell (cell 1 at 0ms, cell 2 at 60ms, cell 3 at 120ms, cell 4 at 180ms)
4. WHERE the user has enabled `prefers-reduced-motion`, THE parameter cells SHALL render immediately without the entrance animation

### Requirement 15: Animation — IC50 Count-Up

**User Story:** As a researcher, I want the IC50 value to count up from zero when it first appears, so that the primary result is visually emphasized.

#### Acceptance Criteria

1. WHEN the IC50 value is first displayed in the Results_Panel, THE IC50 display SHALL animate from 0 to the final value over a duration of 600ms using an ease-out easing function
2. THE count-up animation SHALL operate on the numeric mantissa only; the unit suffix (e.g. `µM`, `nM`) SHALL appear immediately without animation
3. WHEN the IC50 value is in scientific notation, THE count-up animation SHALL animate the mantissa coefficient (e.g. from 0.00 to 2.47 in `2.47 × 10⁻⁶`)
4. WHERE the user has enabled `prefers-reduced-motion`, THE IC50 value SHALL appear at its final value immediately without the count-up animation

### Requirement 16: Animation — Chart Data Point Hover Scale

**User Story:** As a researcher inspecting the dose-response chart, I want data points to grow slightly on hover so that I can easily target them for the tooltip.

#### Acceptance Criteria

1. WHEN a pointer device hovers over a data point in the Dose_Response_Chart, THE data point marker SHALL scale to 1.6× its resting size within 100ms
2. WHEN the pointer leaves a data point, THE marker SHALL return to its resting size within 100ms
3. WHERE the user has enabled `prefers-reduced-motion`, THE data point SHALL not scale on hover but SHALL still display the tooltip

### Requirement 17: Animation — Collapsible Section Expand/Collapse

**User Story:** As a researcher, I want the collapsible sections in the Results_Panel to expand and collapse smoothly, so that the interface feels responsive and well-crafted.

#### Acceptance Criteria

1. WHEN a collapsible section in the Results_Panel is expanded, THE content SHALL animate from zero height to its natural height over 250ms using an ease-out easing function
2. WHEN a collapsible section is collapsed, THE content SHALL animate from its natural height to zero height over 200ms using an ease-in easing function
3. THE chevron icon on the expand/collapse button SHALL rotate 180° over the same duration as the content animation
4. WHERE the user has enabled `prefers-reduced-motion`, THE collapsible sections SHALL expand and collapse instantly without height animation, while the chevron rotation SHALL also be instant

### Requirement 18: Animation — Button Press State

**User Story:** As a researcher clicking buttons, I want a subtle press effect so that I receive tactile-like confirmation that my click registered.

#### Acceptance Criteria

1. WHEN a button in the application receives a `mousedown` or `touchstart` event, THE button SHALL scale to 0.97× its resting size within 80ms
2. WHEN the button receives a `mouseup` or `touchend` event, THE button SHALL return to 1.0× scale within 80ms
3. THE press animation SHALL apply to all interactive buttons: demo cards, the export PNG button, the expand/collapse buttons, and the "Analyze another file" reset button
4. WHERE the user has enabled `prefers-reduced-motion`, THE button press scale SHALL be omitted

### Requirement 19: Animation — Reduced Motion Compliance

**User Story:** As a researcher with vestibular or motion sensitivity, I want all animations to be suppressed when I have enabled the reduced-motion system preference, so that the tool is accessible and does not cause discomfort.

#### Acceptance Criteria

1. THE system SHALL implement all animations using CSS `@media (prefers-reduced-motion: reduce)` overrides or the equivalent JavaScript `window.matchMedia('(prefers-reduced-motion: reduce)')` check
2. WHEN `prefers-reduced-motion` is enabled, THE system SHALL suppress all translate, scale, count-up, marching-ants, and highlight-sweep animations defined in Requirements 12–18
3. WHEN `prefers-reduced-motion` is enabled, THE system SHALL retain color-change transitions (hover border color, hover background color) as these do not cause motion discomfort
4. THE system SHALL not require any user action within the application to activate reduced-motion behavior; it SHALL respond automatically to the OS-level preference
