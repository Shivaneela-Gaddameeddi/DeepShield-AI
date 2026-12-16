import { useCallback, useRef, useState } from 'react';
import {
  AlertTriangle,
  FileAudio,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  ScanSearch,
  UploadCloud,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { StateDisplay } from '@/components/ui/StateDisplay';
import { useApp } from '@/context/AppContext';
import { createMediaFile, formatBytes } from '@/lib/media';
import type { MediaFile, MediaType, UploadProgress } from '@/types';

const ACCEPTED = 'image/*,video/*,audio/*';

const typeMeta: Record<MediaType, { label: string; icon: typeof ImageIcon; tone: 'info' | 'warning' | 'success' }> = {
  image: { label: 'Image', icon: ImageIcon, tone: 'info' },
  video: { label: 'Video', icon: FileVideo, tone: 'warning' },
  audio: { label: 'Audio', icon: FileAudio, tone: 'success' },
};

interface FilePreviewProps {
  file: MediaFile;
  onRemove: () => void;
}

function FilePreview({ file, onRemove }: FilePreviewProps) {
  const meta = typeMeta[file.type];
  const Icon = meta.icon;

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-navy-700/60 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <Badge tone={meta.tone}>
            <Icon className="h-3 w-3" /> {meta.label}
          </Badge>
          <span className="text-xs text-slate-500">{file.mimeType || 'unknown type'}</span>
        </div>
        <button
          onClick={onRemove}
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-navy-800 hover:text-danger-400"
          aria-label="Remove file"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-5 p-4 sm:p-5 md:grid-cols-2">
        {/* Preview area */}
        <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-lg border border-navy-600 bg-navy-950">
          {file.type === 'image' && file.previewUrl ? (
            <img src={file.previewUrl} alt={`Preview of ${file.name}`} className="max-h-72 w-full object-contain" />
          ) : file.type === 'video' ? (
            <video src={URL.createObjectURL(file.raw!)} controls className="max-h-72 w-full" />
          ) : file.type === 'audio' ? (
            <div className="flex w-full flex-col items-center gap-4 px-6 py-10">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-navy-600 bg-navy-800">
                <FileAudio className="h-7 w-7 text-accent-300" />
              </div>
              <audio src={URL.createObjectURL(file.raw!)} controls className="w-full max-w-xs" />
            </div>
          ) : (
            <Icon className="h-10 w-10 text-slate-600" />
          )}
        </div>

        {/* File details */}
        <dl className="space-y-3 self-start">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">File name</dt>
            <dd className="mt-1 break-all text-sm text-slate-200">{file.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">File size</dt>
            <dd className="mt-1 text-sm tabular-nums text-slate-200">{formatBytes(file.size)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Type</dt>
            <dd className="mt-1 text-sm text-slate-200">{meta.label} ({file.mimeType})</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">Last modified</dt>
            <dd className="mt-1 text-sm text-slate-200">{new Date(file.lastModified).toLocaleString()}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

interface MediaAnalysisProps {
  onAnalyzed: () => void;
}

export function MediaAnalysis({ onAnalyzed }: MediaAnalysisProps) {
  const { startAnalysis } = useApp();
  const [selected, setSelected] = useState<MediaFile | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback((files: FileList | null) => {
    setError(null);
    if (!files || files.length === 0) return;

    const file = files[0];
    const mediaFile = createMediaFile(file);
    if (!mediaFile) {
      setError('Unsupported file type. Please choose an image, video, or audio file.');
      return;
    }
    mediaFile.raw = file;
    setSelected(mediaFile);
  }, []);

  const handleAnalyze = async () => {
    if (!selected || !selected.raw) return;
    setIsAnalyzing(true);
    setError(null);

    // Simulated local read progress: the browser reads the selected file
    // from disk before it is handed to the detection backend.
    setProgress({ loaded: 0, total: selected.size, percent: 0 });
    const timer = setInterval(() => {
      setProgress((p) => (p ? { ...p, percent: Math.min(p.percent + 12, 95) } : p));
    }, 120);

    try {
      await startAnalysis(selected);
      setProgress((p) => (p ? { ...p, percent: 100 } : p));
      onAnalyzed();
    } catch {
      setError('Something went wrong while preparing the analysis. Please try again.');
    } finally {
      clearInterval(timer);
      setIsAnalyzing(false);
      setTimeout(() => setProgress(null), 600);
    }
  };

  const removeFile = () => {
    if (selected?.previewUrl) URL.revokeObjectURL(selected.previewUrl);
    setSelected(null);
    setError(null);
    setProgress(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed transition-colors ${
          dragOver ? 'border-accent-500 bg-accent-500/5' : 'border-navy-600 bg-navy-900/50'
        }`}
      >
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-navy-600 bg-navy-800">
            <UploadCloud className="h-6 w-6 text-accent-300" />
          </div>
          <h2 className="text-base font-semibold text-white">Select media for forensic analysis</h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500">
            Drag and drop a file here, or browse your device. Supported: images, videos, and audio files.
          </p>
          <button
            onClick={() => inputRef.current?.click()}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-accent-500 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-400"
          >
            <UploadCloud className="h-4 w-4" /> Choose file
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED}
            className="sr-only"
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-danger-500/30 bg-danger-500/10 px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-400" />
          <p className="text-sm text-danger-400">{error}</p>
        </div>
      )}

      {selected && (
        <>
          <FilePreview file={selected} onRemove={removeFile} />

          {/* Upload progress */}
          {progress && (
            <div className="card p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-300">
                  <Loader2 className="h-4 w-4 animate-spin text-accent-300" />
                  {isAnalyzing ? 'Preparing file…' : 'Reading file…'}
                </span>
                <span className="tabular-nums text-slate-400">{progress.percent}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-navy-800">
                <div
                  className="h-full rounded-full bg-accent-500 transition-all duration-200"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}

          {/* Analyze button */}
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
            <p className="text-xs text-slate-500 sm:mr-auto">
              Results are produced only by the connected detection backend.
            </p>
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-500 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Analyzing…
                </>
              ) : (
                <>
                  <ScanSearch className="h-4 w-4" /> Analyze Media
                </>
              )}
            </button>
          </div>
        </>
      )}

      {!selected && (
        <StateDisplay
          icon={<ScanSearch className="h-6 w-6" />}
          title="No file selected"
          description="Choose an image, video, or audio file above to begin. You will see a preview and file details before analysis starts."
        />
      )}
    </div>
  );
}
