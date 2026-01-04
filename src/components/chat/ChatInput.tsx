import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { UploadingFile, FileAttachment } from '@/types/chat';
import { SUPPORTED_FILE_TYPES, MAX_FILE_SIZE, MAX_FILES_PER_MESSAGE } from '@/types/chat';
import { supabase } from '@/lib/supabase';
import FileUpload, { DragDropOverlay } from './FileUpload';

interface ChatInputProps {
  onSend: (message: string, attachments?: FileAttachment[]) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  userId?: string | null;
}

function getFileType(mimeType: string): 'image' | 'pdf' | 'text' | null {
  if (SUPPORTED_FILE_TYPES.image.includes(mimeType)) return 'image';
  if (SUPPORTED_FILE_TYPES.pdf.includes(mimeType)) return 'pdf';
  if (SUPPORTED_FILE_TYPES.text.includes(mimeType)) return 'text';
  return null;
}

export default function ChatInput({ onSend, onStop, isStreaming, disabled, userId }: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState<UploadingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [message]);

  // Focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Read text file content
  const readTextFile = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  // Upload file to Supabase storage
  const uploadFile = async (file: File, fileId: string): Promise<FileAttachment | null> => {
    try {
      const fileType = getFileType(file.type);
      if (!fileType) return null;

      const fileExt = file.name.split('.').pop();
      const fileName = `${userId || 'anonymous'}/${Date.now()}-${fileId}.${fileExt}`;

      // Upload to Supabase storage
      const { data, error } = await supabase.storage
        .from('chat-attachments')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('chat-attachments')
        .getPublicUrl(fileName);

      // Extract text content for text files
      let extractedText: string | undefined;
      if (fileType === 'text') {
        extractedText = await readTextFile(file);
      }

      return {
        id: fileId,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        file_url: urlData.publicUrl,
        storage_path: fileName,
        extracted_text: extractedText,
        type: fileType,
      };
    } catch (error) {
      console.error('Upload error:', error);
      return null;
    }
  };

  // Handle adding files
  const handleFilesAdd = useCallback(async (newFiles: File[]) => {
    const filesToAdd: UploadingFile[] = newFiles.map(file => {
      const fileType = getFileType(file.type);
      const id = crypto.randomUUID();
      
      // Create preview for images
      let preview: string | undefined;
      if (fileType === 'image') {
        preview = URL.createObjectURL(file);
      }

      return {
        id,
        file,
        name: file.name,
        type: fileType || 'text',
        preview,
        progress: 0,
      };
    });

    setFiles(prev => [...prev, ...filesToAdd]);

    // Upload files
    for (const uploadingFile of filesToAdd) {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setFiles(prev => prev.map(f => 
          f.id === uploadingFile.id && f.progress < 90
            ? { ...f, progress: f.progress + 10 }
            : f
        ));
      }, 100);

      const uploaded = await uploadFile(uploadingFile.file, uploadingFile.id);

      clearInterval(progressInterval);

      if (uploaded) {
        setFiles(prev => prev.map(f => 
          f.id === uploadingFile.id
            ? { ...f, progress: 100, uploaded }
            : f
        ));
      } else {
        setFiles(prev => prev.map(f => 
          f.id === uploadingFile.id
            ? { ...f, error: 'Upload failed', progress: 0 }
            : f
        ));
      }
    }
  }, [userId]);

  // Handle removing files
  const handleFileRemove = useCallback((fileId: string) => {
    setFiles(prev => {
      const file = prev.find(f => f.id === fileId);
      if (file?.preview) {
        URL.revokeObjectURL(file.preview);
      }
      return prev.filter(f => f.id !== fileId);
    });
  }, []);

  // Handle drag events
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) {
      setIsDragging(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounterRef.current = 0;

    const droppedFiles = Array.from(e.dataTransfer.files).filter(file => {
      const fileType = getFileType(file.type);
      return fileType && file.size <= MAX_FILE_SIZE;
    }).slice(0, MAX_FILES_PER_MESSAGE - files.length);

    if (droppedFiles.length > 0) {
      handleFilesAdd(droppedFiles);
    }
  }, [files.length, handleFilesAdd]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    
    const hasContent = message.trim() || files.some(f => f.uploaded);
    if (!hasContent || isStreaming || disabled) return;

    // Get uploaded attachments
    const attachments = files
      .filter(f => f.uploaded)
      .map(f => f.uploaded!);

    onSend(message.trim(), attachments.length > 0 ? attachments : undefined);
    setMessage('');
    
    // Clean up file previews
    files.forEach(f => {
      if (f.preview) URL.revokeObjectURL(f.preview);
    });
    setFiles([]);

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const validFiles = Array.from(e.target.files).filter(file => {
        const fileType = getFileType(file.type);
        return fileType && file.size <= MAX_FILE_SIZE;
      }).slice(0, MAX_FILES_PER_MESSAGE - files.length);

      if (validFiles.length > 0) {
        handleFilesAdd(validFiles);
      }
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const isUploading = files.some(f => f.progress > 0 && f.progress < 100);

  return (
    <div 
      className="relative border-t border-gray-800 bg-gray-900/95 backdrop-blur-xl"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <DragDropOverlay isDragging={isDragging} />
      
      <div className="max-w-3xl mx-auto p-4">
        <form onSubmit={handleSubmit} className="relative">
          <div className="relative bg-gray-800/80 rounded-2xl border border-gray-700 focus-within:border-emerald-500/50 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all shadow-lg overflow-hidden">
            {/* File previews */}
            <FileUpload
              files={files}
              onFilesAdd={handleFilesAdd}
              onFileRemove={handleFileRemove}
              disabled={disabled || isStreaming}
            />

            <div className="flex items-end">
              {/* Attachment button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || isStreaming || files.length >= MAX_FILES_PER_MESSAGE}
                className="p-3 text-gray-500 hover:text-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Attach files"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
              </button>

              <textarea
                ref={textareaRef}
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={files.length > 0 ? "Add a message about your files..." : "Message AI..."}
                disabled={disabled}
                rows={1}
                className="flex-1 bg-transparent text-white placeholder-gray-500 py-3 pr-14 resize-none focus:outline-none max-h-[200px] scrollbar-thin scrollbar-thumb-gray-600 text-base"
              />
              
              <div className="absolute right-2 bottom-2">
                {isStreaming ? (
                  <button
                    type="button"
                    onClick={onStop}
                    className="p-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all shadow-lg shadow-red-500/20 hover:shadow-red-500/30"
                    title="Stop generating"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={(!message.trim() && !files.some(f => f.uploaded)) || disabled || isUploading}
                    className={`p-2.5 rounded-xl transition-all ${
                      (message.trim() || files.some(f => f.uploaded)) && !disabled && !isUploading
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-600 hover:to-teal-700 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30'
                        : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    }`}
                    title="Send message"
                  >
                    {isUploading ? (
                      <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19V5m0 0l-7 7m7-7l7 7" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>
        
        <div className="flex items-center justify-center gap-2 mt-3">
          <p className="text-xs text-gray-500">
            Drop files or click <svg className="w-3 h-3 inline mx-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg> to attach
          </p>
          <span className="text-gray-700">|</span>
          <p className="text-xs text-gray-500">
            <kbd className="px-1.5 py-0.5 bg-gray-800 rounded text-gray-400 font-mono text-[10px]">Enter</kbd> to send
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={[...SUPPORTED_FILE_TYPES.image, ...SUPPORTED_FILE_TYPES.pdf, ...SUPPORTED_FILE_TYPES.text].join(',')}
        onChange={handleFileInputChange}
        className="hidden"
      />
    </div>
  );
}
