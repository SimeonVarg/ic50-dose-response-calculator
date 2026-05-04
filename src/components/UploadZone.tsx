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
      // Reset input so the same file can be re-selected
      e.target.value = '';
    },
    [handleFile]
  );

  const borderClasses = (() => {
    switch (effectiveState) {
      case 'drag-hover':
        return 'border-blue-500 bg-blue-50/50 border-solid shadow-md shadow-blue-100';
      case 'processing':
        return 'border-gray-200 bg-gray-50 border-dashed';
      case 'error':
        return 'border-red-400 bg-red-50 border-solid';
      default:
        return 'border-gray-200 hover:border-blue-300 hover:shadow-sm bg-white border-dashed';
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
      className={`relative flex flex-col items-center justify-center w-full min-h-[240px] rounded-xl border-2 transition-all duration-200 ${borderClasses} ${cursorClass} p-8`}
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

      {state === 'processing' ? (
        <div className="flex flex-col items-center gap-3">
          <svg
            className="animate-spin h-10 w-10 text-blue-500"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <p className="text-sm text-gray-600 font-medium">Processing file…</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          {/* Upload icon */}
          <svg
            className={`h-12 w-12 ${effectiveState === 'drag-hover' ? 'text-blue-500' : effectiveState === 'error' ? 'text-red-400' : 'text-gray-400'}`}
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
            <p className="text-sm text-blue-600 font-medium">Drop your file here</p>
          ) : (
            <>
              <p className="text-sm text-gray-700 font-medium">
                Drag and drop your CSV file here
              </p>
              <p className="text-xs text-gray-500">
                or click to browse
              </p>
            </>
          )}

          {effectiveState === 'error' && errorMessage && (
            <p className="mt-2 text-sm text-red-600 font-medium text-center">
              {errorMessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
