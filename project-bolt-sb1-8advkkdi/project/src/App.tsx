import { useState } from 'react';
import { Sidebar, type PageId } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { Dashboard } from '@/pages/Dashboard';
import { MediaAnalysis } from '@/pages/MediaAnalysis';
import { ResultsPage } from '@/pages/ResultsPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AppProvider, useApp } from '@/context/AppContext';

const pageMeta: Record<PageId, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of your media forensics workspace' },
  analysis: { title: 'Media Analysis', subtitle: 'Upload images, videos, or audio for deepfake detection' },
  history: { title: 'Analysis History', subtitle: 'Record of all analyses performed this session' },
  reports: { title: 'Forensic Reports', subtitle: 'Reports generated from completed analyses' },
  settings: { title: 'Settings', subtitle: 'Configure the detection backend and session preferences' },
};

function Shell() {
  const [page, setPage] = useState<PageId>('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const { activeFile, activeResult } = useApp();

  // The results view is reached from Media Analysis; it shows the active result.
  const [isResults, setIsResults] = useState(false);
  const navigate = (p: PageId | 'results') => {
    setIsResults(p === 'results');
    if (p !== 'results') setPage(p);
  };

  const meta = isResults
    ? { title: 'Analysis Results', subtitle: activeFile ? `Results for ${activeFile.name}` : 'Detection results' }
    : pageMeta[page];

  return (
    <div className="min-h-screen bg-navy-950">
      <Sidebar page={page} onNavigate={(p) => navigate(p)} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-64">
        <Topbar title={meta.title} subtitle={meta.subtitle} onOpenMenu={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {isResults ? (
            <ResultsPage
              result={activeResult}
              fileName={activeFile?.name}
              fileSize={activeFile?.size}
            />
          ) : page === 'dashboard' ? (
            <Dashboard onNavigate={navigate} />
          ) : page === 'analysis' ? (
            <MediaAnalysis onAnalyzed={() => navigate('results')} />
          ) : page === 'history' ? (
            <HistoryPage onNavigate={navigate} />
          ) : page === 'reports' ? (
            <ReportsPage onNavigate={() => navigate('analysis')} />
          ) : (
            <SettingsPage />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
