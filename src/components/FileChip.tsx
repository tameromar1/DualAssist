import { motion } from 'framer-motion';
import { formatFileSize } from '../lib/fileProcessor';
import type { ProcessedFile } from '../lib/fileProcessor';

interface FileChipProps {
  file: ProcessedFile | null;
  fileName: string;
  fileSize: number;
  isProcessing: boolean;
  previewSrc?: string;
  onRemove: () => void;
}

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return 'description';
  if (['jpg', 'jpeg', 'png'].includes(ext ?? '')) return 'image';
  if (ext === 'txt') return 'article';
  return 'insert_drive_file';
}

export default function FileChip({ file, fileName, fileSize, isProcessing, previewSrc, onRemove }: FileChipProps) {
  const icon = getFileIcon(fileName);
  const isImage = !!previewSrc;
  const ext = fileName.split('.').pop()?.toUpperCase() ?? 'FILE';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.95 }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: 'var(--surface-container)',
        border: '1px solid rgba(81, 68, 59, 0.15)',
        borderRadius: 'var(--radius-lg)',
        padding: '8px 12px',
      }}
    >
      {/* Preview: thumbnail for images, type badge for other files */}
      <div style={{ flexShrink: 0 }}>
        {isProcessing ? (
          <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-md)', background: 'rgba(250, 185, 131, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '18px', color: 'var(--primary)', animation: 'spin 1s linear infinite' }}>
              progress_activity
            </span>
          </div>
        ) : isImage ? (
          <img
            src={previewSrc}
            alt="Preview"
            style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: 'var(--radius-md)', display: 'block' }}
          />
        ) : (
          <div style={{ width: '36px', height: '36px', borderRadius: 'var(--radius-md)', background: 'rgba(250, 185, 131, 0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
            <span className="material-symbols-outlined" style={{ fontSize: '14px', color: 'var(--primary)' }}>
              {icon}
            </span>
            <span style={{ fontSize: '8px', fontWeight: 700, color: 'var(--primary)', letterSpacing: '0.04em' }}>{ext}</span>
          </div>
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '13px', color: 'var(--on-surface)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {isImage ? 'Image attached' : fileName}
        </p>
        <p style={{ fontSize: '11px', color: 'var(--on-surface-variant)', opacity: 0.6, margin: 0 }}>
          {isProcessing ? 'Processing...' : (
            <>
              {formatFileSize(fileSize)}
              {file?.extractedText && ` · ${file.extractedText.length.toLocaleString()} chars`}
            </>
          )}
        </p>
      </div>

      <button
        onClick={onRemove}
        title="Remove file"
        style={{
          padding: '4px',
          borderRadius: 'var(--radius-md)',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          flexShrink: 0,
          transition: 'var(--transition)',
          display: 'flex',
          alignItems: 'center',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(81, 68, 59, 0.15)'; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: '16px', color: 'var(--on-surface-variant)', opacity: 0.6 }}>
          close
        </span>
      </button>
    </motion.div>
  );
}
