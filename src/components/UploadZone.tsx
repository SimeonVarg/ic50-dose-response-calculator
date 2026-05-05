'use client';

import React, { useCallback, useRef, useState } from 'react';
import { UploadZoneProps } from '@/types';
import { isValidCSVExtension } from '@/lib/validators';

export function UploadZone({ onFileAccepted, onError, state, errorMessage }: UploadZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);

  const effectiveState = isDragOver ? 'drag-hover' : state;

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (dragCounterRef.current === 1) {
      setIsDragOver(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current === 0) {
      setIsDragOver(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleFile = useCallback(
    (file: File) => {
      if (!isValidCSVExtension(file.name)) {
        onError({
          code: 'INVALID_EXTENSION',
          message: 'This file type is not supported.',
          suggestion: 'Please upload a .csv file.',
        });
        return;
      }
      onFileAccepted(file);
    },
    [onFileAccepted, onError]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounterRef.current = 0;
      setIsDragOver(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleFile(files[0]);
      }
    },
    [handleFile]
  );

  const handleClick = useCallback(() => {
    if (state !== 'processing') {
      fileInputRef.current?.click();
    }
  }, [state]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFile(files[0]);
      }
      e.target.value = '';
    },
    [handleFile]
  );

  const borderClasses = (() => {
    switch (effectiveState) {
      case 'drag-hover':
        return 'border-teal-500 bg-teal-950/30';
      case 'processing':
        return 'border-clinical-700 bg-clinical-900/50';
      case 'error':
        return 'border-amber-700/60 bg-amber-950/20';
      default:
        return 'border-clinical-700/60 hover:border-clinical-500 bg-clinical-900/40';
    }
  })();

  const cursorClass = state === 'processing' ? 'cursor-wait' : 'cursor-pointer';

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      aria-label="Upload CSV file"
      className={`relative flex flex-col items-center justify-center w-full min-h-[200px] rounded-lg border border-dashed transition-all duration-150 ${borderClasses} ${cursorClass} p-8`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        onChange={handleInputChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* Marching-ants SVG overlay on drag-hover */}
      {effectiveState === 'drag-hover' && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none rounded-lg overflow-hidden"
          aria-hidden="true"
        >
          <rect
            x="1"
            y="1"
            width="calc(100% - 2px)"
            height="calc(100% - 2px)"
            rx="7"
            fill="none"
            stroke="#14b8a6"
            strokeWidth="2"
            strokeDasharray="8 4"
            className="motion-safe:animate-[marchingAnts_1s_linear_infinite]"
          />
        </svg>
      )}

      {state === 'processing' ? (
        <div className="flex flex-col items-center gap-3">
          <div className="h-1 w-32 rounded-full bg-clinical-800 overflow-hidden">
            <div className="h-full w-2/3 bg-teal-500 rounded-full animate-pulse" />
          </div>
          <p className="text-xs text-clinical-400 font-mono">Processing…</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <svg
            className={`h-8 w-8 ${effectiveState === 'drag-hover' ? 'text-teal-400' : effectiveState === 'error' ? 'text-amber-500' : 'text-clinical-500'}`}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
            />
          </svg>

          {effectiveState === 'drag-hover' ? (
            <p className="text-sm text-teal-400 font-medium">Release to upload</p>
          ) : (
            <>
              <p className="text-sm text-clinical-300">
                Drop CSV here or <span className="text-teal-400 underline underline-offset-2">browse</span>
              </p>
              <p className="text-[11px] text-clinical-500 font-mono">
                .csv • plate reader format
              </p>
            </>
          )}

          {effectiveState === 'error' && errorMessage && (
            <p className="mt-2 text-xs text-amber-400 text-center">
              {errorMessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
