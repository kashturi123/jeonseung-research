import React, { useState, useEffect, useRef } from 'react';
import { BENCHMARK_PAPERS } from './data/benchmarkPapers';
import { ResearchPaper, NavigationSection } from './types';
import { SidebarNav } from './components/SidebarNav';
import { TopBar } from './components/TopBar';
import { OverviewView } from './components/OverviewView';
import { MyPapersView } from './components/MyPapersView';
import { UnderstandView } from './components/UnderstandView';
import { CompareView } from './components/CompareView';
import { EvidenceMapView } from './components/EvidenceMapView';
import { CitationMapView } from './components/CitationMapView';
import { ResearchBriefsView } from './components/ResearchBriefsView';
import { SettingsView } from './components/SettingsView';
import { UploadModal } from './components/UploadModal';
import { PubMedModal } from './components/PubMedModal';
import { ExportModal } from './components/ExportModal';
import { WorkspacesView } from './components/WorkspacesView';
import { AnimalCellHubView } from './components/AnimalCellHubView';
import { ResearchHotspotFinderView } from './components/ResearchHotspotFinderView';
import { BiologicalDataEnrichmentView } from './components/BiologicalDataEnrichmentView';
import { SemanticEmbeddingExplorerView } from './components/SemanticEmbeddingExplorerView';
import { ModellingStudioView } from './components/ModellingStudioView';
import { FeedbackModal } from './components/FeedbackModal';
import { initAnalytics, trackPageView } from './services/analytics';
import { 
  syncAndHydrateLibrary, 
  savePaperToDB, 
  deletePaperFromDB, 
  resetLibraryToBenchmarks 
} from './services/dbService';

const VALID_SECTIONS: NavigationSection[] = [
  'overview',
  'cell-engineering',
  'hotspot-finder',
  'data-enrichment',
  'semantic-explorer',
  'modelling-studio',
  'my-papers',
  'paper-analysis',
  'compare-papers',
  'evidence-map',
  'citation-map',
  'research-briefs',
  'workspaces',
  'settings',
];

function getInitialSection(): NavigationSection {
  if (typeof window !== 'undefined' && window.location.hash) {
    const hash = window.location.hash.replace(/^#\/?/, '') as NavigationSection;
    if (VALID_SECTIONS.includes(hash)) {
      return hash;
    }
  }
  return 'overview';
}

export default function App() {
  const [papers, setPapers] = useState<ResearchPaper[]>(BENCHMARK_PAPERS);
  const [activePaper, setActivePaper] = useState<ResearchPaper | null>(BENCHMARK_PAPERS[0]);
  const [activeSection, setActiveSection] = useState<NavigationSection>(getInitialSection);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isLibraryHydrated, setIsLibraryHydrated] = useState(false);
  
  const [selectedForComparison, setSelectedForComparison] = useState<string[]>([
    'paper-crispr-cas9',
    'paper-cas9-human',
    'paper-alphafold-2',
  ]);

  // Modal visibility states
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isPubMedOpen, setIsPubMedOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [pubMedPresetQuery, setPubMedPresetQuery] = useState<string | undefined>(undefined);

  // Hydrate library from IndexedDB on startup to restore user-uploaded & imported papers
  useEffect(() => {
    let isMounted = true;
    syncAndHydrateLibrary(BENCHMARK_PAPERS)
      .then(hydratedPapers => {
        if (!isMounted) return;
        setPapers(hydratedPapers);
        setIsLibraryHydrated(true);
        if (hydratedPapers.length > 0) {
          // If active paper is still the default benchmark or not in library, pick the first
          setActivePaper(prev => {
            if (!prev) return hydratedPapers[0];
            const found = hydratedPapers.find(p => p.id === prev.id);
            return found || hydratedPapers[0];
          });
        }
      })
      .catch(err => {
        console.warn('[App] IndexedDB hydration failed, maintaining default state:', err);
        if (isMounted) setIsLibraryHydrated(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleOpenPubMed = (presetQuery?: string) => {
    setPubMedPresetQuery(presetQuery);
    setIsPubMedOpen(true);
  };

  // Initialize Google Analytics 4 once on mount
  useEffect(() => {
    initAnalytics();
  }, []);

  // Track page view whenever active section changes (deduplicated)
  useEffect(() => {
    trackPageView(`/#${activeSection}`, `Jeonseung Research — ${activeSection}`);
  }, [activeSection]);

  // Main scrollable content reference for smooth scroll-to-top on navigation
  const mainContentRef = useRef<HTMLElement>(null);

  // Sync with browser Back and Forward history
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '') as NavigationSection;
      if (VALID_SECTIONS.includes(hash)) {
        setActiveSection(hash);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Whenever activeSection changes, reset scroll position of the main view
  useEffect(() => {
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = 0;
    }
  }, [activeSection]);

  const handleNavigate = (section: NavigationSection) => {
    if (!VALID_SECTIONS.includes(section)) return;
    setActiveSection(section);
    if (typeof window !== 'undefined') {
      window.location.hash = section;
    }
    setIsMobileNavOpen(false);
    if (mainContentRef.current) {
      mainContentRef.current.scrollTop = 0;
    }
  };

  const handleSelectPaper = (paper: ResearchPaper) => {
    setActivePaper(paper);
  };

  const handlePaperAdded = (newPaper: ResearchPaper) => {
    setPapers(prev => [newPaper, ...prev]);
    setActivePaper(newPaper);
    setSelectedForComparison(prev => [...prev, newPaper.id]);
    // Persist asynchronously to IndexedDB
    savePaperToDB(newPaper).catch(err => {
      console.error('[App] Failed to save paper to IndexedDB:', err);
    });
    handleNavigate('paper-analysis');
  };

  const handleDeletePaper = (paperId: string) => {
    setPapers(prev => prev.filter(p => p.id !== paperId));
    setSelectedForComparison(prev => prev.filter(id => id !== paperId));
    if (activePaper?.id === paperId) {
      const remaining = papers.filter(p => p.id !== paperId);
      setActivePaper(remaining.length > 0 ? remaining[0] : null);
    }
    // Remove from IndexedDB
    deletePaperFromDB(paperId).catch(err => {
      console.error('[App] Failed to delete paper from IndexedDB:', err);
    });
  };

  const handleToggleCompareSelection = (paperId: string) => {
    setSelectedForComparison(prev => {
      if (prev.includes(paperId)) {
        return prev.filter(id => id !== paperId);
      } else {
        return [...prev, paperId];
      }
    });
  };

  const handleResetBenchmarkLibrary = async () => {
    try {
      const reset = await resetLibraryToBenchmarks(BENCHMARK_PAPERS);
      setPapers(reset);
      setActivePaper(reset[0]);
      setSelectedForComparison(['paper-crispr-cas9', 'paper-cas9-human', 'paper-alphafold-2']);
    } catch (err) {
      console.error('[App] Reset failed, falling back to in-memory:', err);
      setPapers(BENCHMARK_PAPERS);
      setActivePaper(BENCHMARK_PAPERS[0]);
    }
  };

  return (
    <div className="h-screen h-[100dvh] w-full bg-[#F5F0E8] text-[#30363B] font-sans flex flex-col lg:flex-row antialiased selection:bg-[#B65F48]/20 selection:text-[#B65F48] overflow-hidden">
      
      {/* Desktop Persistent Sidebar Navigation */}
      <SidebarNav
        activeSection={activeSection}
        onSelectSection={handleNavigate}
        papers={papers}
        activePaper={activePaper}
        onSelectPaper={handleSelectPaper}
        onOpenUpload={() => setIsUploadOpen(true)}
        onOpenPubMed={() => setIsPubMedOpen(true)}
      />

      {/* Mobile Responsive Navigation Drawer */}
      {isMobileNavOpen && (
        <SidebarNav
          activeSection={activeSection}
          onSelectSection={handleNavigate}
          papers={papers}
          activePaper={activePaper}
          onSelectPaper={handleSelectPaper}
          onOpenUpload={() => setIsUploadOpen(true)}
          onOpenPubMed={() => setIsPubMedOpen(true)}
          isMobileDrawer={true}
          onCloseMobileDrawer={() => setIsMobileNavOpen(false)}
        />
      )}

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#F5F0E8]">
        
        {/* Top Header */}
        <TopBar
          activeSection={activeSection}
          activePaper={activePaper}
          onOpenUpload={() => setIsUploadOpen(true)}
          onOpenPubMed={() => setIsPubMedOpen(true)}
          onOpenExport={() => setIsExportOpen(true)}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
          onOpenFeedback={() => setIsFeedbackOpen(true)}
        />

        {/* Content Body Container - Single active page only */}
        <main 
          ref={mainContentRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 min-w-0"
        >
          {activeSection === 'overview' && (
            <OverviewView
              papers={papers}
              activePaper={activePaper}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
              onOpenUpload={() => setIsUploadOpen(true)}
              onOpenPubMed={() => handleOpenPubMed()}
            />
          )}

          {activeSection === 'cell-engineering' && (
            <AnimalCellHubView
              papers={papers}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
              onOpenPubMed={handleOpenPubMed}
            />
          )}

          {activeSection === 'hotspot-finder' && (
            <ResearchHotspotFinderView
              papers={papers}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'data-enrichment' && (
            <BiologicalDataEnrichmentView
              papers={papers}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'semantic-explorer' && (
            <SemanticEmbeddingExplorerView
              papers={papers}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'modelling-studio' && (
            <ModellingStudioView
              papers={papers}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'my-papers' && (
            <MyPapersView
              papers={papers}
              activePaper={activePaper}
              onSelectPaper={handleSelectPaper}
              onDeletePaper={handleDeletePaper}
              onNavigate={handleNavigate}
              onOpenUpload={() => setIsUploadOpen(true)}
              onOpenPubMed={() => setIsPubMedOpen(true)}
              selectedForComparison={selectedForComparison}
              onToggleCompareSelection={handleToggleCompareSelection}
            />
          )}

          {activeSection === 'paper-analysis' && (
            activePaper ? (
              <UnderstandView
                key={activePaper.id}
                paper={activePaper}
                onNavigateToVerify={() => handleNavigate('evidence-map')}
                onNavigateToCompare={() => handleNavigate('compare-papers')}
                onNavigateToEvidenceMap={() => handleNavigate('evidence-map')}
              />
            ) : (
              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-12 text-center my-12 shadow-sm max-w-xl mx-auto">
                <h2 className="font-editorial text-xl font-bold text-[#263F50] mb-2">No Publication Selected</h2>
                <p className="text-xs text-[#687078] mb-4">
                  Please select a paper from your library or upload a research PDF to begin deep analysis.
                </p>
                <button
                  onClick={() => setIsUploadOpen(true)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] text-white shadow-sm hover:bg-[#9E523E] transition"
                >
                  Upload Research Paper
                </button>
              </div>
            )
          )}

          {activeSection === 'compare-papers' && (
            <CompareView
              papers={papers}
              selectedPaperIds={selectedForComparison}
              onTogglePaperSelection={handleToggleCompareSelection}
            />
          )}

          {activeSection === 'evidence-map' && (
            <EvidenceMapView
              papers={papers}
              activePaper={activePaper}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'citation-map' && (
            <CitationMapView
              papers={papers}
              activePaper={activePaper}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'research-briefs' && (
            <ResearchBriefsView
              papers={papers}
              activePaper={activePaper}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
              onOpenExport={() => setIsExportOpen(true)}
            />
          )}

          {activeSection === 'workspaces' && (
            <WorkspacesView
              papers={papers}
              onSelectPaper={handleSelectPaper}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              papers={papers}
              onResetBenchmarkLibrary={handleResetBenchmarkLibrary}
              onOpenFeedback={() => setIsFeedbackOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Global Modals - Rendered only when isOpen is true */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onPaperAdded={handlePaperAdded}
        existingPapers={papers}
      />

      <PubMedModal
        isOpen={isPubMedOpen}
        onClose={() => setIsPubMedOpen(false)}
        onPaperAdded={handlePaperAdded}
        initialQuery={pubMedPresetQuery}
        existingPapers={papers}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        activePaper={activePaper}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
      />

    </div>
  );
}
