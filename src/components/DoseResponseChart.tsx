'use client';

import React from 'react';
import {
  ComposedChart,
  Line,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { NormalizedDataPoint, CurvePoint } from '@/types';

interface DoseResponseChartProps {
  normalizedData: NormalizedDataPoint[];
  curvePoints: CurvePoint[];
  ic50: number;
  chartTitle?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: Record<string, number>;
    dataKey: string;
    name: string;
  }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const data = payload[0].payload;
  const concentration = data.concentration;
  const viability =
    data.viabilityPercent !== undefined
      ? data.viabilityPercent
      : data.predictedViability;

  return (
    <div className="rounded border border-clinical-700 bg-clinical-900 px-3 py-2 shadow-lg">
      <p className="text-xs text-clinical-400">
        <span className="text-clinical-300">Conc:</span>{' '}
        <span className="font-mono text-teal-400">{concentration.toExponential(2)}</span>
      </p>
      <p className="text-xs text-clinical-400 mt-0.5">
        <span className="text-clinical-300">Viability:</span>{' '}
        <span className="font-mono text-white">{viability.toFixed(1)}%</span>
      </p>
    </div>
  );
}

export default function DoseResponseChart({
  normalizedData,
  curvePoints,
  ic50,
  chartTitle = 'Dose-Response Curve',
}: DoseResponseChartProps) {
  return (
    <div className="w-full surface-primary rounded-lg p-6 sm:p-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-clinical-400">{chartTitle}</h2>
        <span className="font-mono text-xs text-clinical-500">log₁₀ scale</span>
      </div>
      <ResponsiveContainer width="100%" height={420}>
        <ComposedChart
          margin={{ top: 16, right: 24, bottom: 48, left: 56 }}
        >
          <XAxis
            dataKey="concentration"
            type="number"
            scale="log"
            domain={['auto', 'auto']}
            allowDataOverflow
            label={{
              value: 'Concentration (M)',
              position: 'insideBottom',
              offset: -8,
              style: { fontSize: 11, fill: '#64748b', fontFamily: 'IBM Plex Mono' },
            }}
            tickFormatter={(value: number) => value.toExponential(0)}
            stroke="#334155"
            tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'IBM Plex Mono' }}
            axisLine={{ stroke: '#334155' }}
            tickLine={{ stroke: '#334155' }}
          />
          <YAxis
            dataKey="predictedViability"
            type="number"
            domain={['auto', 'auto']}
            label={{
              value: 'Viability (%)',
              angle: -90,
              position: 'insideLeft',
              offset: -8,
              style: { fontSize: 11, fill: '#64748b', fontFamily: 'IBM Plex Mono' },
            }}
            stroke="#334155"
            tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'IBM Plex Mono' }}
            axisLine={{ stroke: '#334155' }}
            tickLine={{ stroke: '#334155' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="top"
            height={32}
            wrapperStyle={{ fontSize: 11, color: '#94a3b3' }}
          />
          <ReferenceLine
            x={ic50}
            stroke="#14b8a6"
            strokeDasharray="4 4"
            strokeWidth={1.5}
            label={{
              value: `IC50: ${ic50.toExponential(2)}`,
              position: 'top',
              fill: '#14b8a6',
              fontSize: 10,
              fontFamily: 'IBM Plex Mono',
            }}
          />
          <Line
            data={curvePoints}
            dataKey="predictedViability"
            type="monotone"
            stroke="#f0fdfa"
            strokeWidth={2.5}
            dot={false}
            name="4PL Fit"
            isAnimationActive={false}
          />
          <Scatter
            data={normalizedData}
            dataKey="viabilityPercent"
            fill="#5eead4"
            fillOpacity={0.5}
            stroke="#14b8a6"
            strokeWidth={1.5}
            name="Observed"
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
