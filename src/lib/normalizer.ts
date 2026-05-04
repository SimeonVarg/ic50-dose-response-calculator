import type { NormalizeOptions, NormalizedResult, AppError } from '@/types';

/**
 * Normalizes raw viability data relative to positive and negative controls.
 *
 * Formula: ((sample - negativeControl) / (positiveControl - negativeControl)) * 100
 *
 * Values outside 0–100% are NOT clamped, as they represent valid experimental observations.
 *
 * @throws {AppError} When positiveControl === negativeControl (indistinguishable controls)
 */
export function normalize(options: NormalizeOptions): NormalizedResult {
  const { data, positiveControl, negativeControl } = options;

  if (positiveControl === negativeControl) {
    const error: AppError = {
      code: 'INDISTINGUISHABLE_CONTROLS',
      message: 'Positive and negative control values are identical.',
      suggestion: 'Controls must have different values to calculate relative viability.',
    };
    throw error;
  }

  const controlRange = positiveControl - negativeControl;

  const normalizedData = data.map((point) => ({
    concentration: point.concentration,
    logConcentration: Math.log10(point.concentration),
    viabilityPercent: ((point.viability - negativeControl) / controlRange) * 100,
  }));

  return { data: normalizedData };
}
