import { formatHash } from '@/lib/media';

interface HashFieldProps {
  hash: string | null;
  label?: string;
}

export function HashField({ hash, label = 'SHA-256 Hash' }: HashFieldProps) {
  const copy = async () => {
    if (hash) await navigator.clipboard.writeText(hash);
  };

  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</dt>
      <dd className="mt-1.5 flex items-center gap-2">
        <code className="rounded-md border border-navy-600 bg-navy-950 px-3 py-2 font-mono text-xs text-accent-300 break-all">
          {formatHash(hash)}
        </code>
        {hash && (
          <button
            onClick={copy}
            className="shrink-0 rounded-md border border-navy-600 px-2.5 py-2 text-xs text-slate-400 transition-colors hover:border-accent-500/50 hover:text-accent-300"
            title="Copy full hash"
          >
            Copy
          </button>
        )}
      </dd>
    </div>
  );
}
