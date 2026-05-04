/**
 * Input validation utilities for the IC50 Dose-Response Calculator.
 */

/**
 * Checks whether a filename has a `.csv` extension (case-insensitive).
 *
 * @param filename - The filename string to validate
 * @returns `true` if the filename ends with `.csv` (case-insensitive), `false` otherwise
 */
export function isValidCSVExtension(filename: string): boolean {
  if (!filename) {
    return false;
  }
  return filename.toLowerCase().endsWith('.csv');
}
