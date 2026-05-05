'use client';

import { useCallback, useState } from 'react';
import { toPng } from 'html-to-image';
import { FitResult, FitWarning, NormalizedDataPoint, ParseResult, ControlValues } from '@/types';
import { formatSignificantFigures, formatConcentration } from '@/lib/formatters';
import DataProvenancePanel from '@/components/DataProvenancePanel';
import { useCountUp } from '@/hooks/useCountUp';

interface ResultsPanelProps {
  fitResult: FitResult;
  normalizedData?: NormalizedDataPoint[];
  parseResult?: ParseResult;
  controlValues?: ControlValues;
  exportTargetId?: string;
}

export default function ResultsPanel({ fitResult, normalizedData, parseResult, controlValues, exportTargetId }: ResultsPanelProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const { parameters, rSquared, warnings, converged, iterationsUsed } = fitResult;
  const { top, bottom, ic50, hillSlope } = parameters;

  // IC50 count-up animation
  const animatedIC50 = useCountUp(ic50, 600);

  const poorFitWarning = warnings.find(
    (w): w is Extract<FitWarning, { type: 'poor-fit' }> => w.type === 'poor-fit'
  );
  const extrapolationWarning = warnings.find(
    (w): w is Extract<FitWarning, { type: 'extrapolation' }> => w.type === 'extrapolation'
  );

  const handleExport = useCallback(async () => {
    if (!exportTargetId) return;
    const element = document.getElementById(exportTargetId);
    if (!element) return;

    try {
      const dataUrl = await toPng(element, {
        backgroundColor: '#0f172a',
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = 'dose-response-results.png';
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Failed to export PNG:', error);
    }
  }, [exportTargetId]);

  return (
    <div className="surface-primary rounded-lg p-6 sm:p-8">
      {/* IC50 as the visual anchor */}
      <div className="mb-8">
        <span className="label-muted">IC50</span>
        <p className="text-ic50 mt-1">{formatConcentration(animatedIC50)}</p>
      </div>

      {/* Parameters — flat, dense grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-clinical-700/30 rounded-md overflow-hidden">
        <ParameterCell label="Hill Slope" value={formatSignificantFigures(hillSlope, 4)} index={0} />
        <ParameterCell label="Top" value={formatSignificantFigures(top, 4)} index={1} />
        <ParameterCell label="Bottom" value={formatSignificantFigures(bottom, 4)} index={2} />
        <ParameterCell label="R²" value={formatSignificantFigures(rSquared, 4)} index={3} />
      </div>

      {/* Warnings — clinical, not alarming */}
      {(poorFitWarning || extrapolationWarning) && (
        <div className="mt-6 space-y-2">
          {poorFitWarning && (
            <WarningNote message={poorFitWarning.message} />
          )}
          {extrapolationWarning && (
            <WarningNote message={extrapolationWarning.message} />
          )}
        </div>
      )}

      {/* Calculation details — collapsible */}
      <div className="mt-6 border-t border-clinical-700/40 pt-5">
        <button
          onClick={() => setDetailsOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-md bg-clinical-800/60 border border-clinical-600/50 px-4 py-2 text-sm font-medium text-clinical-300 hover:bg-clinical-700/60 hover:border-clinical-500/60 hover:text-clinical-100 transition-all duration-150 motion-safe:active:scale-[0.97]"
          aria-expanded={detailsOpen}
        >
          <ChevronIcon open={detailsOpen} />
          {detailsOpen ? 'Hide details' : 'How was this calculated?'}
        </button>

        {/* CSS grid-rows trick for smooth expand/collapse */}
        <div
          className={`grid motion-safe:${detailsOpen ? 'transition-[grid-template-rows] duration-[250ms] ease-out' : 'transition-[grid-template-rows] duration-[200ms] ease-in'}`}
          style={{ gridTemplateRows: detailsOpen ? '1fr' : '0fr' }}
        >
          <div className="overflow-hidden">
            <CalculationDetails
              parameters={{ top, bottom, ic50, hillSlope }}
              rSquared={rSquared}
              converged={converged}
              iterationsUsed={iterationsUsed}
              dataPointCount={normalizedData?.length}
            />
          </div>
        </div>
      </div>

      {/* Source data — collapsible, only when parseResult + controlValues are available */}
      {parseResult && controlValues && (
        <div className="mt-4">
          <button
            onClick={() => setSourceOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-md bg-clinical-800/60 border border-clinical-600/50 px-4 py-2 text-sm font-medium text-clinical-300 hover:bg-clinical-700/60 hover:border-clinical-500/60 hover:text-clinical-100 transition-all duration-150 motion-safe:active:scale-[0.97]"
            aria-expanded={sourceOpen}
          >
            <TableIcon />
            {sourceOpen ? 'Hide source data' : 'View source data'}
          </button>

          <div
            className={`grid motion-safe:${sourceOpen ? 'transition-[grid-template-rows] duration-[250ms] ease-out' : 'transition-[grid-template-rows] duration-[200ms] ease-in'}`}
            style={{ gridTemplateRows: sourceOpen ? '1fr' : '0fr' }}
          >
            <div className="overflow-hidden">
              <DataProvenancePanel
                parseResult={parseResult}
                fitResult={fitResult}
                controlValues={controlValues}
              />
            </div>
          </div>
        </div>
      )}

      {/* Export */}
      <div className="mt-6 pt-5 border-t border-clinical-700/40">
        <button
          onClick={handleExport}
          disabled={!exportTargetId}
          className="inline-flex items-center gap-2 rounded-md bg-teal-900/40 border border-teal-700/50 px-4 py-2 text-sm font-medium text-teal-300 hover:bg-teal-900/60 hover:border-teal-600/60 hover:text-teal-200 disabled:cursor-not-allowed disabled:opacity-40 transition-all duration-150 motion-safe:active:scale-[0.97]"
          aria-label="Download results as PNG image"
        >
          <DownloadIcon />
          Export PNG
        </button>
      </div>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function ParameterCell({ label, value, index }: { label: string; value: string; index: number }) {
  return (
    <div
      className="bg-clinical-900 px-4 py-3 motion-safe:animate-[cellFlash_400ms_ease-out_both]"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <span className="block text-[10px] font-medium uppercase tracking-wider text-clinical-500">{label}</span>
      <span className="block mt-1 text-sm font-mono font-medium text-clinical-100 tabular-nums">{value}</span>
    </div>
  );
}

function WarningNote({ message }: { message: string }) {
  return (
    <div
      className="flex items-start gap-2.5 rounded-md border border-amber-800/40 bg-amber-950/30 px-4 py-2.5"
      role="alert"
    >
      <svg
        className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-500/80"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={2}
        stroke="currentColor"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
      </svg>
      <p className="text-xs text-amber-300/80 leading-relaxed">{message}</p>
    </div>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m19 9-7 7-7-7" />
    </svg>
  );
}

interface CalculationDetailsProps {
  parameters: { top: number; bottom: number; ic50: number; hillSlope: number };
  rSquared: number;
  converged: boolean;
  iterationsUsed: number;
  dataPointCount?: number;
}

/**
 * Formats a number into a <span> with a superscript exponent when the value
 * is in scientific notation (e.g. 1.23 × 10⁻⁸), otherwise plain text.
 */
function ScientificNumber({ value, sigFigs = 4 }: { value: number; sigFigs?: number }) {
  const str = Number(value.toPrecision(sigFigs)).toExponential();
  // e.g. "1.234e-8" → mantissa "1.234", exponent "-8"
  const match = str.match(/^(-?[\d.]+)e([+-]?\d+)$/);

  if (!match) {
    return <span className="font-mono tabular-nums">{formatSignificantFigures(value, sigFigs)}</span>;
  }

  const [, mantissa, exp] = match;
  const expNum = parseInt(exp, 10);

  // For "clean" exponents like e+0, e+1, e+2, e+3 just show the plain number
  if (expNum >= -3 && expNum <= 4) {
    return <span className="font-mono tabular-nums">{formatSignificantFigures(value, sigFigs)}</span>;
  }

  return (
    <span className="font-mono tabular-nums">
      {mantissa} &times; 10<sup className="text-[0.7em]">{expNum}</sup>
    </span>
  );
}

function CalculationDetails({
  parameters,
  rSquared,
  converged,
  iterationsUsed,
  dataPointCount,
}: CalculationDetailsProps) {
  const { top, bottom, ic50, hillSlope } = parameters;

  return (
    <div className="mt-5 space-y-6 text-xs text-clinical-400 leading-relaxed">

      {/* Step 1: What was read */}
      <Step number={1} title="Reading the CSV">
        <p>
          The parser scanned your file&apos;s column headers for known patterns —
          words like <Mono>concentration</Mono>, <Mono>dose</Mono>, <Mono>viability</Mono>,{' '}
          <Mono>signal</Mono>, <Mono>fluorescence</Mono> — to identify which column
          holds drug concentrations and which holds the plate reader signal.
          {dataPointCount !== undefined && (
            <> <Highlight>{dataPointCount} numeric rows</Highlight> were accepted; any rows with
            missing or non-numeric values were silently excluded.</>
          )}
        </p>
      </Step>

      {/* Step 2: Normalisation */}
      <Step number={2} title="Normalising to % viability">
        <p>
          Raw signal values mean nothing in isolation — they depend on the plate reader,
          reagent batch, and cell seeding density. To make them comparable, each reading
          is rescaled relative to two reference wells:
        </p>
        <ul className="mt-2 space-y-1 pl-3 border-l border-clinical-700/50">
          <li>
            <span className="text-clinical-300 font-medium">Positive control</span> — untreated cells,
            representing <Highlight>100% viability</Highlight>.
          </li>
          <li>
            <span className="text-clinical-300 font-medium">Negative control</span> — fully lysed or
            killed cells, representing <Highlight>0% viability</Highlight>.
          </li>
        </ul>
        <CodeBlock>
          viability% = ((sample − negative) / (positive − negative)) × 100
        </CodeBlock>
        <p className="mt-2">
          Values outside 0–100% are kept as-is — they are valid observations (e.g. a
          stimulatory effect at low dose, or background noise below the negative control).
        </p>
      </Step>

      {/* Step 3: The model */}
      <Step number={3} title="Fitting the 4PL curve">
        <p>
          A <span className="text-clinical-300 font-medium">4-Parameter Logistic (4PL)</span> model
          was fitted to the normalised data. This is the standard sigmoidal model for
          dose-response experiments — it captures the flat regions at very low and very
          high doses, and the steep transition in between.
        </p>
        <CodeBlock>
          y = Bottom + (Top − Bottom) / (1 + (x / IC50)<sup className="text-[0.75em]">HillSlope</sup>)
        </CodeBlock>
        <p className="mt-2">
          The four parameters were estimated by minimising the sum of squared residuals
          between the model and your data, using the{' '}
          <span className="text-clinical-300">Levenberg-Marquardt</span> algorithm —
          a standard nonlinear least-squares method. It ran for{' '}
          <Highlight>{iterationsUsed} iterations</Highlight> and{' '}
          {converged
            ? <span className="text-teal-400">converged successfully</span>
            : <span className="text-amber-400">did not fully converge</span>
          }.
        </p>
      </Step>

      {/* Step 4: What the parameters mean */}
      <Step number={4} title="What the fitted parameters mean">
        <div className="space-y-2.5 mt-1">
          <ParamExplain
            name="Top"
            value={<ScientificNumber value={top} />}
            unit="%"
            description="The model's predicted viability at zero drug concentration — the upper plateau of the curve. Ideally close to 100%."
          />
          <ParamExplain
            name="Bottom"
            value={<ScientificNumber value={bottom} />}
            unit="%"
            description="The predicted viability at saturating drug concentration — the lower plateau. Ideally near 0%."
          />
          <ParamExplain
            name="IC50"
            value={<ScientificNumber value={ic50} />}
            description="The concentration at which viability is exactly halfway between Top and Bottom. This is the primary output."
          />
          <ParamExplain
            name="Hill slope"
            value={<ScientificNumber value={hillSlope} sigFigs={4} />}
            description="Controls the steepness of the sigmoidal transition. Values near 1 indicate a gradual response; values above 2 indicate a steep, switch-like response."
          />
        </div>
      </Step>

      {/* Step 5: Goodness of fit */}
      <Step number={5} title="How well does the model fit?">
        <p>
          R² (coefficient of determination) measures how much of the variance in your
          data is explained by the fitted curve.{' '}
          <Highlight>R² = {rSquared.toFixed(4)}</Highlight>
          {rSquared >= 0.95
            ? ' — an excellent fit.'
            : rSquared >= 0.8
            ? ' — a good fit.'
            : ' — a poor fit; interpret the IC50 with caution.'}
        </p>
        <p className="mt-2">
          R² = 1.0 means the curve passes through every data point exactly.
          R² below 0.8 typically indicates the data does not follow a clean sigmoidal
          pattern, or that the concentration range does not bracket the IC50.
        </p>
      </Step>

    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 mt-0.5 h-5 w-5 rounded-full bg-clinical-800 border border-clinical-700/60 flex items-center justify-center">
        <span className="text-[10px] font-mono font-medium text-clinical-400">{number}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium text-clinical-200 mb-1.5">{title}</p>
        <div className="text-[11px] text-clinical-400 leading-relaxed space-y-1.5">{children}</div>
      </div>
    </div>
  );
}

function Mono({ children }: { children: React.ReactNode }) {
  return <code className="font-mono text-clinical-300 bg-clinical-800/60 px-1 py-0.5 rounded text-[10px]">{children}</code>;
}

function Highlight({ children }: { children: React.ReactNode }) {
  return <span className="text-clinical-200 font-medium">{children}</span>;
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-2 rounded-md bg-clinical-900/70 border border-clinical-700/30 px-4 py-2.5 font-mono text-[11px] text-clinical-300">
      {children}
    </div>
  );
}

function ParamExplain({
  name,
  value,
  unit,
  description,
}: {
  name: string;
  value: React.ReactNode;
  unit?: string;
  description: string;
}) {
  return (
    <div className="flex gap-3 items-start">
      <div className="shrink-0 w-24 text-right">
        <span className="text-[11px] font-medium text-clinical-300">{name}</span>
        <div className="text-[11px] font-mono text-teal-400 tabular-nums">
          {value}{unit && <span className="text-clinical-500 ml-0.5">{unit}</span>}
        </div>
      </div>
      <p className="text-[11px] text-clinical-500 leading-relaxed pt-0.5">{description}</p>
    </div>
  );
}

function TableIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 3h18v18H3z" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}
