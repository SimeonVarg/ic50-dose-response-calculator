/**
 * CSV Parser module for the IC50 Dose-Response Calculator.
 *
 * Parses CSV file contents using PapaParse, identifies concentration and
 * viability columns via header pattern matching, validates rows, averages
 * replicates, and returns structured data for downstream pipeline stages.
 *
 * Handles real plate reader exports including:
 * - Metadata header blocks before the data table
 * - Semicolon-delimited files (European locale exports)
 * - Replicate rows (averaged before normalization)
 * - Expanded column name patterns (RFU, RLU, CTG, Dose_nM, Conc_uM, etc.)
 */

import Papa from 'papaparse';
import type { AppError, ParseResult, RawDataPoint } from '@/types';

/** Known concentration column header patterns (case-insensitive, partial match) */
export const CONCENTRATION_PATTERNS: string[] = [
  'concentration',
  'conc_um',
  'conc',
  'dose_um',
  'dose_nm',
  'dose',
  'drug_concentration',
  'drug_conc',
  '[drug]',
  'treatment',
  'µm',
  'nm',
  'mm',
];

/** Known viability/signal column header patterns (case-insensitive, partial match) */
export const VIABILITY_PATTERNS: string[] = [
  'viability',
  'response',
  'rfu',
  'rlu',
  'od490',
  'od570',
  'ctg',
  'raw_value',
  'raw_data',
  'measurement',
  'intensity',
  'counts',
  'signal',
  'fluorescence',
  'luminescence',
  'od',
  'absorbance',
  '% viability',
];

/**
 * Detects the field delimiter used in a CSV text.
 * Counts commas and semicolons in the first 5 non-empty lines.
 * Returns ';' only when semicolons strictly outnumber commas.
 */
export function detectDelimiter(text: string): ',' | ';' {
  const lines = text.split('\n').filter((l) => l.trim()).slice(0, 5);
  let commas = 0;
  let semis = 0;
  for (const line of lines) {
    commas += (line.match(/,/g) ?? []).length;
    semis += (line.match(/;/g) ?? []).length;
  }
  return semis > commas ? ';' : ',';
}

/**
 * Strips leading metadata rows from CSV text.
 *
 * A line is classified as a metadata line if it:
 * - Matches the key:value pattern /^[A-Za-z][^,;]*:\s*.+/
 * - OR produces fewer than 2 non-empty fields when split by the delimiter
 *
 * Skips up to 20 consecutive leading lines. Stops at the first line that
 * fails both conditions (treating it as the column header row).
 *
 * @throws {AppError} NO_HEADER_ROW if 20 lines are skipped without finding a header
 */
export function stripMetadataRows(
  text: string,
  delimiter: ',' | ';'
): { cleanText: string; skippedCount: number } {
  const lines = text.split('\n');
  const META_RE = /^[A-Za-z][^,;]*:\s*.+/;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    // Skip blank lines silently (don't count toward the 20-line limit)
    if (!line) {
      i++;
      continue;
    }

    if (i >= 20) {
      const error: AppError = {
        code: 'NO_HEADER_ROW',
        message: 'No column header row found in the first 20 lines of the file.',
        suggestion:
          'Check that your CSV file has a header row with column names like "concentration" and "viability".',
      };
      throw error;
    }

    const fields = line.split(delimiter).filter((f) => f.trim());
    if (META_RE.test(line) || fields.length < 2) {
      i++;
    } else {
      break;
    }
  }

  return {
    cleanText: lines.slice(i).join('\n'),
    skippedCount: i,
  };
}

/**
 * Extracts the concentration unit from a column name.
 * Returns 'nM', 'µM', 'mM', or undefined.
 */
export function extractUnit(columnName: string): 'µM' | 'nM' | 'mM' | undefined {
  const lower = columnName.toLowerCase();
  // Check mM first (contains 'mm') to avoid false match with 'nm'
  if (lower.includes('mm')) return 'mM';
  if (lower.includes('nm')) return 'nM';
  if (lower.includes('um') || lower.includes('µm')) return 'µM';
  return undefined;
}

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
export function findColumnByPattern(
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
 * Groups raw data points by concentration value within a relative tolerance.
 * Points whose concentrations differ by ≤ tolerance (default 0.1%) are grouped together.
 */
export function groupByConcentration(
  data: RawDataPoint[],
  tolerance = 0.001
): Map<number, RawDataPoint[]> {
  const groups = new Map<number, RawDataPoint[]>();

  for (const point of data) {
    let matched = false;
    const keys = Array.from(groups.keys());
    for (const key of keys) {
      const relDiff = Math.abs(point.concentration - key) / Math.max(Math.abs(key), 1e-10);
      if (relDiff <= tolerance) {
        groups.get(key)!.push(point);
        matched = true;
        break;
      }
    }
    if (!matched) {
      groups.set(point.concentration, [point]);
    }
  }

  return groups;
}

/**
 * Averages replicate data points that share the same concentration.
 * Returns averaged data points and a map of concentration → replicate count.
 */
export function averageReplicates(data: RawDataPoint[]): {
  averaged: RawDataPoint[];
  replicateCounts: Record<number, number>;
} {
  const groups = groupByConcentration(data);
  const averaged: RawDataPoint[] = [];
  const replicateCounts: Record<number, number> = {};

  const entries = Array.from(groups.entries());
  for (const [repConc, points] of entries) {
    const meanViability =
      points.reduce((sum: number, p: RawDataPoint) => sum + p.viability, 0) / points.length;
    const minRowIndex = Math.min(...points.map((p: RawDataPoint) => p.rowIndex));

    averaged.push({
      concentration: repConc,
      viability: meanViability,
      rowIndex: minRowIndex,
    });

    replicateCounts[repConc] = points.length;
  }

  // Sort by concentration ascending
  averaged.sort((a, b) => a.concentration - b.concentration);

  return { averaged, replicateCounts };
}

/** Return type for parseCSV — either a full ParseResult or a column-selection request */
export type ParseCSVResult =
  | ParseResult
  | {
      kind: 'column-selection';
      headers: string[];
      columnPreviews: Record<string, string[]>;
      rawCsv: string;
    };

/**
 * Parses a CSV file and returns structured data with identified columns.
 *
 * Pipeline:
 * 1. Read file text
 * 2. Detect delimiter (comma vs semicolon)
 * 3. Strip metadata header rows
 * 4. Parse with PapaParse
 * 5. Identify concentration and viability columns (pattern match → numeric fallback → column-selection)
 * 6. Extract concentration unit from column name
 * 7. Validate and extract numeric rows
 * 8. Average replicates
 * 9. Check minimum data point requirement
 *
 * @throws {AppError} NO_HEADER_ROW if no header row found in first 20 lines
 * @throws {AppError} INSUFFICIENT_DATA if fewer than 4 unique concentration points after averaging
 * Returns { kind: 'column-selection', ... } when columns cannot be auto-detected
 */
export async function parseCSV(options: {
  file: File;
  columnOverrides?: { concentrationColumn: string; viabilityColumn: string };
}): Promise<ParseCSVResult> {
  const { file, columnOverrides } = options;

  const text = await file.text();

  // Step 1: Detect delimiter
  const delimiter = detectDelimiter(text);

  // Step 2: Strip metadata header rows
  const { cleanText, skippedCount } = stripMetadataRows(text, delimiter);

  // Step 3: Normalise European comma-decimals when semicolon delimiter detected
  let parseText = cleanText;
  if (delimiter === ';') {
    // Replace comma-decimals (e.g. "1,25" → "1.25") in the data portion
    parseText = cleanText.replace(/\b(\d+),(\d+)\b/g, '$1.$2');
  }

  // Step 4: Parse with PapaParse
  const parseResult = Papa.parse<Record<string, string>>(parseText, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
    delimiter: delimiter,
  });

  const headers = parseResult.meta.fields ?? [];
  const rows = parseResult.data;
  const totalRowCount = rows.length;

  // Step 5: Identify columns
  let concentrationColumn: string | null = null;
  let viabilityColumn: string | null = null;

  if (columnOverrides) {
    // Use user-specified columns directly
    concentrationColumn = columnOverrides.concentrationColumn;
    viabilityColumn = columnOverrides.viabilityColumn;
  } else {
    // Pattern matching
    concentrationColumn = findColumnByPattern(headers, CONCENTRATION_PATTERNS);
    viabilityColumn = findColumnByPattern(headers, VIABILITY_PATTERNS);

    // Numeric fallback: if exactly 2 numeric columns and neither was matched
    if (!concentrationColumn || !viabilityColumn) {
      const numericColumns = headers.filter((h) => isNumericColumn(rows, h));

      if (numericColumns.length === 2 && !concentrationColumn && !viabilityColumn) {
        concentrationColumn = numericColumns[0];
        viabilityColumn = numericColumns[1];
      } else if (headers.length > 0) {
        // Return column-selection result instead of throwing
        const columnPreviews: Record<string, string[]> = {};
        for (const header of headers) {
          columnPreviews[header] = rows
            .map((r) => r[header])
            .filter((v) => v !== undefined && v !== null && v.trim() !== '')
            .slice(0, 5);
        }
        return {
          kind: 'column-selection',
          headers,
          columnPreviews,
          rawCsv: text,
        };
      } else {
        const error: AppError = {
          code: 'MISSING_COLUMNS',
          message: 'Could not find required columns in the file.',
          suggestion:
            "Expected headers like 'concentration' and 'viability'. Example: `concentration,viability`",
          details: `Available headers: ${headers.join(', ')}`,
        };
        throw error;
      }
    }
  }

  // Step 6: Extract concentration unit
  const detectedUnit = extractUnit(concentrationColumn);

  // Step 7: Validate rows and extract numeric data
  const rawData: RawDataPoint[] = [];
  let excludedRowCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const concValue = row[concentrationColumn];
    const viabValue = row[viabilityColumn];

    if (!isNumericValue(concValue) || !isNumericValue(viabValue)) {
      excludedRowCount++;
      continue;
    }

    rawData.push({
      concentration: Number(concValue.trim()),
      viability: Number(viabValue.trim()),
      rowIndex: i + 1,
    });
  }

  // Step 8: Average replicates
  const { averaged: data, replicateCounts } = averageReplicates(rawData);

  // Step 9: Check minimum data point requirement
  if (data.length < 4) {
    const error: AppError = {
      code: 'INSUFFICIENT_DATA',
      message: `Only ${data.length} unique concentration point${data.length !== 1 ? 's' : ''} found${rawData.length !== data.length ? ' after averaging replicates' : ''}. At least 4 are required.`,
      suggestion:
        'Check that your CSV contains numeric concentration and viability values.',
      details: `Total rows: ${totalRowCount}, excluded: ${excludedRowCount}, valid: ${rawData.length}, unique concentrations: ${data.length}`,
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
    rawCsv: text,
    detectedUnit,
    replicateCounts,
    metadataRowsSkipped: skippedCount,
  };
}
