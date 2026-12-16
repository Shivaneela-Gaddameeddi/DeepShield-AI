import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  FileAudio,
  FileVideo,
  History as HistoryIcon,
  Image as ImageIcon,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { StateDisplay } from '@/components/ui/StateDisplay';
import { useApp } from '@/context/AppContext';
import { formatBytes, formatDateTime } from '@/lib/media';
import type { MediaType } from '@/types';

const typeIcons: Record<MediaType, LucideIcon> = {
  image: ImageIcon,
  video: FileVideo,
  audio: FileAudio,
};

interface HistoryPageProps {
  onNavigate: (page: 'analysis' | 'results') => void;
}

export function HistoryPage({ onNavigate }: HistoryPageProps) {
  const { history, setActiveResult } = useApp();
  const [filter, setFilter] = useState<'all' | 'complete' | 'error'>('all');

  const filtered = history.filter((e) => filter === 'all' || e.status === filter);

  if (history.length === 0) {
    return (
      <StateDisplay
        icon={<HistoryIcon className="h-6 w-6" />}
        title="No analysis history yet"
        description="Completed analyses will be recorded here with their verdict, confidence, and hash."
        action={
          <button
            onClick={() => onNavigate('analysis')}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-400"
          >
            <RotateCcw className="h-4 w-4" /> Start an analysis
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {(['all', 'complete', 'error'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
              filter === f
                ? 'bg-accent-500/15 text-accent-300 border border-accent-500/30'
                : 'text-slate-400 border border-navy-600 hover:text-slate-200'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="card divide-y divide-navy-700/50">
        {filtered.map((entry) => {
          const Icon = typeIcons[entry.file.type];
          const verdict = entry.result?.authenticityVerdict;
          return (
            <button
              key={entry.id}
              onClick={() => {
                if (entry.result) {
                  setActiveResult(entry.result);
                  onNavigate('results');
                }
              }}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-navy-800/50 sm:px-5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-navy-600 bg-navy-800 text-slate-400">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-200">{entry.file.name}</p>
                <p className="text-xs text-slate-500">
                  {formatBytes(entry.file.size)} · {formatDateTime(entry.startedAt)}
                </p>
              </div>
              <div className="hidden sm:block">
                {entry.status === 'error' ? (
                  <Badge tone="danger">
                    <XCircle className="h-3 w-3" /> Failed
                  </Badge>
                ) : verdict ? (
                  <Badge tone={verdict === 'authentic' ? 'success' : 'danger'}>
                    {verdict === 'authentic' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <AlertTriangle className="h-3 w-3" />
                    )}
                    {verdict}
                  </Badge>
                ) : (
                  <Badge tone="neutral">No verdict</Badge>
                )}
              </div>
              {entry.result && <ChevronRight className="h-4 w-4 shrink-0 text-slate-600" />}
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-slate-500">No entries match this filter.</p>
        )}
      </div>
    </div>
  );
}
