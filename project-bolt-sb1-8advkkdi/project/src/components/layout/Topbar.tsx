import { Menu } from 'lucide-react';
import type { ReactNode } from 'react';

interface TopbarProps {
  title: string;
  subtitle?: string;
  onOpenMenu: () => void;
  actions?: ReactNode;
}

export function Topbar({ title, subtitle, onOpenMenu, actions }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-navy-700/60 bg-navy-950/80 backdrop-blur px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMenu}
          className="rounded-md p-2 text-slate-400 hover:text-slate-200 hover:bg-navy-800 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg sm:text-xl font-semibold text-white">{title}</h1>
          {subtitle && <p className="truncate text-xs sm:text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions && <div className="ml-auto flex items-center gap-3">{actions}</div>}
      </div>
    </header>
  );
}
