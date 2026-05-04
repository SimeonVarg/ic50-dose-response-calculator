import { levenbergMarquardt } from 'ml-levenberg-marquardt';
import type {
  FourPLParameters,
  FitOptions,
  FitResult,
  FitWarning,
  AppError,
  NormalizedDataPoint,
} from '../types';

/**
 * Evaluates the 4-parameter logistic (4PL) model at a given concentration.
 *
 * Equation: y = bottom + (top - bottom) / (1 + (x / ic50)^hillSlope)
 */
export function fourPL(x: number, params: FourPLParameters): number {
  const { top, bottom, ic50, hillSlope } = params;
  return bottom + (top - bottom) / (1 + Math.pow(x / ic50, hillSlope));
}

/**
 * Computes the coefficient of determination (R²) between observed and predicted values.
 *
 * R² = 1 - (SS_res / SS_tot)
 */
export function computeRSquared(observed: number[], predicted: number[]): number {
  const n = observed.length;
  const mean = observed.reduce((sum, val) => sum + val, 0) / n;
  const ssRes = observed.reduce((sum, y, i) => sum + (y - predicted[i]) ** 2, 0);
  const ssTot = observed.reduce((sum, y) => sum + (y - mean) ** 2, 0);

  if (ssTot === 0) {
    return 1; // All observed values are identical; perfect fit by definition
  }

  return 1 - ssRes / ssTot;
}

/**
 * Fits a 4-parameter logistic model to normalized dose-response data
 * using the Levenberg-Marquardt algorithm.
 *
 * Throws an AppError with code CONVERGENCE_FAILURE if fitting fails.
 */
export function fitCurve(options: FitOptions): FitResult {
  const { data, maxIterations = 1000 } = options;

  // Extract x (concentration) and y (viability) arrays
  const xData = data.map((d: NormalizedDataPoint) => d.concentration);
  const yData = data.map((d: NormalizedDataPoint) => d.viabilityPercent);

  // Compute initial parameter estimates
  const topEstimate = Math.max(...yData);
  const bottomEstimate = Math.min(...yData);
  const midViability = (topEstimate + bottomEstimate) / 2;

  // Find IC50 estimate: concentration where viability is closest to midpoint
  let ic50Estimate = xData[0];
  let minDiff = Math.abs(yData[0] - midViability);
  for (let i = 1; i < yData.length; i++) {
    const diff = Math.abs(yData[i] - midViability);
    if (diff < minDiff) {
      minDiff = diff;
      ic50Estimate = xData[i];
    }
  }

  const hillSlopeEstimate = 1.0;

  // Initial parameter values: [top, bottom, ic50, hillSlope]
  const initialValues = [topEstimate, bottomEstimate, ic50Estimate, hillSlopeEstimate];

  // Parameterized function for ml-levenberg-marquardt
  // Takes parameter array, returns a function that maps x -> y
  const parameterizedFunction = (params: number[]) => {
    const [top, bottom, ic50, hillSlope] = params;
    return (x: number): number => {
      return bottom + (top - bottom) / (1 + Math.pow(x / ic50, hillSlope));
    };
  };

  // Configure and run Levenberg-Marquardt optimization
  const lmOptions = {
    damping: 1.5,
    gradientDifference: 1e-2,
    maxIterations,
    errorTolerance: 1e-3,
    initialValues,
  };

  let result;
  try {
    result = levenbergMarquardt(
      { x: xData, y: yData },
      parameterizedFunction,
      lmOptions
    );
  } catch {
    const error: AppError = {
      code: 'CONVERGENCE_FAILURE',
      message: 'Could not fit a dose-response curve to this data.',
      suggestion:
        'Possible causes: insufficient concentration range, non-sigmoidal data, or too few data points.',
    };
    throw error;
  }

  const { parameterValues, iterations } = result;
  const [fittedTop, fittedBottom, fittedIC50, fittedHillSlope] = parameterValues;

  // Validate that the fitted parameters are physically reasonable
  // IC50 must be positive and finite; hillSlope must be finite
  if (!isFinite(fittedIC50) || fittedIC50 <= 0 || !isFinite(fittedHillSlope)) {
    const error: AppError = {
      code: 'CONVERGENCE_FAILURE',
      message: 'Could not fit a dose-response curve to this data.',
      suggestion:
        'Possible causes: insufficient concentration range, non-sigmoidal data, or too few data points.',
    };
    throw error;
  }

  // Determine convergence: either converged within iterations, or
  // reached max iterations but still produced a reasonable fit (R² > 0.5)
  const reachedMaxIterations = iterations >= maxIterations;

  const parameters: FourPLParameters = {
    top: fittedTop,
    bottom: fittedBottom,
    ic50: fittedIC50,
    hillSlope: fittedHillSlope,
  };

  // Compute predicted values and R²
  const predicted = xData.map((x: number) => fourPL(x, parameters));
  const rSquared = computeRSquared(yData, predicted);

  // If we reached max iterations AND the fit is poor, treat as convergence failure
  const converged = !reachedMaxIterations || rSquared > 0.5;

  if (!converged) {
    const error: AppError = {
      code: 'CONVERGENCE_FAILURE',
      message: 'Could not fit a dose-response curve to this data.',
      suggestion:
        'Possible causes: insufficient concentration range, non-sigmoidal data, or too few data points.',
    };
    throw error;
  }

  // Generate warnings
  const warnings: FitWarning[] = [];

  // Extrapolation warning: IC50 outside tested concentration range
  const rangeMin = Math.min(...xData);
  const rangeMax = Math.max(...xData);
  if (fittedIC50 < rangeMin || fittedIC50 > rangeMax) {
    warnings.push({
      type: 'extrapolation',
      message: `The IC50 (${fittedIC50.toPrecision(4)}) is outside your tested range (${rangeMin.toPrecision(4)}–${rangeMax.toPrecision(4)}).`,
      ic50: fittedIC50,
      rangeMin,
      rangeMax,
    });
  }

  // Poor-fit warning: R² < 0.8
  if (rSquared < 0.8) {
    warnings.push({
      type: 'poor-fit',
      message: `The model fit is poor (R² = ${rSquared.toFixed(4)}).`,
      rSquared,
    });
  }

  return {
    parameters,
    rSquared,
    converged,
    iterationsUsed: iterations,
    warnings,
  };
}
