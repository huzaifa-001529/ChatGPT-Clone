import React, { useCallback, useRef } from 'react';
import type { UploadingFile } from '@/types/chat';
import { SUPPORTED_FILE_TYPES, MAX_FILE_SIZE, MAX_FILES_PER_MESSAGE } from '@/types/chat';

interface FileUploadProps {
  files: UploadingFile[];
  onFilesAdd: (files: File[]) => void;
  onFileRemove: (fileId: string) => void;
  disabled?: boolean;
}

function getFileType(mimeType: string): 'image' | 'pdf' | 'text' | null {
  if (SUPPORTED_FILE_TYPES.image.includes(mimeType)) return 'image';
  if (SUPPORTED_FILE_TYPES.pdf.includes(mimeType)) return 'pdf';
  if (SUPPORTED_FILE_TYPES.text.includes(mimeType)) return 'text';
  return null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FileUpload({ files, onFilesAdd, onFileRemove, disabled }: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles || disabled) return;

    const validFiles: File[] = [];
    const currentCount = files.length;

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      
      // Check max files
      if (currentCount + validFiles.length >= MAX_FILES_PER_MESSAGE) {
        break;
      }

      // Check file type
      const fileType = getFileType(file.type);
      if (!fileType) {
        console.warn(`Unsupported file type: ${file.type}`);
        continue;
      }

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        console.warn(`File too large: ${file.name}`);
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      onFilesAdd(validFiles);
    }
  }, [files.length, onFilesAdd, disabled]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files);
    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  if (files.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 p-3 border-b border-gray-700">
      {files.map(file => (
        <div
          key={file.id}
          className="relative group flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-xl border border-gray-700"
        >
          {/* File preview/icon */}
          {file.type === 'image' && file.preview ? (
            <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-900 flex-shrink-0">
              <img
                src={file.preview}
                alt={file.name}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
              file.type === 'pdf' ? 'bg-red-500/20' : 'bg-blue-500/20'
            }`}>
              {file.type === 'pdf' ? (
                <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              )}
            </div>
          )}

          {/* File info */}
          <div className="min-w-0 max-w-[120px]">
            <p className="text-sm text-white truncate">{file.name}</p>
            <p className="text-xs text-gray-500">
              {file.progress < 100 ? `${file.progress}%` : formatFileSize(file.file.size)}
            </p>
          </div>

          {/* Progress bar */}
          {file.progress < 100 && !file.error && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-700 rounded-b-xl overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${file.progress}%` }}
              />
            </div>
          )}

          {/* Error indicator */}
          {file.error && (
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          )}

          {/* Remove button */}
          <button
            onClick={() => onFileRemove(file.id)}
            className="absolute -top-2 -right-2 w-5 h-5 bg-gray-700 hover:bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
          >
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}

      {/* Add more files button */}
      {files.length < MAX_FILES_PER_MESSAGE && (
        <button
          onClick={openFilePicker}
          disabled={disabled}
          className="w-10 h-10 rounded-xl border-2 border-dashed border-gray-700 hover:border-gray-600 flex items-center justify-center text-gray-500 hover:text-gray-400 transition-colors disabled:opacity-50"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={[...SUPPORTED_FILE_TYPES.image, ...SUPPORTED_FILE_TYPES.pdf, ...SUPPORTED_FILE_TYPES.text].join(',')}
        onChange={handleInputChange}
        className="hidden"
      />
    </div>
  );
}

// Drag and drop overlay component
export function DragDropOverlay({ isDragging }: { isDragging: boolean }) {
  if (!isDragging) return null;

  return (
    <div className="absolute inset-0 z-50 bg-gray-900/95 backdrop-blur-sm flex items-center justify-center pointer-events-none">
      <div className="text-center">
        <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-emerald-500/20 flex items-center justify-center border-2 border-dashed border-emerald-500">
          <svg className="w-10 h-10 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>
        <p className="text-xl font-semibold text-white mb-2">Drop files here</p>
        <p className="text-gray-400">Images, PDFs, and text files supported</p>
      </div>
    </div>
  );
}
