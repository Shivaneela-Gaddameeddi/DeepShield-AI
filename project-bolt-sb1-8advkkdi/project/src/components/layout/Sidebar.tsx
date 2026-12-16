
import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  History,
  LayoutDashboard,
  Settings,
  FileText,
  ShieldCheck,
  X,
  ScanSearch,
} from 'lucide-react';

export type PageId =
  | 'dashboard'
  | 'analysis'
  | 'history'
  | 'reports'
  | 'settings';

interface SidebarProps {
  page: PageId;
  onNavigate: (page: PageId) => void;
  open: boolean;
  onClose: () => void;
}

const navItems: {
  id: PageId;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analysis', label: 'Media Analysis', icon: ScanSearch },
  { id: 'history', label: 'Analysis History', icon: History },
  { id: 'reports', label: 'Forensic Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  page,
  onNavigate,
  open,
  onClose,
}: SidebarProps) {
  const [backendConnected, setBackendConnected] = useState(false);

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'https://deepshield-backend-shiv.onrender.com'}/health`);
        setBackendConnected(response.ok);
      } catch {
        setBackendConnected(false);
      }
    };

    checkBackend();

    const interval = setInterval(checkBackend, 5000);

    return () => clearInterval(interval);
  }, []);

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-500/15 border border-accent-500/30">
          <ShieldCheck className="h-5 w-5 text-accent-400" />
        </div>

        <div>
          <p className="text-base font-semibold text-white leading-tight">
            DeepShield
          </p>
          <p className="text-[11px] text-slate-500 tracking-wide uppercase">
            Media Forensics
          </p>
        </div>

        <button
          onClick={onClose}
          className="ml-auto rounded-md p-1.5 text-slate-400 hover:text-slate-200 lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="mt-2 flex-1 space-y-1 px-3">
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = page === id;

          return (
            <button
              key={id}
              onClick={() => {
                onNavigate(id);
                onClose();
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-accent-500/15 text-accent-300 border border-accent-500/25'
                  : 'text-slate-400 hover:bg-navy-800 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-navy-700/60 px-5 py-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span
            className={`h-2 w-2 rounded-full ${
              backendConnected
                ? 'bg-green-400'
                : 'bg-red-400'
            }`}
          />

          Detection backend:{' '}
          {backendConnected ? 'Connected' : 'Not connected'}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 bg-navy-900 border-r border-navy-700/60 z-30">
        {content}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={onClose}
          />

          <aside className="absolute inset-y-0 left-0 w-72 bg-navy-900 border-r border-navy-700/60 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
