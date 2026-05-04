# Implementation Plan: IC50 Dose-Response Calculator

## Overview

This plan implements a client-side IC50 Dose-Response Calculator as a Next.js application with TypeScript. The pipeline follows: Upload → Parse → Normalize → Fit → Visualize → Export. Each module is implemented as a pure, testable function orchestrated by a React reducer-based state machine. Property-based tests (fast-check) validate correctness properties, and unit tests cover edge cases.

## Tasks

- [x] 1. Project scaffolding and dependency setup
  - [x] 1.1 Initialize Next.js project with TypeScript and Tailwind CSS
    - Create Next.js app with `app/` router, TypeScript strict mode, and Tailwind CSS configured
    - Install runtime dependencies: `papaparse`, `ml-levenberg-marquardt`, `recharts`, `html-to-image`
    - Install dev dependencies: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `fast-check`, `jsdom`
    - Configure `vitest.config.ts` with jsdom environment and path aliases
    - Create the directory structure: `src/app/`, `src/components/`, `src/lib/`, `src/types/`, `src/hooks/`, `src/__tests__/`
    - _Requirements: 9.1, 9.3_

- [x] 2. TypeScript type definitions
  - [x] 2.1 Create shared type interfaces in `src/types/index.ts`
    - Define `RawDataPoint`, `NormalizedDataPoint`, `FourPLParameters`, `CurvePoint`, `ControlValues`
    - Define `FitWarning` discriminated union type (`extrapolation` | `poor-fit`)
    - Define `AppError` interface with `code`, `message`, `suggestion`, `details`
    - Define `ParseResult` interface with `headers`, `concentrationColumn`, `viabilityColumn`, `data`, `excludedRowCount`, `totalRowCount`
    - Define `NormalizeOptions` and `NormalizedResult` interfaces
    - Define `FitOptions` and `FitResult` interfaces
    - Define `InterpolateOptions` interface
    - Define `PipelineStage` discriminated union type for all pipeline states
    - Define `UploadZoneProps` interface
    - _Requirements: 2.1, 3.1, 4.1, 4.2, 4.5, 4.7_

- [x] 3. CSV parser module
  - [x] 3.1 Implement file extension validator in `src/lib/validators.ts`
    - Create `isValidCSVExtension(filename: string): boolean` that checks for `.csv` extension (case-insensitive)
    - _Requirements: 1.2_

  - [ ]* 3.2 Write property test for file extension validation
    - **Property 1: File Extension Validation**
    - **Validates: Requirements 1.2**

  - [x] 3.3 Implement CSV parser in `src/lib/csv-parser.ts`
    - Use PapaParse to parse CSV file contents
    - Implement column detection heuristic: match headers against known concentration patterns (`concentration`, `conc`, `dose`, `drug_conc`, `[drug]`, `µM`, `nM`, `mM`) and viability patterns (`viability`, `response`, `signal`, `fluorescence`, `luminescence`, `od`, `absorbance`, `% viability`)
    - Implement fallback: if exactly 2 numeric columns, assume first=concentration, second=viability
    - Validate rows: exclude rows with non-numeric values, count excluded rows
    - Return error if fewer than 4 valid data points remain
    - Return error identifying missing columns if neither concentration nor viability column found
    - Accept scientific notation and all numeric formats without rounding
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [ ]* 3.4 Write property test for column identification
    - **Property 2: Column Identification from Headers**
    - **Validates: Requirements 2.1**

  - [ ]* 3.5 Write property test for missing column error reporting
    - **Property 3: Missing Column Error Reporting**
    - **Validates: Requirements 2.2**

  - [ ]* 3.6 Write property test for invalid row exclusion counting
    - **Property 4: Invalid Row Exclusion Counting**
    - **Validates: Requirements 2.3**

  - [ ]* 3.7 Write property test for numeric parsing round-trip
    - **Property 5: Numeric Parsing Round-Trip**
    - **Validates: Requirements 2.4, 2.6**

  - [ ]* 3.8 Write unit tests for CSV parser
    - Test known CSV strings produce expected parse results
    - Test malformed inputs produce correct errors
    - Test scientific notation parsing
    - Test boundary: exactly 4 data points (minimum valid), 3 data points (error)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [x] 4. Normalizer module
  - [x] 4.1 Implement normalizer in `src/lib/normalizer.ts`
    - Implement `normalize(options: NormalizeOptions): NormalizedResult`
    - Apply formula: `((sample - negativeControl) / (positiveControl - negativeControl)) * 100`
    - Compute `logConcentration` as `Math.log10(concentration)` for each point
    - Return error if `positiveControl === negativeControl`
    - Do NOT clamp values outside 0–100% range
    - _Requirements: 3.1, 3.3, 3.4, 3.5_

  - [ ]* 4.2 Write property test for normalization formula correctness
    - **Property 6: Normalization Formula Correctness**
    - **Validates: Requirements 3.1, 3.3**

  - [ ]* 4.3 Write property test for normalization preserving out-of-range values
    - **Property 7: Normalization Preserves Out-of-Range Values**
    - **Validates: Requirements 3.5**

  - [ ]* 4.4 Write unit tests for normalizer
    - Test specific control/sample combinations produce expected percentages
    - Test equal controls produce error
    - Test values outside 0–100% are preserved
    - _Requirements: 3.1, 3.3, 3.4, 3.5_

- [x] 5. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Curve fitter module
  - [x] 6.1 Implement 4PL model function and R² computation in `src/lib/curve-fitter.ts`
    - Implement `fourPL(x: number, params: FourPLParameters): number` using the equation: `bottom + (top - bottom) / (1 + Math.pow(x / ic50, hillSlope))`
    - Implement `computeRSquared(observed: number[], predicted: number[]): number` using `1 - (SS_res / SS_tot)`
    - _Requirements: 4.1, 4.5_

  - [x] 6.2 Implement Levenberg-Marquardt curve fitting in `src/lib/curve-fitter.ts`
    - Implement `fitCurve(options: FitOptions): FitResult`
    - Compute initial parameter estimates: Top=max viability, Bottom=min viability, IC50=midpoint concentration, HillSlope=1.0
    - Configure ml-levenberg-marquardt: maxIterations=1000, damping=1.5, gradientDifference=1e-6, errorTolerance=1e-8
    - Return `converged: false` with error if optimization fails within maxIterations
    - Compute R² for the fitted model
    - Add `extrapolation` warning if IC50 falls outside tested concentration range
    - Add `poor-fit` warning if R² < 0.8
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 6.3 Write property test for 4PL fitting parameter recovery
    - **Property 8: 4PL Fitting Recovers Known Parameters**
    - **Validates: Requirements 4.1, 4.2, 4.6**

  - [ ]* 6.4 Write property test for R² computation correctness
    - **Property 9: R² Computation Correctness**
    - **Validates: Requirements 4.5**

  - [ ]* 6.5 Write property test for extrapolation warning detection
    - **Property 10: Extrapolation Warning Detection**
    - **Validates: Requirements 4.7**

  - [ ]* 6.6 Write unit tests for curve fitter
    - Test known 4PL datasets produce expected parameter recovery
    - Test convergence failure with pathological data
    - Test R² computation with known values
    - Test extrapolation warning triggers correctly
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

- [x] 7. Interpolator module
  - [x] 7.1 Implement curve interpolator in `src/lib/interpolator.ts`
    - Implement `interpolateCurve(options: InterpolateOptions): CurvePoint[]`
    - Generate points evenly spaced in log space between minConcentration and maxConcentration
    - Default to 200 points; ensure minimum of 100 points
    - Compute predicted viability using the 4PL model function for each point
    - _Requirements: 5.3_

  - [ ]* 7.2 Write property test for curve interpolation minimum points
    - **Property 11: Curve Interpolation Minimum Points**
    - **Validates: Requirements 5.3**

  - [ ]* 7.3 Write unit tests for interpolator
    - Test correct number of points generated
    - Test points are evenly spaced in log space
    - Test predicted values match 4PL equation
    - _Requirements: 5.3_

- [x] 8. Formatters and validators
  - [x] 8.1 Implement number formatters in `src/lib/formatters.ts`
    - Implement `formatSignificantFigures(value: number, sigFigs: number): string` that formats to exactly N significant figures
    - Implement `formatConcentration(value: number, unit?: string): string` for IC50 display with units
    - _Requirements: 6.2, 6.3_

  - [ ]* 8.2 Write property test for significant figures formatting
    - **Property 12: Significant Figures Formatting**
    - **Validates: Requirements 6.2**

  - [ ]* 8.3 Write property test for R² threshold warning
    - **Property 13: R² Threshold Warning**
    - **Validates: Requirements 6.4**

  - [ ]* 8.4 Write unit tests for formatters
    - Test specific numbers produce expected significant figure strings
    - Test edge cases: very small numbers, very large numbers, negative numbers, zero
    - _Requirements: 6.2, 6.3_

- [x] 9. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Pipeline state management hook
  - [x] 10.1 Implement `usePipeline` hook in `src/hooks/usePipeline.ts`
    - Implement reducer-based state machine with all `PipelineStage` transitions
    - Implement `uploadFile(file: File)`: validate extension → parse CSV → transition to `parsed` or `error`
    - Implement `setControls(controls: ControlValues)`: normalize data → fit curve → interpolate → transition to `complete` or `error`
    - Implement `reset()`: return to `idle` state, clear all intermediate data
    - Handle all error transitions preserving `previousStage` context
    - _Requirements: 1.4, 1.5, 8.5, 9.1_

  - [ ]* 10.2 Write unit tests for usePipeline hook
    - Test state transitions: idle → parsing → parsed → normalizing → complete
    - Test error transitions preserve previous stage
    - Test reset returns to idle
    - _Requirements: 1.4, 8.5_

- [x] 11. UI components
  - [x] 11.1 Implement UploadZone component in `src/components/UploadZone.tsx`
    - Implement drag-and-drop with `onDragEnter`, `onDragLeave`, `onDrop` handlers
    - Implement file browser dialog as fallback (hidden input with click trigger)
    - Display visual states: idle (dashed border), drag-hover (highlighted border), processing (spinner), error (red border + message)
    - Validate file extension on drop before calling `onFileAccepted`
    - _Requirements: 1.1, 1.2, 1.3, 1.6_

  - [x] 11.2 Implement ControlSelector component in `src/components/ControlSelector.tsx`
    - Display parsed column data summary
    - Provide inputs for specifying positive and negative control values
    - Validate that controls are different before submitting
    - Show inline error if controls are indistinguishable
    - _Requirements: 3.2, 3.4_

  - [x] 11.3 Implement DoseResponseChart component in `src/components/DoseResponseChart.tsx`
    - Use Recharts `ComposedChart` with `ScatterChart` overlay for data points and `LineChart` for fitted curve
    - Configure logarithmic x-axis (concentration) and linear y-axis (viability %)
    - Plot individual data points as distinct circle markers
    - Render fitted curve as smooth line from interpolated points
    - Annotate IC50 value with a reference line or marker
    - Implement tooltips showing exact concentration and viability on hover
    - Add axis labels with units and descriptive chart title
    - Implement zoom/pan via Recharts `Brush` component
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [x] 11.4 Implement ResultsPanel component in `src/components/ResultsPanel.tsx`
    - Display IC50, Hill Slope, Top, Bottom, and R² values formatted to 4 significant figures
    - Display IC50 with concentration unit
    - Show poor-fit warning when R² < 0.8
    - Show extrapolation warning when IC50 is outside tested range
    - Implement PNG export button using `html-to-image` to capture chart + results
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 11.5 Implement ErrorDisplay component in `src/components/ErrorDisplay.tsx`
    - Display error message in plain language (no stack traces)
    - Show suggestion text when available
    - For missing columns error, show expected CSV format example
    - For convergence failure, show possible causes
    - Include "Upload new file" action button that triggers pipeline reset
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 12. Main page assembly
  - [x] 12.1 Implement main page in `src/app/page.tsx`
    - Wire `usePipeline` hook to all components
    - Render UploadZone when stage is `idle` or `error`
    - Render ControlSelector when stage is `parsed`
    - Render DoseResponseChart and ResultsPanel when stage is `complete`
    - Render ErrorDisplay when stage is `error`
    - Show processing indicator during `parsing`, `normalizing`, and `fitting` stages
    - Apply minimalist layout with generous whitespace
    - _Requirements: 7.1, 7.2, 9.1_

- [x] 13. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 14. Styling and responsive design
  - [x] 14.1 Apply Tailwind styling and responsive layout
    - Apply clean sans-serif typeface with clear typographic hierarchy
    - Use subtle gradient accents without obscuring data
    - Maintain consistent color palette across all components
    - Ensure responsive layout works from 768px to 2560px viewport widths
    - Verify WCAG 2.1 Level AA contrast for all text and interactive elements
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

- [ ]* 15. Integration and component tests
  - [ ]* 15.1 Write component tests with React Testing Library
    - Test UploadZone state transitions (idle → drag-hover → processing → complete/error)
    - Test ResultsPanel renders all parameters correctly
    - Test ErrorDisplay shows messages without stack traces
    - Test ControlSelector validates control inputs
    - _Requirements: 1.6, 6.1, 8.4_

  - [ ]* 15.2 Write integration test for full pipeline
    - Test end-to-end: upload known CSV → verify final IC50 matches expected value
    - Test error recovery: upload invalid file → upload valid file without page refresh
    - _Requirements: 1.5, 8.5, 9.1_

- [x] 16. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation throughout implementation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- All computation is client-side; no backend infrastructure required
- The design uses TypeScript throughout; all implementations use TypeScript
