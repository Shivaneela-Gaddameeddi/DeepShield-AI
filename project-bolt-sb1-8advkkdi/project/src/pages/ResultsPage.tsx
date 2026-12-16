import { CheckCircle2, AlertTriangle, HelpCircle, FileWarning, ImageIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { HashField } from '@/components/ui/HashField';
import { StateDisplay } from '@/components/ui/StateDisplay';
import type { AnalysisResult } from '@/types';
import { formatBytes } from '@/lib/media';

interface ResultsPageProps {
  result: AnalysisResult;
  fileName?: string;
  fileSize?: number;
}

const verdictMeta: Record<
  NonNullable<AnalysisResult['authenticityVerdict']>,
  { label: string; icon: LucideIcon; tone: 'success' | 'danger' | 'warning' | 'info' }
> = {
  authentic: { label: 'Likely Authentic', icon: CheckCircle2, tone: 'success' },
  suspicious: { label: 'Suspicious', icon: AlertTriangle, tone: 'warning' },
  manipulated: { label: 'Manipulated', icon: FileWarning, tone: 'danger' },
  inconclusive: { label: 'Inconclusive', icon: HelpCircle, tone: 'info' },
};

function AwaitingBlock({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-dashed border-navy-600 bg-navy-950/60 px-4 py-6 text-center">
      <p className="text-sm font-medium text-slate-400">{label}</p>
      <p className="mt-1 text-xs text-slate-600">{hint ?? 'Awaiting analysis — no backend response yet.'}</p>
    </div>
  );
}

export function ResultsPage({ result, fileName, fileSize }: ResultsPageProps) {
const hasResult = result.analyzedAt != null;
  const hasError = result.error != null;

  if (hasError) {
    return (
      <StateDisplay
        variant="error"
        icon={<AlertTriangle className="h-6 w-6" />}
        title="Analysis failed"
        description={result.error}
      />
    );
  }

  if (!hasResult) {
    return (
      <div className="space-y-4">
        <div className="card p-5">
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-full bg-accent-400 animate-pulse-dot" />
            <div>
              <p className="text-sm font-semibold text-white">Awaiting analysis</p>
              <p className="text-xs text-slate-500">
                {fileName
                  ? `“${fileName}” has not been processed by a detection backend yet.`
                  : 'No analysis has been performed yet.'}
              </p>
            </div>
          </div>
        </div>
        <AwaitingBlock label="Authenticity assessment" />
        <AwaitingBlock label="Model confidence" />
        <AwaitingBlock label="Metadata analysis" />
        <AwaitingBlock label="SHA-256 hash" />
        <AwaitingBlock label="Suspicious frame information" />
      </div>
    );
  }
const fallbackVerdict = {
  label: result.authenticityVerdict ?? 'Preliminary Report',
  icon: HelpCircle,
  tone: 'info' as const,
};

const verdict = result.authenticityVerdict
  ? verdictMeta[result.authenticityVerdict] ?? fallbackVerdict
  : fallbackVerdict;

const VerdictIcon = verdict.icon;
  const confidence = result.modelConfidence;
 const frames = result.suspiciousFrames ?? [];
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Authenticity Assessment</p>
            <div className="mt-2 flex items-center gap-3">
              <Badge tone={verdict.tone} className="px-3 py-1 text-sm">
                <VerdictIcon className="h-4 w-4" /> {verdict.label}
              </Badge>
            </div>
          </div>
          {result.analyzedAt && (
            <p className="text-xs text-slate-500">
              Analyzed {new Date(result.analyzedAt).toLocaleString()}
            </p>
          )}
        </div>
        {result.authenticityAssessment && (
          <p className="mt-4 border-t border-navy-700/60 pt-4 text-sm leading-relaxed text-slate-300">
            {result.authenticityAssessment}
          </p>
        )}
      </div>
      {/* Forensic Checks */}
<section className="card p-5">
  <h3 className="text-sm font-semibold text-white">
    Forensic Checks
  </h3>

  <dl className="mt-4 space-y-4">
    <div>
      <dt className="text-xs font-medium uppercase text-slate-500">
        Integrity Check
      </dt>
      <dd className="mt-1 text-sm text-slate-200">
        {result.integrityCheck ?? 'Not available'}
      </dd>
    </div>

    <div>
      <dt className="text-xs font-medium uppercase text-slate-500">
        AI Detection Status
      </dt>
      <dd className="mt-1 text-sm text-slate-200">
        {result.aiDetectionStatus ?? 'Not available'}
      </dd>
    </div>

    <div>
      <dt className="text-xs font-medium uppercase text-slate-500">
        Deepfake Verdict
      </dt>
      <dd className="mt-1 text-sm text-slate-200">
        {result.deepfakeVerdict ?? 'Not available'}
      </dd>
    </div>
  </dl>
</section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Model confidence */}
        <section className="card p-5">
          <h3 className="text-sm font-semibold text-white">Model Confidence</h3>
          {confidence != null ? (
            <>
              <p className="mt-3 text-3xl font-semibold tabular-nums text-white">
                {Number(confidence).toFixed(1)}%
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy-800">
                <div
                  className="h-full rounded-full bg-accent-500 transition-all duration-700"
                  style={{ width: `${Math.round(confidence * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Confidence reported by the detection model for this verdict.
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No confidence value was returned by the backend.</p>
          )}
        </section>

        {/* File identification */}
        <section className="card p-5">
          <h3 className="text-sm font-semibold text-white">File Identification</h3>
          <dl className="mt-3 space-y-3">
            <HashField hash={result.sha256Hash} />
            {fileName && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">File name</dt>
                <dd className="mt-1 break-all text-sm text-slate-200">{fileName}</dd>
              </div>
            )}
            {fileSize != null && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">File size</dt>
                <dd className="mt-1 text-sm tabular-nums text-slate-200">{formatBytes(fileSize)}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Metadata analysis */}
     <section className="card p-5">
  <h3 className="text-sm font-semibold text-white">
    Metadata Analysis
  </h3>

  {result.metadataFindings && result.metadataFindings.length > 0 ? (
    <dl className="mt-3 divide-y divide-navy-700/50">
      {result.metadataFindings.map((f) => (
        <div
          key={f.label}
          className="flex items-center justify-between gap-4 py-2.5"
        >
          <dt className="text-sm text-slate-400">{f.label}</dt>
          <dd className="flex items-center gap-2">
            <span className="text-sm text-slate-200">{f.value}</span>
            {f.flag === 'warning' && (
              <AlertTriangle className="h-3.5 w-3.5 text-warning-400" />
            )}
          </dd>
        </div>
      ))}
    </dl>
  ) : (
    <p className="mt-3 text-sm text-slate-500">
      Metadata extraction returned no available metadata.
    </p>
  )}
</section>

        {/* Suspicious frames */}
        <section className="card p-5">
          <h3 className="text-sm font-semibold text-white">Suspicious Frame Information</h3>
          {frames.length > 0 ? (
            <ul className="mt-3 space-y-2.5">
              {frames.map((f, i) => (
                <li key={i} className="rounded-lg border border-warning-500/25 bg-warning-500/5 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-warning-400">{f.timestamp}</span>
                    <span className="text-xs tabular-nums text-slate-400">
                      {(f.confidence * 100).toFixed(0)}% confidence
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-300">{f.reason}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-navy-600 bg-navy-950/60 px-4 py-3">
              <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <p className="text-sm text-slate-500">
                {/\.(jpg|jpeg|png|webp)$/i.test(fileName ?? '')
  ? 'Not applicable — image file uploaded. Frame analysis is for videos.'
  : 'No suspicious frames were reported by the available analysis.'}
              </p>
            </div>
          )}
        </section>

        {/* Video Frame Analysis */}
        {result.videoFrames && result.videoFrames.length > 0 && (
          <section className="card p-5">
            <h3 className="text-sm font-semibold text-white">
              Video Frame Analysis
            </h3>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-navy-950 p-3">
                <p className="text-xs text-slate-500">Duration</p>
                <p className="mt-1 text-sm text-white">
                  {result.videoDurationSeconds?.toFixed(2) ?? 'N/A'} sec
                </p>
              </div>

              <div className="rounded-lg bg-navy-950 p-3">
                <p className="text-xs text-slate-500">FPS</p>
                <p className="mt-1 text-sm text-white">
                  {result.videoFps?.toFixed(2) ?? 'N/A'}
                </p>
              </div>

              <div className="rounded-lg bg-navy-950 p-3">
                <p className="text-xs text-slate-500">Total Frames</p>
                <p className="mt-1 text-sm text-white">
                  {result.totalVideoFrames ?? 'N/A'}
                </p>
              </div>

              <div className="rounded-lg bg-navy-950 p-3">
                <p className="text-xs text-slate-500">Analyzed Frames</p>
                <p className="mt-1 text-sm text-white">
                  {result.analyzedFrameCount ?? 'N/A'}
                </p>
              </div>
            </div>

            <h4 className="mt-5 text-sm font-medium text-slate-300">
              Sampled Frame Predictions
            </h4>

            <div className="mt-3 space-y-2">
              {result.videoFrames.map((frame, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-lg border border-navy-600 bg-navy-950/60 px-4 py-3"
                >
                  <div>
                    <p className="text-xs text-slate-400">
                      Frame {frame.frame_number} — {frame.timestamp_seconds.toFixed(2)} sec
                    </p>
                    <p className="mt-1 text-sm text-white">
                      Prediction: {frame.verdict}
                    </p>
                  </div>

                  <span className="text-sm font-semibold text-slate-300">
                    {frame.confidence.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  );
}


