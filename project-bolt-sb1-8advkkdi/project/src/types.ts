export type MediaType = 'image' | 'video' | 'audio';

export type AnalysisStatus = 'awaiting' | 'uploading' | 'analyzing' | 'complete' | 'error';

export interface MediaFile {
  id: string;
  name: string;
  size: number;
  type: MediaType;
  mimeType: string;
  lastModified: number;
  previewUrl?: string;
  raw?: File;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percent: number;
}

export interface MetadataFinding {
  label: string;
  value: string;
  flag?: 'ok' | 'warning' | 'missing';
}

/**
 * Result payload shape returned by the detection backend.
 * The frontend never fabricates these values; every field is
 * populated only when a real backend responds.
 */

export interface AnalysisResult {
  authenticityAssessment: string | null;
  authenticityVerdict: 'authentic' | 'suspicious' | 'manipulated' | 'inconclusive' | null;
  modelConfidence: number | null;
  metadataFindings: MetadataFinding[] | null;
  sha256Hash: string | null;
  suspiciousFrames: SuspiciousFrame[] | null;
  analyzedAt: string | null;

  integrityCheck?: string | null;
  aiDetectionStatus?: string | null;
  deepfakeVerdict?: string | null;

  videoDurationSeconds?: number | null;
  videoFps?: number | null;
  totalVideoFrames?: number | null;
  analyzedFrameCount?: number | null;
  videoFrames?: VideoFrameResult[] | null;

  error?: string;
}

export interface SuspiciousFrame {
  timestamp: string;
  reason: string;
  confidence: number;
}

export interface VideoFrameResult {
  timestamp_seconds: number;
  frame_number: number;
  verdict: 'REAL' | 'FAKE';
  confidence: number;
  fake_probability: number;
  real_probability: number;
}

export interface HistoryEntry {
  id: string;
  file: MediaFile;
  startedAt: string;
  status: 'complete' | 'error';
  result?: AnalysisResult;
  error?: string;
}

export interface ForensicReport {
  id: string;
  entryId: string;
  fileName: string;
  createdAt: string;
  sha256Hash: string | null;
  verdict: AnalysisResult['authenticityVerdict'];
  modelConfidence: number | null;
}
