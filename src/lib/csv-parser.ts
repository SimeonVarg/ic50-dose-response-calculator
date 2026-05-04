/**
 * CSV Parser module for the IC50 Dose-Response Calculator.
 *
 * Parses CSV file contents using PapaParse, identifies concentration and
 * viability columns via header pattern matching, validates rows, and returns
 * structured data for downstream pipeline stages.
 */

import Papa from 'papaparse';
import type { AppError, ParseResult, RawDataPoint } from '@/types';

/** Known concentration column header patterns (case-insensitive) */
const CONCENTRATION_PATTERNS: string[] = [
  'concentration',
  'conc',
  'dose',
  'drug_conc',
  '[drug]',
  'µm',
  'nm',
  'mm',
];

/** Known viability column header patterns (case-insensitive) */
const VIABILITY_PATTERNS: string[] = [
  'viability',
  'response',
  'signal',
  'fluorescence',
  'luminescence',
  'od',
  'absorbance',
  '% viability',
];

/**
 * Checks if a string value represents a valid numeric value.
 * Accepts integers, decimals, and scientific notation.
 */
function isNumericValue(value: string): boolean {
  if (value === null || value === undefined) return false;
  const trimmed = value.trim();
  if (trimmed === '') return false;
  return !isNaN(Number(trimmed)) && isFinite(Number(trimmed));
}

/**
 * Attempts to match a header against known patterns for a given column type.
 * Returns the first matching header or null if no match found.
 */
function findColumnByPattern(
  headers: string[],
  patterns: string[]
): string | null {
  for (const header of headers) {
    const normalized = header.toLowerCase().trim();
    for (const pattern of patterns) {
      if (normalized === pattern || normalized.includes(pattern)) {
        return header;
      }
    }
  }
  return null;
}

/**
 * Determines if a column contains predominantly numeric values.
 * A column is considered numeric if at least 50% of non-empty values are numeric.
 */
function isNumericColumn(
  rows: Record<string, string>[],
  header: string
): boolean {
  let numericCount = 0;
  let totalNonEmpty = 0;

  for (const row of rows) {
    const value = row[header];
    if (value !== null && value !== undefined && value.trim() !== '') {
      totalNonEmpty++;
      if (isNumericValue(value)) {
        numericCount++;
      }
    }
  }

  if (totalNonEmpty === 0) return false;
  return numericCount / totalNonEmpty >= 0.5;
}

/**
 * Parses a CSV file and returns structured data with identified columns.
 *
 * Strategy:
 * 1. Parse CSV with PapaParse (header: true)
 * 2. Match headers against concentration and viability patterns
 * 3. Fallback: if exactly 2 numeric columns, use first=concentration, second=viability
 * 4. Validate rows and exclude non-numeric entries
 * 5. Return error if fewer than 4 valid data points
 *
 * @throws {AppError} MISSING_COLUMNS if required columns cannot be identified
 * @throws {AppError} INSUFFICIENT_DATA if fewer than 4 valid data points remain
 */
export async function parseCSV(options: { file: File }): Promise<ParseResult> {
  const { file } = options;

  const text = await file.text();

  const parseResult = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false, // Keep as strings for precise numeric parsing
  });

  const headers = parseResult.meta.fields ?? [];
  const rows = parseResult.data;
  const totalRowCount = rows.length;

  // Step 1: Try to identify columns by header pattern matching
  let concentrationColumn = findColumnByPattern(headers, CONCENTRATION_PATTERNS);
  let viabilityColumn = findColumnByPattern(headers, VIABILITY_PATTERNS);

  // Step 2: Fallback — if exactly 2 numeric columns, assume first=concentration, second=viability
  if (!concentrationColumn || !viabilityColumn) {
    const numericColumns = headers.filter((h) => isNumericColumn(rows, h));

    if (numericColumns.length === 2 && !concentrationColumn && !viabilityColumn) {
      concentrationColumn = numericColumns[0];
      viabilityColumn = numericColumns[1];
    } else {
      // Determine which columns are missing for the error message
      const missingColumns: string[] = [];
      if (!concentrationColumn) missingColumns.push('concentration');
      if (!viabilityColumn) missingColumns.push('viability');

      const error: AppError = {
        code: 'MISSING_COLUMNS',
        message: `Could not find required columns: ${missingColumns.join(', ')}`,
        suggestion:
          "Expected headers like 'concentration' and 'viability'. Example: `concentration,viability`",
        details: `Available headers: ${headers.join(', ')}`,
      };
      throw error;
    }
  }

  // Step 3: Validate rows and extract numeric data
  const data: RawDataPoint[] = [];
  let excludedRowCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const concValue = row[concentrationColumn];
    const viabValue = row[viabilityColumn];

    if (!isNumericValue(concValue) || !isNumericValue(viabValue)) {
      excludedRowCount++;
      continue;
    }

    data.push({
      concentration: Number(concValue.trim()),
      viability: Number(viabValue.trim()),
      rowIndex: i + 1, // 1-based row index (accounting for header row)
    });
  }

  // Step 4: Check minimum data point requirement
  if (data.length < 4) {
    const error: AppError = {
      code: 'INSUFFICIENT_DATA',
      message: `Only ${data.length} valid data points found. At least 4 are required.`,
      suggestion:
        'Check that your CSV contains numeric concentration and viability values.',
      details: `Total rows: ${totalRowCount}, excluded: ${excludedRowCount}, valid: ${data.length}`,
    };
    throw error;
  }

  return {
    headers,
    concentrationColumn,
    viabilityColumn,
    data,
    excludedRowCount,
    totalRowCount,
  };
}
