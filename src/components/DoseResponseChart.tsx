'use client';

import React from 'react';
import {
  ComposedChart,
  Line,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Brush,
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
    <div className="rounded border border-gray-200 bg-white p-2 shadow-sm">
      <p className="text-sm text-gray-700">
        <span className="font-medium">Concentration:</span>{' '}
        {concentration.toExponential(3)}
      </p>
      <p className="text-sm text-gray-700">
        <span className="font-medium">Viability:</span>{' '}
        {viability.toFixed(2)}%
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
    <div className="w-full rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="mb-4 text-center text-lg font-semibold text-gray-900">
        {chartTitle}
      </h2>
      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart
          margin={{ top: 20, right: 30, bottom: 60, left: 60 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="concentration"
            type="number"
            scale="log"
            domain={['auto', 'auto']}
            allowDataOverflow
            label={{
              value: 'Concentration (M)',
              position: 'insideBottom',
              offset: -10,
              style: { fontSize: 12, fill: '#4b5563' },
            }}
            tickFormatter={(value: number) => value.toExponential(0)}
            stroke="#6b7280"
            tick={{ fontSize: 11 }}
          />
          <YAxis
            dataKey="predictedViability"
            type="number"
            domain={[0, 'auto']}
            label={{
              value: 'Viability (%)',
              angle: -90,
              position: 'insideLeft',
              offset: -10,
              style: { fontSize: 12, fill: '#4b5563' },
            }}
            stroke="#6b7280"
            tick={{ fontSize: 11 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend verticalAlign="top" height={36} />
          <ReferenceLine
            x={ic50}
            stroke="#ef4444"
            strokeDasharray="5 5"
            strokeWidth={1.5}
            label={{
              value: `IC50: ${ic50.toExponential(3)}`,
              position: 'top',
              fill: '#ef4444',
              fontSize: 11,
            }}
          />
          <Line
            data={curvePoints}
            dataKey="predictedViability"
            type="monotone"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
            name="Fitted Curve"
            isAnimationActive={false}
          />
          <Scatter
            data={normalizedData}
            dataKey="viabilityPercent"
            fill="#8b5cf6"
            name="Data Points"
            shape="circle"
            isAnimationActive={false}
          />
          <Brush
            dataKey="concentration"
            height={20}
            stroke="#9ca3af"
            y={360}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
