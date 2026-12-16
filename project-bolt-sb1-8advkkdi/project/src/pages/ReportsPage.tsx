import { Download, FileText, FileWarning } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { StateDisplay } from '@/components/ui/StateDisplay';
import { useApp } from '@/context/AppContext';
import { formatDateTime, formatHash } from '@/lib/media';

interface ReportsPageProps {
  onNavigate: () => void;
}

export function ReportsPage({ onNavigate }: ReportsPageProps) {
  const { reports } = useApp();

  if (reports.length === 0) {
    return (
      <StateDisplay
        icon={<FileText className="h-6 w-6" />}
        title="No forensic reports yet"
        description="A report is generated when an analysis completes and a SHA-256 hash is recorded by the backend."
        action={
          <button
            onClick={onNavigate}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-400"
          >
            Go to Media Analysis
          </button>
        }
      />
    );
  }

  const download = (id: string) => {
    const report = reports.find((r) => r.id === id);
    if (!report) return;
    const content = JSON.stringify(
      {
        reportId: report.id,
        fileName: report.fileName,
        createdAt: report.createdAt,
        sha256Hash: report.sha256Hash,
        verdict: report.verdict,
        modelConfidence: report.modelConfidence,
      },
      null,
      2
    );
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deepshield-report-${report.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {reports.map((report) => (
        <div key={report.id} className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-navy-600 bg-navy-800 text-accent-300">
                {report.verdict === 'authentic' ? (
                  <FileText className="h-5 w-5" />
                ) : (
                  <FileWarning className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-slate-200">{report.fileName}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Report ID {report.id.slice(0, 8)} · {formatDateTime(report.createdAt)}
                </p>
                <code className="mt-2 inline-block rounded border border-navy-600 bg-navy-950 px-2 py-1 font-mono text-xs text-accent-300">
                  SHA-256: {formatHash(report.sha256Hash)}
                </code>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {report.verdict && (
                <Badge tone={report.verdict === 'authentic' ? 'success' : 'danger'}>{report.verdict}</Badge>
              )}
              <button
                onClick={() => download(report.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy-600 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-accent-500/50 hover:text-accent-300"
              >
                <Download className="h-3.5 w-3.5" /> Export
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
