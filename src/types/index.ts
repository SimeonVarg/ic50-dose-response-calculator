/** Raw data point as parsed from CSV */
export interface RawDataPoint {
  concentration: number;
  viability: number;
  rowIndex: number; // original CSV row for traceability
}

/** Normalized data point (viability as percentage) */
export interface NormalizedDataPoint {
  concentration: number; // in original units
  logConcentration: number; // log10(concentration)
  viabilityPercent: number; // normalized 0-100+ (not clamped)
}

/** 4-Parameter Logistic model parameters */
export interface FourPLParameters {
  top: number; // maximum asymptote (% viability at zero drug)
  bottom: number; // minimum asymptote (% viability at max drug)
  ic50: number; // inflection point concentration
  hillSlope: number; // steepness of the curve (Hill coefficient)
}

/** A point on the interpolated fitted curve */
export interface CurvePoint {
  concentration: number;
  logConcentration: number;
  predictedViability: number;
}

/** Control values for normalization */
export interface ControlValues {
  positiveControl: number; // 100% viability reference
  negativeControl: number; // 0% viability reference
}

/** Fit warnings */
export type FitWarning =
  | { type: 'extrapolation'; message: string; ic50: number; rangeMin: number; rangeMax: number }
  | { type: 'poor-fit'; message: string; rSquared: number };

/** Application error */
export interface AppError {
  code: string;
  message: string; // user-facing plain language
  suggestion?: string; // actionable guidance
  details?: string; // technical detail (not shown to user)
}

/** Parse result */
export interface ParseResult {
  headers: string[];
  concentrationColumn: string;
  viabilityColumn: string;
  data: RawDataPoint[];
  excludedRowCount: number;
  totalRowCount: number;
  /** Original CSV file text, verbatim — used for the data provenance viewer */
  rawCsv: string;
  /** Concentration unit inferred from the column name (e.g. 'µM', 'nM', 'mM') */
  detectedUnit?: 'µM' | 'nM' | 'mM';
  /** Number of replicates averaged per concentration: concentration → replicate count */
  replicateCounts?: Record<number, number>;
  /** Number of leading metadata rows skipped before the column header row */
  metadataRowsSkipped?: number;
}

/** Normalize options */
export interface NormalizeOptions {
  data: RawDataPoint[];
  positiveControl: number;
  negativeControl: number;
}

/** Normalized result */
export interface NormalizedResult {
  data: NormalizedDataPoint[];
}

/** Fit options */
export interface FitOptions {
  data: NormalizedDataPoint[];
  maxIterations?: number; // default: 1000
}

/** Fit result */
export interface FitResult {
  parameters: FourPLParameters;
  rSquared: number;
  converged: boolean;
  iterationsUsed: number;
  warnings: FitWarning[];
}

/** Interpolate options */
export interface InterpolateOptions {
  parameters: FourPLParameters;
  minConcentration: number;
  maxConcentration: number;
  numPoints?: number; // default: 200
}

/** Pipeline stages */
export type PipelineStage =
  | { stage: 'idle' }
  | { stage: 'parsing'; file: File }
  | { stage: 'parsed'; result: ParseResult }
  | { stage: 'normalizing'; parseResult: ParseResult; controls: ControlValues }
  | { stage: 'normalized'; data: NormalizedDataPoint[]; parseResult: ParseResult }
  | { stage: 'fitting'; data: NormalizedDataPoint[] }
  | {
      stage: 'complete';
      fitResult: FitResult;
      normalizedData: NormalizedDataPoint[];
      curvePoints: CurvePoint[];
      parseResult: ParseResult;
      controlValues: ControlValues;
    }
  | {
      stage: 'column-selection';
      headers: string[];
      columnPreviews: Record<string, string[]>;
      rawCsv: string;
      file: File;
    }
  | { stage: 'error'; error: AppError; previousStage?: string };

/** Upload zone props */
export interface UploadZoneProps {
  onFileAccepted: (file: File) => void;
  onError: (error: AppError) => void;
  state: 'idle' | 'drag-hover' | 'processing' | 'error';
  errorMessage?: string;
}
