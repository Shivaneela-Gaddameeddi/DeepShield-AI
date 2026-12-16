import type { AnalysisResult, MediaFile, MediaType } from '@/types';

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** i;
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function detectMediaType(mimeType: string): MediaType | null {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  return null;
}

export function createMediaFile(file: File): MediaFile | null {
  const type = detectMediaType(file.type);
  if (!type) return null;
  return {
    id: crypto.randomUUID(),
    name: file.name,
    size: file.size,
    type,
    mimeType: file.type,
    lastModified: file.lastModified,
    previewUrl: type === 'image' ? URL.createObjectURL(file) : undefined,
  };
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function emptyResult(): AnalysisResult {
  return {
    authenticityAssessment: null,
    authenticityVerdict: null,
    modelConfidence: null,
    metadataFindings: null,
    sha256Hash: null,
    suspiciousFrames: null,
    analyzedAt: null,
  };
}

export function formatHash(hash: string | null): string {
  if (!hash) return '—';
  return `${hash.slice(0, 16)}…${hash.slice(-8)}`;
}
