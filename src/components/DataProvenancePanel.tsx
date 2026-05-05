'use client';

import Papa from 'papaparse';
import { ParseResult, FitResult, ControlValues } from '@/types';
import { formatSignificantFigures } from '@/lib/formatters';
import { detectDelimiter, stripMetadataRows } from '@/lib/csv-parser';

interface DataProvenancePanelProps {
  parseResult: ParseResult;
  fitResult: FitResult;
  controlValues: ControlValues;
}

const MAX_DISPLAY_ROWS = 200;

export default function DataProvenancePanel({
  parseResult,
  fitResult,
  controlValues,
}: DataProvenancePanelProps) {
  const { headers, concentrationColumn, viabilityColumn, data, rawCsv } = parseResult;
  const ic50 = fitResult.parameters.ic50;
  const isExtrapolated = fitResult.warnings.some((w) => w.type === 'extrapolation');

  // Re-parse raw CSV to get ALL rows (including excluded ones).
  // Must strip metadata headers and detect delimiter first — same as the main parser.
  const delimiter = detectDelimiter(rawCsv);
  const { cleanText } = stripMetadataRows(rawCsv, delimiter);
  const allRows = Papa.parse<Record<string, string>>(cleanText, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
    delimiter,
  }).data;

  // Build a set of concentration values that contributed to the fit (after averaging).
  // We use a tolerance of 0.1% to match the same grouping logic as the parser.
  const usedConcentrations = new Set(data.map((d) => d.concentration));

  function concentrationIsUsed(rawValue: string): boolean {
    const num = Number(rawValue?.trim());
    if (isNaN(num) || !isFinite(num)) return false;
    const usedArray = Array.from(usedConcentrations);
    for (const used of usedArray) {
      const relDiff = Math.abs(num - used) / Math.max(Math.abs(used), 1e-10);
      if (relDiff <= 0.001) return true;
    }
    return false;
  }

  // Find the concentration value of the averaged point closest to IC50.
  const closestPoint = data.reduce((best, d) =>
    Math.abs(d.concentration - ic50) < Math.abs(best.concentration - ic50) ? d : best
  );
  const ic50Concentration = closestPoint.concentration;

  function concentrationIsIC50Group(rawValue: string): boolean {
    const num = Number(rawValue?.trim());
    if (isNaN(num) || !isFinite(num)) return false;
    const relDiff = Math.abs(num - ic50Concentration) / Math.max(Math.abs(ic50Concentration), 1e-10);
    return relDiff <= 0.001;
  }

  // Row status based on concentration matching (handles replicate groups correctly).
  // A row is "used" if its concentration value matches any averaged concentration point.
  // A row is in the IC50 group if its concentration matches the IC50-nearest averaged point.
  type RowStatus = 'valid' | 'excluded' | 'ic50-nearest' | 'ic50-extrapolated' | 'averaged';

  function getRowStatus(row: Record<string, string>): RowStatus {
    const concValue = row[concentrationColumn];
    const viabValue = row[viabilityColumn];

    // Row is excluded if either value is non-numeric
    if (!concValue?.trim() || !viabValue?.trim() ||
        isNaN(Number(concValue.trim())) || isNaN(Number(viabValue.trim()))) {
      return 'excluded';
    }

    if (!concentrationIsUsed(concValue)) return 'excluded';

    if (concentrationIsIC50Group(concValue)) {
      return isExtrapolated ? 'ic50-extrapolated' : 'ic50-nearest';
    }

    return 'valid';
  }

  const displayRows = allRows.slice(0, MAX_DISPLAY_ROWS);
  const truncated = allRows.length > MAX_DISPLAY_ROWS;

  // Column header label with accessibility suffix
  function headerLabel(col: string): string {
    if (col === concentrationColumn) return `${col} (concentration)`;
    if (col === viabilityColumn) return `${col} (signal)`;
    return col;
  }

  // Cell classes per column
  function cellClass(col: string): string {
    if (col === concentrationColumn) return 'bg-teal-950/40 text-teal-300';
    if (col === viabilityColumn) return 'bg-indigo-950/30 text-indigo-300';
    return 'text-clinical-400';
  }

  // Header cell classes per column
  function headerCellClass(col: string): string {
    if (col === concentrationColumn) return 'text-teal-400 bg-teal-950/60';
    if (col === viabilityColumn) return 'text-indigo-400 bg-indigo-950/50';
    return 'text-clinical-500 bg-clinical-800/60';
  }

  return (
    <div className="mt-5 space-y-4">

      {/* Control values callout */}
      <div className="grid grid-cols-2 gap-px bg-clinical-700/30 rounded-md overflow-hidden">
        <ControlCell
          label="Positive control"
          sublabel="100% viability reference"
          value={formatSignificantFigures(controlValues.positiveControl, 5)}
        />
        <ControlCell
          label="Negative control"
          sublabel="0% viability reference"
          value={formatSignificantFigures(controlValues.negativeControl, 5)}
        />
      </div>

      {/* Scrollable table */}
      <div className="overflow-x-auto rounded-md border border-clinical-700/30">
        <table className="w-full text-[11px] font-mono border-collapse" aria-label="Source CSV data">
          <caption className="sr-only">
            Raw CSV data showing {allRows.length} rows. Concentration column: {concentrationColumn}.
            Signal column: {viabilityColumn}. {data.length} rows used in fit,{' '}
            {parseResult.excludedRowCount} excluded.
          </caption>
          <thead>
            <tr>
              {/* Row number gutter */}
              <th
                scope="col"
                className="sticky left-0 z-10 bg-clinical-800/80 px-3 py-2 text-left text-[10px] uppercase tracking-wider text-clinical-600 border-b border-r border-clinical-700/40 w-10"
              >
                #
              </th>
              {headers.map((col) => (
                <th
                  key={col}
                  scope="col"
                  className={`px-3 py-2 text-left text-[10px] uppercase tracking-wider border-b border-clinical-700/40 whitespace-nowrap ${headerCellClass(col)}`}
                >
                  {headerLabel(col)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayRows.map((row, idx) => {
              const rowIndex = idx + 1; // 1-based
              const status = getRowStatus(row);
              const isExcluded = status === 'excluded';
              const isIC50Row = status === 'ic50-nearest' || status === 'ic50-extrapolated';

              return (
                <tr
                  key={rowIndex}
                  className={`border-b border-clinical-800/40 transition-colors ${
                    isExcluded ? 'opacity-40' : ''
                  } ${isIC50Row ? 'bg-teal-950/20' : 'hover:bg-clinical-800/20'}`}
                >
                  {/* Row number gutter */}
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 px-3 py-1.5 text-right border-r border-clinical-700/30 whitespace-nowrap ${
                      isExcluded
                        ? 'bg-clinical-900/80 text-clinical-700'
                        : 'bg-clinical-900/80 text-clinical-600'
                    }`}
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      {isExcluded && (
                        <span className="text-[9px] border border-clinical-700/60 text-clinical-600 px-1 py-0.5 rounded leading-none">
                          excluded
                        </span>
                      )}
                      {status === 'ic50-nearest' && (
                        <span className="text-[9px] bg-teal-950/60 border border-teal-700/50 text-teal-400 px-1.5 py-0.5 rounded leading-none whitespace-nowrap">
                          ≈ IC50
                        </span>
                      )}
                      {status === 'ic50-extrapolated' && (
                        <span className="text-[9px] bg-amber-950/60 border border-amber-700/50 text-amber-400 px-1.5 py-0.5 rounded leading-none whitespace-nowrap">
                          IC50 extrapolated
                        </span>
                      )}
                      <span>{rowIndex}</span>
                    </div>
                  </th>

                  {/* Data cells */}
                  {headers.map((col) => (
                    <td
                      key={col}
                      className={`px-3 py-1.5 tabular-nums ${cellClass(col)}`}
                    >
                      {row[col] ?? ''}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Truncation notice */}
      {truncated && (
        <p className="text-[11px] text-clinical-600 font-mono">
          Showing {MAX_DISPLAY_ROWS} of {allRows.length} rows
        </p>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <LegendItem color="teal" label={`Concentration column (${concentrationColumn})`} />
        <LegendItem color="indigo" label={`Signal column (${viabilityColumn})`} />
        {parseResult.replicateCounts && Object.values(parseResult.replicateCounts).some(n => n > 1) && (
          <LegendItem color="muted" label="All replicates averaged per concentration before fitting" />
        )}
        {parseResult.excludedRowCount > 0 && (
          <LegendItem color="muted" label={`${parseResult.excludedRowCount} row${parseResult.excludedRowCount !== 1 ? 's' : ''} excluded (non-numeric)`} />
        )}
      </div>

    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function ControlCell({
  label,
  sublabel,
  value,
}: {
  label: string;
  sublabel: string;
  value: string;
}) {
  return (
    <div className="bg-clinical-900 px-4 py-3">
      <span className="block text-[10px] font-medium uppercase tracking-wider text-clinical-500">
        {label}
      </span>
      <span className="block text-[10px] text-clinical-600 mt-0.5">{sublabel}</span>
      <span className="block mt-1.5 text-sm font-mono font-medium text-clinical-100 tabular-nums">
        {value}
      </span>
    </div>
  );
}

function LegendItem({
  color,
  label,
}: {
  color: 'teal' | 'indigo' | 'muted';
  label: string;
}) {
  const swatchClass =
    color === 'teal'
      ? 'bg-teal-500/60'
      : color === 'indigo'
      ? 'bg-indigo-500/60'
      : 'bg-clinical-700/60';

  return (
    <div className="flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-sm flex-shrink-0 ${swatchClass}`} aria-hidden="true" />
      <span className="text-[10px] text-clinical-500">{label}</span>
    </div>
  );
}
