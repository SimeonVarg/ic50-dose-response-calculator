# Design Document: IC50 Dose-Response Calculator

## Overview

This document describes the technical design for a client-side IC50 Dose-Response Calculator built as a Next.js application. The tool enables oncology researchers to upload plate reader CSV data, compute IC50 values via 4-parameter logistic (4PL) regression, and visualize sigmoidal dose-response curves interactively — all within the browser with no backend dependencies.

The application follows a linear data pipeline: **Upload → Parse → Normalize → Fit → Visualize → Export**. Each stage is implemented as a pure, testable module orchestrated by React state management. The architecture prioritizes scientific correctness, computational transparency, and a professional user experience suitable for research environments.

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| CSV Parsing | PapaParse | Fastest in-browser CSV parser, handles edge cases (quoted fields, multiline), zero dependencies |
| Curve Fitting | ml-levenberg-marquardt | Mature Levenberg-Marquardt implementation for JS, supports custom model functions, configurable iterations |
| Charting | Recharts | React-native composable SVG charts, supports log scales, scatter + line overlays, tooltips, zoom via brush |
| State Management | React useState/useReducer | Sufficient for linear pipeline; no global state library needed |
| Styling | Tailwind CSS | Utility-first, responsive, consistent design system, minimal bundle |
| Export | html-to-image | Converts DOM/SVG chart to PNG for download |

## Architecture

```mermaid
graph TD
    A[Upload Zone] -->|File| B[CSV Parser]
    B -->|ParsedData| C[Normalizer]
    C -->|NormalizedData| D[Curve Fitter]
    D -->|FitResult| E[Chart Renderer]
    D -->|FitResult| F[Results Panel]
    F -->|Export| G[PNG Export]

    subgraph "Client-Side Pipeline"
        B
        C
        D
    end

    subgraph "Presentation Layer"
        A
        E
        F
        G
    end
```

### Data Flow Architecture

The application uses a unidirectional data flow with a reducer-based state machine tracking the current pipeline stage:

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> FileSelected: drop/select file
    FileSelected --> Parsing: valid extension
    FileSelected --> Error: invalid extension
    Parsing --> Parsed: success
    Parsing --> Error: parse failure
    Parsed --> Normalizing: controls specified
    Normalizing --> Normalized: success
    Normalizing --> Error: indistinguishable controls
    Normalized --> Fitting: sufficient data
    Fitting --> Complete: convergence
    Fitting --> Error: no convergence
    Error --> Idle: reset
    Complete --> Idle: new upload
```

## Components and Interfaces

### Module Decomposition

```
src/
├── app/
│   └── page.tsx                    # Main page component
├── components/
│   ├── UploadZone.tsx              # Drag-and-drop file upload
│   ├── ControlSelector.tsx         # Control row/value specification UI
│   ├── DoseResponseChart.tsx       # Interactive chart visualization
│   ├── ResultsPanel.tsx            # Fitted parameters display
│   └── ErrorDisplay.tsx            # Error messaging component
├── lib/
│   ├── csv-parser.ts              # CSV parsing and validation
│   ├── normalizer.ts              # Data normalization logic
│   ├── curve-fitter.ts            # 4PL regression fitting
│   ├── interpolator.ts            # Curve point generation
│   ├── formatters.ts              # Number formatting utilities
│   └── validators.ts             # Input validation utilities
├── types/
│   └── index.ts                   # Shared TypeScript interfaces
└── hooks/
    └── usePipeline.ts             # Pipeline state management hook
```

### Component Interfaces

#### UploadZone

```typescript
interface UploadZoneProps {
  onFileAccepted: (file: File) => void;
  onError: (error: AppError) => void;
  state: 'idle' | 'drag-hover' | 'processing' | 'error';
  errorMessage?: string;
}
```

#### CSV Parser Module

```typescript
interface ParseCSVOptions {
  file: File;
}

interface ParseResult {
  headers: string[];
  concentrationColumn: string;
  viabilityColumn: string;
  data: RawDataPoint[];
  excludedRowCount: number;
  totalRowCount: number;
}

function parseCSV(options: ParseCSVOptions): Promise<ParseResult>;
```

#### Normalizer Module

```typescript
interface NormalizeOptions {
  data: RawDataPoint[];
  positiveControl: number;
  negativeControl: number;
}

interface NormalizedResult {
  data: NormalizedDataPoint[];
}

function normalize(options: NormalizeOptions): NormalizedResult;
```

#### Curve Fitter Module

```typescript
interface FitOptions {
  data: NormalizedDataPoint[];
  maxIterations?: number; // default: 1000
}

interface FitResult {
  parameters: FourPLParameters;
  rSquared: number;
  converged: boolean;
  iterationsUsed: number;
  warnings: FitWarning[];
}

function fitCurve(options: FitOptions): FitResult;
```

#### Interpolator Module

```typescript
interface InterpolateOptions {
  parameters: FourPLParameters;
  minConcentration: number;
  maxConcentration: number;
  numPoints?: number; // default: 200
}

function interpolateCurve(options: InterpolateOptions): CurvePoint[];
```

### Pipeline State Hook

```typescript
type PipelineStage = 
  | { stage: 'idle' }
  | { stage: 'parsing'; file: File }
  | { stage: 'parsed'; result: ParseResult }
  | { stage: 'normalizing'; parseResult: ParseResult; controls: ControlValues }
  | { stage: 'normalized'; data: NormalizedDataPoint[]; parseResult: ParseResult }
  | { stage: 'fitting'; data: NormalizedDataPoint[] }
  | { stage: 'complete'; fitResult: FitResult; normalizedData: NormalizedDataPoint[]; curvePoints: CurvePoint[] }
  | { stage: 'error'; error: AppError; previousStage?: string };

function usePipeline(): {
  state: PipelineStage;
  uploadFile: (file: File) => void;
  setControls: (controls: ControlValues) => void;
  reset: () => void;
};
```

## Data Models

### Core Types

```typescript
/** Raw data point as parsed from CSV */
interface RawDataPoint {
  concentration: number;
  viability: number;
  rowIndex: number; // original CSV row for traceability
}

/** Normalized data point (viability as percentage) */
interface NormalizedDataPoint {
  concentration: number;       // in original units
  logConcentration: number;    // log10(concentration)
  viabilityPercent: number;    // normalized 0-100+ (not clamped)
}

/** 4-Parameter Logistic model parameters */
interface FourPLParameters {
  top: number;       // maximum asymptote (% viability at zero drug)
  bottom: number;    // minimum asymptote (% viability at max drug)
  ic50: number;      // inflection point concentration
  hillSlope: number; // steepness of the curve (Hill coefficient)
}

/** A point on the interpolated fitted curve */
interface CurvePoint {
  concentration: number;
  logConcentration: number;
  predictedViability: number;
}

/** Control values for normalization */
interface ControlValues {
  positiveControl: number; // 100% viability reference
  negativeControl: number; // 0% viability reference
}

/** Fit warnings */
type FitWarning = 
  | { type: 'extrapolation'; message: string; ic50: number; rangeMin: number; rangeMax: number }
  | { type: 'poor-fit'; message: string; rSquared: number };

/** Application error */
interface AppError {
  code: string;
  message: string;        // user-facing plain language
  suggestion?: string;    // actionable guidance
  details?: string;       // technical detail (not shown to user)
}
```

### 4PL Model Function

The 4-parameter logistic equation used throughout:

```
y = Bottom + (Top - Bottom) / (1 + (x / IC50)^HillSlope)
```

In code:

```typescript
function fourPL(x: number, params: FourPLParameters): number {
  const { top, bottom, ic50, hillSlope } = params;
  return bottom + (top - bottom) / (1 + Math.pow(x / ic50, hillSlope));
}
```

### Levenberg-Marquardt Fitting Strategy

The `ml-levenberg-marquardt` library requires:
1. A parametric function `(params) => (x) => y`
2. Initial parameter estimates
3. Data arrays `{ x: number[], y: number[] }`

**Initial parameter estimation heuristics:**
- `Top`: maximum observed viability value
- `Bottom`: minimum observed viability value
- `IC50`: concentration at the midpoint between Top and Bottom (interpolated from data)
- `HillSlope`: estimated from the slope at the midpoint, defaulting to 1.0

**Configuration:**
- `maxIterations`: 1000
- `damping`: 1.5 (initial damping factor)
- `gradientDifference`: 1e-6
- `errorTolerance`: 1e-8

**R² Calculation:**

```typescript
function computeRSquared(observed: number[], predicted: number[]): number {
  const mean = observed.reduce((a, b) => a + b, 0) / observed.length;
  const ssRes = observed.reduce((sum, y, i) => sum + (y - predicted[i]) ** 2, 0);
  const ssTot = observed.reduce((sum, y) => sum + (y - mean) ** 2, 0);
  return 1 - ssRes / ssTot;
}
```

### CSV Column Detection Strategy

The parser uses a heuristic approach to identify columns:

1. **Header matching**: Match column headers against known patterns:
   - Concentration: `concentration`, `conc`, `dose`, `drug_conc`, `[drug]`, `µM`, `nM`, `mM`
   - Viability: `viability`, `response`, `signal`, `fluorescence`, `luminescence`, `od`, `absorbance`, `% viability`
2. **Fallback**: If exactly 2 numeric columns exist, assume first is concentration, second is viability
3. **Ambiguity**: If multiple matches or no matches, prompt user to select columns

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: File Extension Validation

*For any* filename string, the file extension validator SHALL accept the file if and only if the filename ends with `.csv` (case-insensitive).

**Validates: Requirements 1.2**

### Property 2: Column Identification from Headers

*For any* CSV with headers containing recognized concentration and viability patterns, the parser SHALL correctly identify and return the matching column names.

**Validates: Requirements 2.1**

### Property 3: Missing Column Error Reporting

*For any* CSV whose headers do not contain a recognizable concentration column or viability column, the parser SHALL return an error that identifies specifically which required column type is missing.

**Validates: Requirements 2.2**

### Property 4: Invalid Row Exclusion Counting

*For any* CSV containing a mixture of rows with valid numeric values and rows with non-numeric values in concentration or viability columns, the parser SHALL exclude exactly the invalid rows and report a count equal to the number of excluded rows.

**Validates: Requirements 2.3**

### Property 5: Numeric Parsing Round-Trip

*For any* valid numeric value (integer, decimal, or scientific notation), writing it to CSV text and parsing it back SHALL produce a value equal to the original within floating-point precision (no rounding or truncation).

**Validates: Requirements 2.4, 2.6**

### Property 6: Normalization Formula Correctness

*For any* sample value, positive control, and negative control (where positive ≠ negative), the normalizer SHALL produce a result equal to `((sample - negative) / (positive - negative)) * 100`.

**Validates: Requirements 3.1, 3.3**

### Property 7: Normalization Preserves Out-of-Range Values

*For any* sample value that produces a normalized result outside the 0–100% range, the normalizer SHALL return that value without clamping.

**Validates: Requirements 3.5**

### Property 8: 4PL Fitting Recovers Known Parameters

*For any* synthetic dataset generated from a known 4PL curve (with small additive noise), the curve fitter SHALL recover parameters (Top, Bottom, IC50, HillSlope) within a reasonable tolerance of the true values.

**Validates: Requirements 4.1, 4.2, 4.6**

### Property 9: R² Computation Correctness

*For any* set of observed values and corresponding predicted values, the computed R² SHALL equal `1 - (SS_res / SS_tot)` where SS_res is the sum of squared residuals and SS_tot is the total sum of squares.

**Validates: Requirements 4.5**

### Property 10: Extrapolation Warning Detection

*For any* fitted model where the computed IC50 falls outside the minimum and maximum tested concentration values, the curve fitter SHALL include an extrapolation warning in its result.

**Validates: Requirements 4.7**

### Property 11: Curve Interpolation Minimum Points

*For any* valid concentration range and 4PL parameters, the interpolator SHALL generate at least 100 evenly-spaced (in log space) points between the minimum and maximum concentrations.

**Validates: Requirements 5.3**

### Property 12: Significant Figures Formatting

*For any* numeric value, formatting to 4 significant figures SHALL produce a string whose numeric interpretation has exactly 4 significant digits.

**Validates: Requirements 6.2**

### Property 13: R² Threshold Warning

*For any* R² value, the system SHALL flag a poor-fit warning if and only if R² < 0.8.

**Validates: Requirements 6.4**

## Error Handling

### Error Classification

| Error Code | Stage | User Message | Suggestion |
|-----------|-------|--------------|------------|
| `INVALID_EXTENSION` | Upload | "This file type is not supported." | "Please upload a .csv file." |
| `MISSING_COLUMNS` | Parse | "Could not find required columns: {list}" | "Expected headers like 'concentration' and 'viability'. Example: `concentration,viability`" |
| `INSUFFICIENT_DATA` | Parse | "Only {n} valid data points found. At least 4 are required." | "Check that your CSV contains numeric concentration and viability values." |
| `INDISTINGUISHABLE_CONTROLS` | Normalize | "Positive and negative control values are identical." | "Controls must have different values to calculate relative viability." |
| `CONVERGENCE_FAILURE` | Fit | "Could not fit a dose-response curve to this data." | "Possible causes: insufficient concentration range, non-sigmoidal data, or too few data points." |
| `EXTRAPOLATION` | Fit (warning) | "The IC50 ({value}) is outside your tested range ({min}–{max})." | "Consider testing additional concentrations to bracket the IC50." |
| `POOR_FIT` | Fit (warning) | "The model fit is poor (R² = {value})." | "Data may not follow a sigmoidal dose-response pattern." |

### Error Recovery Strategy

- All errors are non-fatal to the application — the user can always upload a new file
- The pipeline state machine transitions to `error` state, preserving the previous stage for context
- The `reset()` action returns to `idle` state, clearing all intermediate data
- Errors are displayed inline near the relevant UI section, not as modal dialogs
- No technical stack traces are ever shown to the user

## Testing Strategy

### Unit Tests (Vitest)

Unit tests cover specific examples and edge cases:

- **CSV Parser**: Known CSV strings → expected parse results; malformed inputs → correct errors
- **Normalizer**: Specific control/sample combinations → expected percentages; equal controls → error
- **Curve Fitter**: Known 4PL datasets → expected parameter recovery; pathological data → convergence error
- **Formatters**: Specific numbers → expected significant figure strings
- **Validators**: Boundary cases (0 data points, 3 data points, 4 data points)

### Property-Based Tests (fast-check)

Property-based tests verify universal correctness properties using the `fast-check` library with a minimum of 100 iterations per property. Each test is tagged with its corresponding design property.

**Library**: `fast-check` (mature, well-maintained, TypeScript-native PBT library)

**Configuration**:
- Minimum 100 iterations per property (`numRuns: 100`)
- Each test tagged: `Feature: ic50-dose-response-calculator, Property {N}: {title}`

**Properties to implement**:
1. File extension validation (Property 1)
2. Column identification (Property 2)
3. Missing column error reporting (Property 3)
4. Invalid row exclusion counting (Property 4)
5. Numeric parsing round-trip (Property 5)
6. Normalization formula correctness (Property 6)
7. Normalization no-clamping (Property 7)
8. 4PL fitting parameter recovery (Property 8)
9. R² computation (Property 9)
10. Extrapolation warning detection (Property 10)
11. Curve interpolation minimum points (Property 11)
12. Significant figures formatting (Property 12)
13. R² threshold warning (Property 13)

### Integration Tests

- End-to-end pipeline: upload a known CSV → verify final IC50 matches expected value
- Browser compatibility: verify rendering in Chrome, Firefox, Safari, Edge
- Performance: verify parsing completes within 2 seconds for 10MB files

### Component Tests (React Testing Library)

- Upload zone state transitions (idle → drag-hover → processing → complete/error)
- Results panel renders all parameters
- Chart renders with correct axis configuration
- Error messages display without stack traces
