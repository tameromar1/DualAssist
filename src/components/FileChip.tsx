import { motion } from 'framer-motion';
import { FileText, Image, File, X, Loader2 } from 'lucide-react';
import { formatFileSize } from '../lib/fileProcessor';
import type { ProcessedFile } from '../lib/fileProcessor';

interface FileChipProps {
  file: ProcessedFile | null;
  fileName: string;
  fileSize: number;
  isProcessing: boolean;
  onRemove: () => void;
}

function getFileIcon(name: string) {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return FileText;
  if (['jpg', 'jpeg', 'png'].includes(ext ?? '')) return Image;
  if (ext === 'txt') return FileText;
  return File;
}

export default function FileChip({ file, fileName, fileSize, isProcessing, onRemove }: FileChipProps) {
  const Icon = getFileIcon(fileName);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.95 }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: 'rgba(255,255,255,0.04)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '12px',
        padding: '12px 16px',
      }}
    >
      <div
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          background: 'rgba(124,58,237,0.15)',
        }}
      >
        {isProcessing ? (
          <Loader2 size={16} color="#7C3AED" style={{ animation: 'spin 1s linear infinite' }} />
        ) : (
          <Icon size={16} color="#7C3AED" />
        )}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '14px', color: '#fff', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fileName}</p>
        <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', margin: 0 }}>
          {isProcessing ? 'Processing...' : (
            <>
              {formatFileSize(fileSize)}
              {file?.extractedText && ` · ${file.extractedText.length.toLocaleString()} chars extracted`}
            </>
          )}
        </p>
      </div>

      <button
        onClick={onRemove}
        title="Remove file"
        style={{
          padding: '4px',
          borderRadius: '6px',
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          flexShrink: 0,
          transition: 'background 0.15s',
          display: 'flex',
          alignItems: 'center',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)'; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
      >
        <X size={14} color="rgba(255,255,255,0.4)" />
      </button>
    </motion.div>
  );
}
