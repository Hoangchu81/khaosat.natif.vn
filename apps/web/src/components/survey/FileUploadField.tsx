'use client';

import { useRef, useState } from 'react';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_BYTES = 5 * 1024 * 1024;

interface Props {
  label: string;
  hint?: string;
  multiple?: boolean;
  existingFiles?: string[];
  onUpload: (files: File[]) => Promise<void>;
  uploading?: boolean;
  accept?: string;
}

export function FileUploadField({
  label,
  hint,
  multiple = false,
  existingFiles = [],
  onUpload,
  uploading = false,
  accept = '.pdf,.jpg,.jpeg,.png',
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  function validate(files: File[]): string | null {
    for (const f of files) {
      if (!ALLOWED_TYPES.includes(f.type)) {
        return `"${f.name}": chỉ chấp nhận PDF/JPG/PNG.`;
      }
      if (f.size > MAX_BYTES) {
        return `"${f.name}": dung lượng tối đa 5MB.`;
      }
    }
    return null;
  }

  async function handleFiles(files: File[]) {
    setError('');
    const err = validate(files);
    if (err) { setError(err); return; }
    try {
      await onUpload(files);
    } catch (e: unknown) {
      setError((e as Error).message ?? 'Tải lên thất bại.');
    }
  }

  const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path;

  return (
    <div>
      <p className="text-xs font-semibold text-gray-600 mb-1">{label}</p>
      {hint && <p className="text-xs text-gray-400 mb-1.5">{hint}</p>}

      {existingFiles.length > 0 && (
        <div className="mb-2 space-y-1">
          {existingFiles.map((f, i) => (
            <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg text-xs text-green-700">
              <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span className="truncate">{baseName(f)}</span>
            </div>
          ))}
        </div>
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label={`Tải lên ${label}`}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(Array.from(e.dataTransfer.files));
        }}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors select-none ${
          dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
        } ${uploading ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple={multiple}
          accept={accept}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) {
              handleFiles(Array.from(e.target.files));
            }
            e.target.value = '';
          }}
        />
        {uploading ? (
          <p className="text-xs text-blue-600 animate-pulse">Đang tải lên…</p>
        ) : (
          <>
            <svg className="w-6 h-6 mx-auto mb-1 text-gray-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1m-4-8-4-4m0 0L8 8m4-4v12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="text-xs text-gray-500">
              Kéo thả hoặc <span className="text-blue-600 underline">nhấn để chọn tệp</span>
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              PDF/JPG/PNG{multiple ? ', nhiều tệp' : ''} — tối đa 5MB mỗi tệp
            </p>
          </>
        )}
      </div>

      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}
