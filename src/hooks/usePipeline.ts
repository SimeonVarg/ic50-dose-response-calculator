'use client';

import { useState, useCallback } from 'react';
import type {
  PipelineStage,
  ControlValues,
  AppError,
} from '@/types';
import { isValidCSVExtension } from '@/lib/validators';
import { parseCSV } from '@/lib/csv-parser';
import { normalize } from '@/lib/normalizer';
import { fitCurve } from '@/lib/curve-fitter';
import { interpolateCurve } from '@/lib/interpolator';

export interface UsePipelineReturn {
  state: PipelineStage;
  uploadFile: (file: File) => void;
  setControls: (controls: ControlValues) => void;
  runDemo: (file: File, controls: ControlValues) => void;
  reset: () => void;
}

/**
 * Pipeline state management hook.
 *
 * Orchestrates the IC50 dose-response calculation pipeline:
 * idle → parsing → parsed → normalizing → fitting → complete
 *
 * Any stage can transition to error, preserving the previous stage context.
 */
export function usePipeline(): UsePipelineReturn {
  const [state, setState] = useState<PipelineStage>({ stage: 'idle' });

  const uploadFile = useCallback((file: File) => {
    setState({ stage: 'parsing', file });

    // Validate file extension
    if (!isValidCSVExtension(file.name)) {
      const error: AppError = {
        code: 'INVALID_EXTENSION',
        message: 'This file type is not supported.',
        suggestion: 'Please upload a .csv file.',
      };
      setState({ stage: 'error', error, previousStage: 'parsing' });
      return;
    }

    // Parse CSV asynchronously
    parseCSV({ file })
      .then((result) => {
        setState({ stage: 'parsed', result });
      })
      .catch((err: AppError) => {
        setState({ stage: 'error', error: err, previousStage: 'parsing' });
      });
  }, []);

  const setControls = useCallback((controls: ControlValues) => {
    setState((currentState) => {
      if (currentState.stage !== 'parsed') {
        return currentState;
      }

      const parseResult = currentState.result;

      // Transition to normalizing
      const normalizingState: PipelineStage = {
        stage: 'normalizing',
        parseResult,
        controls,
      };

      // Perform synchronous pipeline: normalize → fit → interpolate
      try {
        const normalizedResult = normalize({
          data: parseResult.data,
          positiveControl: controls.positiveControl,
          negativeControl: controls.negativeControl,
        });

        const fitResult = fitCurve({ data: normalizedResult.data });

        // Determine concentration range for interpolation
        const concentrations = normalizedResult.data.map((d) => d.concentration);
        const minConcentration = Math.min(...concentrations);
        const maxConcentration = Math.max(...concentrations);

        const curvePoints = interpolateCurve({
          parameters: fitResult.parameters,
          minConcentration,
          maxConcentration,
        });

        return {
          stage: 'complete',
          fitResult,
          normalizedData: normalizedResult.data,
          curvePoints,
        };
      } catch (err) {
        return {
          stage: 'error',
          error: err as AppError,
          previousStage: normalizingState.stage,
        };
      }
    });
  }, []);

  const reset = useCallback(() => {
    setState({ stage: 'idle' });
  }, []);

  /**
   * Runs the full pipeline automatically with pre-specified controls.
   * Used for demo datasets where controls are known.
   */
  const runDemo = useCallback((file: File, controls: ControlValues) => {
    setState({ stage: 'parsing', file });

    parseCSV({ file })
      .then((result) => {
        try {
          const normalizedResult = normalize({
            data: result.data,
            positiveControl: controls.positiveControl,
            negativeControl: controls.negativeControl,
          });

          const fitResult = fitCurve({ data: normalizedResult.data });

          const concentrations = normalizedResult.data.map((d) => d.concentration);
          const minConcentration = Math.min(...concentrations);
          const maxConcentration = Math.max(...concentrations);

          const curvePoints = interpolateCurve({
            parameters: fitResult.parameters,
            minConcentration,
            maxConcentration,
          });

          setState({
            stage: 'complete',
            fitResult,
            normalizedData: normalizedResult.data,
            curvePoints,
          });
        } catch (err) {
          setState({
            stage: 'error',
            error: err as AppError,
            previousStage: 'fitting',
          });
        }
      })
      .catch((err: AppError) => {
        setState({ stage: 'error', error: err, previousStage: 'parsing' });
      });
  }, []);

  return { state, uploadFile, setControls, runDemo, reset };
}
