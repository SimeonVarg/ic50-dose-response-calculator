/**
 * Number formatting utilities for IC50 dose-response results display.
 */

/**
 * Formats a number to exactly N significant figures.
 *
 * Handles edge cases: zero, very small numbers, very large numbers,
 * and negative values.
 *
 * @param value - The numeric value to format
 * @param sigFigs - The number of significant figures (must be >= 1)
 * @returns A string whose numeric interpretation has exactly N significant digits
 */
export function formatSignificantFigures(value: number, sigFigs: number): string {
  if (sigFigs < 1) {
    sigFigs = 1;
  }

  // Handle zero explicitly — toPrecision(n) on 0 gives "0.000..."
  if (value === 0) {
    if (sigFigs === 1) {
      return '0';
    }
    return '0.' + '0'.repeat(sigFigs - 1);
  }

  // Handle NaN and Infinity
  if (!isFinite(value)) {
    return String(value);
  }

  return Number(value.toPrecision(sigFigs)).toPrecision(sigFigs);
}

/**
 * Formats an IC50 concentration value for display.
 *
 * Formats the value to 4 significant figures and appends the unit string
 * if provided.
 *
 * @param value - The IC50 concentration value
 * @param unit - Optional concentration unit (e.g., "µM", "nM", "mM")
 * @returns Formatted string like "1.234 µM" or just "1.234" if no unit
 */
export function formatConcentration(value: number, unit?: string): string {
  const formatted = formatSignificantFigures(value, 4);

  if (unit) {
    return `${formatted} ${unit}`;
  }

  return formatted;
}
