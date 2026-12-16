import type { ReactNode } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';

interface StateDisplayProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  variant?: 'empty' | 'loading' | 'error';
}

export function StateDisplay({ icon, title, description, action, variant = 'empty' }: StateDisplayProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-navy-600 bg-navy-900/50 px-6 py-14 text-center">
      <div
        className={`mb-4 flex h-14 w-14 items-center justify-center rounded-full border ${
          variant === 'error'
            ? 'border-danger-500/30 bg-danger-500/10 text-danger-400'
            : 'border-navy-600 bg-navy-800 text-accent-300'
        }`}
      >
        {variant === 'loading' ? (
          <Loader2 className="h-6 w-6 animate-spin" />
        ) : variant === 'error' ? (
          <AlertTriangle className="h-6 w-6" />
        ) : (
          icon
        )}
      </div>
      <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
