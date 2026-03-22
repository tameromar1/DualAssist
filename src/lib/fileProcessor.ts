import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export interface ProcessedFile {
  name: string;
  type: 'text' | 'pdf' | 'image';
  mimeType: string;
  size: number;
  extractedText: string | null;
  base64Data: string | null;
}

const ACCEPTED_TYPES = [
  'text/plain',
  'application/pdf',
  'image/jpeg',
  'image/png',
];

const ACCEPTED_EXTENSIONS = ['.txt', '.pdf', '.jpg', '.jpeg', '.png'];

export function isFileAccepted(file: File): boolean {
  const ext = '.' + file.name.split('.').pop()?.toLowerCase();
  return ACCEPTED_TYPES.includes(file.type) || ACCEPTED_EXTENSIONS.includes(ext);
}

export function getAcceptString(): string {
  return '.txt,.pdf,.jpg,.jpeg,.png';
}

export async function processFile(file: File): Promise<ProcessedFile> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (ext === 'txt' || file.type === 'text/plain') {
    return processTextFile(file);
  }

  if (ext === 'pdf' || file.type === 'application/pdf') {
    return processPdfFile(file);
  }

  if (['jpg', 'jpeg', 'png'].includes(ext) || file.type.startsWith('image/')) {
    return processImageFile(file);
  }

  throw new Error(`Unsupported file type: ${file.name}`);
}

async function processTextFile(file: File): Promise<ProcessedFile> {
  const text = await file.text();
  return {
    name: file.name,
    type: 'text',
    mimeType: file.type || 'text/plain',
    size: file.size,
    extractedText: text,
    base64Data: null,
  };
}

async function processPdfFile(file: File): Promise<ProcessedFile> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .filter((item) => 'str' in item)
      .map((item) => (item as { str: string }).str)
      .join(' ');
    fullText += pageText + '\n\n';
  }

  fullText = fullText.trim();

  // If very little text extracted, it's likely a scanned PDF — use OCR
  if (fullText.length < 50) {
    const ocrText = await ocrPdf(arrayBuffer, pdf.numPages);
    if (ocrText.length > fullText.length) {
      fullText = ocrText;
    }
  }

  return {
    name: file.name,
    type: 'pdf',
    mimeType: 'application/pdf',
    size: file.size,
    extractedText: fullText || 'Could not extract text from this PDF.',
    base64Data: null,
  };
}

async function ocrPdf(arrayBuffer: ArrayBuffer, numPages: number): Promise<string> {
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');

    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    // OCR up to first 5 pages to avoid long processing
    const pagesToProcess = Math.min(numPages, 5);

    for (let i = 1; i <= pagesToProcess; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2 });

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      const imageData = canvas.toDataURL('image/png');
      const { data } = await worker.recognize(imageData);
      fullText += data.text + '\n\n';

      canvas.remove();
    }

    await worker.terminate();
    return fullText.trim();
  } catch {
    return '';
  }
}

async function processImageFile(file: File): Promise<ProcessedFile> {
  // Convert to base64 for Claude vision API
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);

  // Also try OCR for text extraction
  let extractedText: string | null = null;
  try {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng');
    const { data } = await worker.recognize(file);
    if (data.text.trim().length > 10) {
      extractedText = data.text.trim();
    }
    await worker.terminate();
  } catch {
    // OCR failed, that's fine — we still have the base64 for vision
  }

  return {
    name: file.name,
    type: 'image',
    mimeType: file.type || 'image/png',
    size: file.size,
    extractedText,
    base64Data: base64,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
