import type { InterpolateOptions, CurvePoint } from '../types';
import { fourPL } from './curve-fitter';

/**
 * Generates an array of curve points evenly spaced in log space
 * between minConcentration and maxConcentration, computing predicted
 * viability using the 4PL model for each point.
 *
 * @param options - Interpolation configuration including 4PL parameters and concentration range
 * @returns Array of CurvePoint objects with concentration, logConcentration, and predictedViability
 */
export function interpolateCurve(options: InterpolateOptions): CurvePoint[] {
  const { parameters, minConcentration, maxConcentration } = options;

  // Default to 200 points, enforce minimum of 100
  const numPoints = Math.max(options.numPoints ?? 200, 100);

  // Compute log10 of concentration bounds
  const logMin = Math.log10(minConcentration);
  const logMax = Math.log10(maxConcentration);

  const points: CurvePoint[] = [];

  for (let i = 0; i < numPoints; i++) {
    // Evenly space in log space
    const logConcentration = logMin + (i / (numPoints - 1)) * (logMax - logMin);
    const concentration = Math.pow(10, logConcentration);
    const predictedViability = fourPL(concentration, parameters);

    points.push({
      concentration,
      logConcentration,
      predictedViability,
    });
  }

  return points;
}
