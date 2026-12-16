import { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  FileAudio,
  FileText,
  FileVideo,
  Image as ImageIcon,
  Inbox,
  ScanSearch,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { StateDisplay } from '@/components/ui/StateDisplay';
import { useApp } from '@/context/AppContext';
import { formatBytes, formatDateTime } from '@/lib/media';
import type { PageId } from '@/components/layout/Sidebar';
import type { HistoryEntry, MediaType } from '@/types';

interface DashboardProps {
  onNavigate: (page: PageId) => void;
}

const typeIcons: Record<MediaType, typeof ImageIcon> = {
  image: ImageIcon,
  video: FileVideo,
  audio: FileAudio,
};

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  hint,
}: {
  label: string;
  value: string | number;
  icon: typeof ImageIcon;
  tone: 'info' | 'warning' | 'success' | 'neutral';
  hint: string;
}) {
  const toneClasses = {
    info: 'bg-accent-500/12 border-accent-500/25 text-accent-300',
    warning: 'bg-warning-500/12 border-warning-500/25 text-warning-400',
    success: 'bg-success-500/12 border-success-500/25 text-success-400',
    neutral: 'bg-navy-700/50 border-navy-600 text-slate-300',
  }[tone];

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold text-white tabular-nums">{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg border ${toneClasses}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function ActivityRow({ entry }: { entry: HistoryEntry }) {
  const Icon = typeIcons[entry.file.type];
  const isError = entry.status === 'error';
  const verdict = entry.result?.authenticityVerdict;

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
          isError ? 'border-danger-500/30 bg-danger-500/10 text-danger-400' : 'border-navy-600 bg-navy-800 text-slate-400'
        }`}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-200">{entry.file.name}</p>
        <p className="text-xs text-slate-500">
          {formatBytes(entry.file.size)} · {formatDateTime(entry.startedAt)}
        </p>
      </div>
      {isError ? (
        <Badge tone="danger">
          <XCircle className="h-3 w-3" /> Failed
        </Badge>
      ) : verdict ? (
        <Badge tone={verdict === 'authentic' ? 'success' : 'danger'}>
          {verdict === 'authentic' ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
          {verdict}
        </Badge>
      ) : (
        <Badge tone="info">Complete</Badge>
      )}
    </div>
  );
}

export function Dashboard({ onNavigate }: DashboardProps) {
    const [backendStatus, setBackendStatus] = useState<
    'checking' | 'connected' | 'disconnected'
  >('checking');

  useEffect(() => {
    const checkBackend = async () => {
      try {
       const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'https://deepshield-backend-shiv.onrender.com'}/health`);

        if (!response.ok) {
          throw new Error('Backend health check failed');
        }

        const data = await response.json();

        if (data.status !== 'healthy') {
          throw new Error('Backend is not healthy');
        }

        setBackendStatus('connected');
      } catch {
        setBackendStatus('disconnected');
      }
    };

    checkBackend();

    const interval = window.setInterval(checkBackend, 10000);

    return () => window.clearInterval(interval);
  }, []);
  const { history, totalAnalyzed, suspiciousCount } = useApp();
  const recent = history.slice(0, 6);

  const typeCounts = history.reduce(
    (acc, e) => {
      acc[e.file.type] += 1;
      return acc;
    },
    { image: 0, video: 0, audio: 0 } as Record<MediaType, number>
  );

  const overviewRows: { label: string; count: number; icon: typeof ImageIcon }[] = [
    { label: 'Images', count: typeCounts.image, icon: ImageIcon },
    { label: 'Videos', count: typeCounts.video, icon: FileVideo },
    { label: 'Audio', count: typeCounts.audio, icon: FileAudio },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Files Analyzed"
          value={totalAnalyzed}
          icon={Activity}
          tone="info"
          hint="Completed detection runs from connected backends"
        />
        <StatCard
          label="Suspicious Files"
          value={suspiciousCount}
          icon={AlertTriangle}
          tone="warning"
          hint="Files flagged as not clearly authentic"
        />
        <StatCard
          label="Reports Generated"
          value={history.filter((e) => e.result?.sha256Hash).length}
          icon={FileText}
          tone="success"
          hint="Forensic reports with recorded SHA-256 hashes"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Recent activity */}
        <section className="card lg:col-span-3">
          <div className="flex items-center justify-between border-b border-navy-700/60 px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold text-white">Recent Activity</h2>
            {history.length > 0 && (
              <button
                onClick={() => onNavigate('history')}
                className="flex items-center gap-1 text-xs font-medium text-accent-300 hover:text-accent-200"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {recent.length === 0 ? (
            <div className="p-5">
              <StateDisplay
                icon={<Inbox className="h-6 w-6" />}
                title="No activity yet"
                description="Analyses you run will appear here once the detection backend is connected."
                action={
                  <button
                    onClick={() => onNavigate('analysis')}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-400"
                  >
                    <ScanSearch className="h-4 w-4" /> Analyze media
                  </button>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-navy-700/50">
              {recent.map((entry) => (
                <ActivityRow key={entry.id} entry={entry} />
              ))}
            </div>
          )}
        </section>

        {/* Analysis overview */}
        <section className="card lg:col-span-2">
          <div className="border-b border-navy-700/60 px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold text-white">Analysis Overview</h2>
          </div>
          <div className="space-y-4 p-4 sm:p-5">
            {overviewRows.map(({ label, count, icon: Icon }) => {
              const total = Math.max(history.length, 1);
              const pct = history.length > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={label}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-300">
                      <Icon className="h-4 w-4 text-slate-500" /> {label}
                    </span>
                    <span className="tabular-nums text-slate-400">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-navy-800">
                    <div
                      className="h-full rounded-full bg-accent-500 transition-all duration-500"
                      style={{ width: history.length > 0 ? `${pct}%` : '0%' }}
                    />
                  </div>
                </div>
              );
            })}

          
<div
  className={`mt-6 rounded-lg border p-4 ${
    backendStatus === 'connected'
      ? 'border-success-500/20 bg-success-500/5'
      : 'border-accent-500/20 bg-accent-500/5'
  }`}
>
  <p className="text-sm font-medium text-accent-300">
    {backendStatus === 'checking'
      ? 'Checking backend...'
      : backendStatus === 'connected'
      ? 'Backend connected'
      : 'Backend not  connected'}
  </p>

  <p className="mt-1 text-xs leading-relaxed text-slate-400">
    {backendStatus === 'checking'
      ? 'Checking connection to your Python backend.'
      : backendStatus === 'connected'
      ? 'Python backend is reachable. Preliminary forensic reports are available. AI deepfake detection is not connected yet.'
      : 'Cannot reach your Python backend. Please check whether the backend server is running.'}
  </p>
</div>
          </div>
        </section>
      </div>
    </div>
  );
}
