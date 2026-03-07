'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { CloudArrowUpIcon, DocumentIcon, XMarkIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';
import { ProgressBar } from './Loading';

interface FileUploadProps {
  onUpload: (files: File[]) => Promise<void>;
  accept?: Record<string, string[]> | string;
  maxSize?: number;
  multiple?: boolean;
  description?: string;
  className?: string;
}

export const FileUpload = ({
  onUpload,
  accept = { 'application/pdf': ['.pdf'] },
  maxSize = 10 * 1024 * 1024, // 10MB
  multiple = false,
  description,
  className,
}: FileUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Normalize accept prop to Record format
  const normalizedAccept: Record<string, string[]> = typeof accept === 'string' 
    ? { 'application/pdf': [accept] } 
    : accept;

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      const selectedFile = acceptedFiles[0];
      setFile(selectedFile);
      setError(null);
      setUploading(true);
      setProgress(0);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      try {
        await onUpload(acceptedFiles);
        setProgress(100);
        setTimeout(() => {
          setFile(null);
          setProgress(0);
        }, 1000);
      } catch (err: any) {
        setError(err.message || 'Upload failed');
        setProgress(0);
      } finally {
        clearInterval(progressInterval);
        setUploading(false);
      }
    },
    [onUpload]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: normalizedAccept,
    maxSize,
    multiple,
    disabled: uploading,
  });

  const removeFile = () => {
    setFile(null);
    setError(null);
    setProgress(0);
  };

  return (
    <div className={className}>
      <div
        {...getRootProps()}
        className={clsx(
          'relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300',
          isDragActive && !isDragReject && 'border-primary-500 bg-primary-500/10',
          isDragReject && 'border-red-500 bg-red-500/10',
          !isDragActive && !isDragReject && 'border-dark-600 hover:border-dark-500 hover:bg-dark-800/30',
          uploading && 'pointer-events-none opacity-75'
        )}
      >
        <input {...getInputProps()} />
        
        <AnimatePresence mode="wait">
          {!file ? (
            <motion.div
              key="dropzone"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center"
            >
              <div className="p-4 rounded-2xl bg-dark-700/50 mb-4">
                <CloudArrowUpIcon className={clsx(
                  'w-10 h-10 transition-colors',
                  isDragActive ? 'text-primary-400' : 'text-dark-400'
                )} />
              </div>
              <p className="text-dark-200 font-medium mb-1">
                {isDragActive ? 'Drop your file here' : 'Drag & drop your PDF here'}
              </p>
              <p className="text-sm text-dark-400">
                or click to browse (max {Math.round(maxSize / 1024 / 1024)}MB)
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="file-preview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-4"
            >
              <div className="p-3 rounded-xl bg-primary-500/10">
                <DocumentIcon className="w-8 h-8 text-primary-400" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-dark-100 font-medium truncate">{file.name}</p>
                <p className="text-sm text-dark-400">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
                {uploading && (
                  <ProgressBar value={progress} size="sm" className="mt-2" />
                )}
              </div>
              {!uploading && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile();
                  }}
                  className="p-2 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-700/50"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {error && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 text-sm text-red-400"
        >
          {error}
        </motion.p>
      )}
    </div>
  );
};

export default FileUpload;
