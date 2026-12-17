import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { AnalysisResult, ForensicReport, HistoryEntry, MediaFile } from '@/types';

declare module '@/types' {
  interface MediaFile {
    raw?: File;
  }
}
import { emptyResult } from '@/lib/media';

interface AppState {
  history: HistoryEntry[];
  reports: ForensicReport[];
  activeFile: MediaFile | null;
  activeResult: AnalysisResult;
  setActiveFile: (file: MediaFile | null) => void;
  setActiveResult: (result: AnalysisResult) => void;
  startAnalysis: (file: MediaFile) => Promise<void>;
  clearActive: () => void;
  totalAnalyzed: number;
  suspiciousCount: number;
}

const AppContext = createContext<AppState | null>(null);

/**
 * Calls the real detection backend endpoint. Returns null when no
 * backend is configured so the UI can remain in "awaiting" state
 * instead of fabricating results.
 */

async function requestAnalysis(file: MediaFile): Promise<AnalysisResult | null> {
  const apiBase =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  'https://deepshield-backend-shiv.onrender.com';
  console.log("DEEPSHIELD API URL:", apiBase);
  if (!file.raw) {
    throw new Error('Original media file is missing.');
  }

  // Step 1: Upload the original file
  const formData = new FormData();
  formData.append('file', file.raw);

  const uploadResponse = await fetch(`${apiBase}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!uploadResponse.ok) {
    throw new Error(`Upload failed: ${uploadResponse.status}`);
  }

  const uploadData = await uploadResponse.json();

  if (!uploadData.file_id) {
    throw new Error('Backend did not return a file ID.');
  }

  // Step 2: Request the preliminary forensic report
  const analyzeResponse = await fetch(
    `${apiBase}/analyze?file_id=${encodeURIComponent(uploadData.file_id)}`,
    { method: 'POST' }
  );

  if (!analyzeResponse.ok) {
    throw new Error(`Analysis failed: ${analyzeResponse.status}`);
  }

  const analysisData = await analyzeResponse.json();
  const report = analysisData.report;

  if (!report) {
    throw new Error('Backend did not return a forensic report.');
  }

  // Step 3: Map backend results to frontend format

  // Step 3: Map backend results to frontend format
  const video = report.video_detection;
  const image = report.image_detection;
  const backendVerdict = report.deepfake_verdict;

  const frontendVerdict: AnalysisResult['authenticityVerdict'] =
    backendVerdict === 'REAL'
      ? 'authentic'
      : backendVerdict === 'FAKE'
        ? 'manipulated'
        : 'inconclusive';

const frames = video?.frames ?? [];

  return {
    authenticityAssessment: report.analysis_status ?? null,

    authenticityVerdict:
      backendVerdict === 'REAL' || backendVerdict === 'FAKE'
        ? frontendVerdict
        : null,

    modelConfidence:
      report.model_confidence ??
      image?.confidence ??
      video?.confidence ??
      null,

    metadataFindings: report.metadata_analysis?.metadata
      ? Object.entries(report.metadata_analysis.metadata).map(
          ([label, value]) => ({
            label,
            value: String(value),
          })
        )
      : null,

    sha256Hash: report.sha256_fingerprint ?? uploadData.sha256 ?? null,

    suspiciousFrames: frames
      .filter((frame: any) => frame.verdict === 'FAKE')
      .map((frame: any) => ({
        timestamp: `${frame.timestamp_seconds}s`,
        reason: 'Sampled frame classified as FAKE',
        confidence: frame.confidence,
      })),

    analyzedAt: new Date().toISOString(),

    integrityCheck: report.integrity_check ?? null,
    aiDetectionStatus: report.ai_detection_status ?? null,
    deepfakeVerdict: backendVerdict ?? null,

    videoDurationSeconds: video?.video_duration_seconds ?? null,
    videoFps: video?.video_fps ?? null,
    totalVideoFrames: video?.total_video_frames ?? null,
    analyzedFrameCount: video?.analyzed_frame_count ?? null,
    videoFrames: frames,
  };
  }

export function AppProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [reports, setReports] = useState<ForensicReport[]>([]);
  const [activeFile, setActiveFile] = useState<MediaFile | null>(null);
  const [activeResult, setActiveResult] = useState<AnalysisResult>(emptyResult());

  const clearActive = useCallback(() => {
    setActiveFile(null);
    setActiveResult(emptyResult());
  }, []);

  const startAnalysis = useCallback(async (file: MediaFile) => {
    setActiveFile(file);
    setActiveResult(emptyResult());

    const entryId = crypto.randomUUID();
    const startedAt = new Date().toISOString();

    try {
      const result = await requestAnalysis(file);
      if (!result) return; // No backend configured: keep UI in awaiting state.

      setActiveResult(result);
      const entry: HistoryEntry = {
        id: entryId,
        file,
        startedAt,
        status: 'complete',
        result,
      };
      setHistory((prev) => [entry, ...prev]);
      if (result.sha256Hash) {
        setReports((prev) => [
          {
            id: crypto.randomUUID(),
            entryId,
            fileName: file.name,
            createdAt: startedAt,
            sha256Hash: result.sha256Hash,
            verdict: result.authenticityVerdict,
            modelConfidence: result.modelConfidence,
          },
          ...prev,
        ]);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Analysis request failed';
      setActiveResult({ ...emptyResult(), error: message });
      setHistory((prev) => [
        { id: entryId, file, startedAt, status: 'error', error: message },
        ...prev,
      ]);
    }
  }, []);

  const value = useMemo<AppState>(
    () => ({
      history,
      reports,
      activeFile,
      activeResult,
      setActiveFile,
      setActiveResult,
      startAnalysis,
      clearActive,
      totalAnalyzed: history.filter((e) => e.status === 'complete').length,
      suspiciousCount: history.filter(
        (e) =>
          e.status === 'complete' &&
          e.result?.authenticityVerdict != null &&
          e.result.authenticityVerdict !== 'authentic'
      ).length,
    }),
    [history, reports, activeFile, activeResult, startAnalysis, clearActive]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
