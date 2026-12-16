import { useState } from 'react';
import { Server, ShieldCheck } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function SettingsPage() {
  const { clearActive } = useApp();
  const [apiUrl, setApiUrl] = useState(() => import.meta.env.VITE_ANALYSIS_API_URL ?? '');

  return (
    <div className="max-w-2xl space-y-6">
      <section className="card p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-accent-500/25 bg-accent-500/10 text-accent-300">
            <Server className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-white">Detection backend endpoint</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              URL of your Python + FastAPI detection service. The app posts the selected file to this
              endpoint and displays only the response it returns. Leave empty to keep analysis disabled —
              no results will ever be simulated.
            </p>
            <input
              type="url"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="https://your-backend.example.com/analyze"
              className="input-base mt-3 w-full font-mono text-xs"
            />
            <p className="mt-2 text-xs text-slate-600">
              To persist this setting, expose it as <code className="font-mono">VITE_ANALYSIS_API_URL</code> in
              the environment. Changes here apply to the current session only.
            </p>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-navy-600 bg-navy-800 text-slate-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Analysis integrity</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              DeepShield never fabricates detection results. Authenticity verdicts, confidence scores, and
              hashes appear only when a connected backend returns them.
            </p>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <h3 className="text-sm font-semibold text-white">Session data</h3>
        <p className="mt-1 text-xs text-slate-500">
          Clear the current file selection and any pending result state. Analysis history for this session
          is kept until the app is reloaded.
        </p>
        <button
          onClick={clearActive}
          className="mt-3 rounded-lg border border-danger-500/40 px-4 py-2 text-sm font-medium text-danger-400 transition-colors hover:bg-danger-500/10"
        >
          Clear current session
        </button>
      </section>
    </div>
  );
}
