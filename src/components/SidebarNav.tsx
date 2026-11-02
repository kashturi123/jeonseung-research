import React, { useEffect } from 'react';
import { 
  Compass, 
  Files, 
  Microscope, 
  Scale, 
  Network, 
  Waypoints, 
  ScrollText, 
  Settings, 
  Upload, 
  Search, 
  X,
  ChevronRight,
  BookMarked,
  FolderKanban,
  Sparkles,
  TrendingUp,
  Dna,
  Orbit,
  Binary
} from 'lucide-react';
import { NavigationSection, ResearchPaper } from '../types';
import { BrandLogo } from './BrandLogo';
import { LanguageSelector } from './LanguageSelector';
import { useI18n } from '../i18n/I18nContext';

interface SidebarNavProps {
  activeSection: NavigationSection;
  onSelectSection: (section: NavigationSection) => void;
  papers: ResearchPaper[];
  activePaper: ResearchPaper | null;
  onSelectPaper: (paper: ResearchPaper) => void;
  onOpenUpload: () => void;
  onOpenPubMed: () => void;
  isMobileDrawer?: boolean;
  onCloseMobileDrawer?: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeSection,
  onSelectSection,
  papers,
  activePaper,
  onSelectPaper,
  onOpenUpload,
  onOpenPubMed,
  isMobileDrawer = false,
  onCloseMobileDrawer,
}) => {
  const { t } = useI18n();

  const navItems: Array<{
    id: NavigationSection;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }> = [
    { id: 'overview', label: t('nav.overview'), icon: <Compass className="w-4 h-4" /> },
    { id: 'cell-engineering', label: t('nav.cellEngineering'), icon: <Sparkles className="w-4 h-4 text-[#B65F48]" />, badge: 'Hub' },
    { id: 'hotspot-finder', label: t('nav.hotspotFinder'), icon: <TrendingUp className="w-4 h-4 text-[#263F50]" />, badge: 'New' },
    { id: 'data-enrichment', label: t('nav.dataEnrichment'), icon: <Dna className="w-4 h-4 text-[#B65F48]" />, badge: 'NCBI' },
    { id: 'semantic-explorer', label: t('nav.semanticExplorer'), icon: <Orbit className="w-4 h-4 text-[#263F50]" /> },
    { id: 'modelling-studio', label: t('nav.modellingStudio'), icon: <Binary className="w-4 h-4 text-[#263F50]" /> },
    { id: 'my-papers', label: t('nav.myPapers'), icon: <Files className="w-4 h-4" />, badge: papers.length },
    { id: 'paper-analysis', label: t('nav.paperAnalysis'), icon: <Microscope className="w-4 h-4" /> },
    { id: 'compare-papers', label: t('nav.comparePapers'), icon: <Scale className="w-4 h-4" /> },
    { id: 'evidence-map', label: t('nav.evidenceMap'), icon: <Network className="w-4 h-4" /> },
    { id: 'citation-map', label: t('nav.citationMap'), icon: <Waypoints className="w-4 h-4" /> },
    { id: 'research-briefs', label: t('nav.researchBriefs'), icon: <ScrollText className="w-4 h-4" /> },
    { id: 'workspaces', label: t('nav.workspaces'), icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'settings', label: t('nav.settings'), icon: <Settings className="w-4 h-4" /> },
  ];

  // Capacitive Touch Gesture State for Mobile Drawer (Swipe to Dismiss)
  const [touchStartX, setTouchStartX] = React.useState<number | null>(null);
  const [touchDeltaX, setTouchDeltaX] = React.useState<number>(0);
  const [isSwiping, setIsSwiping] = React.useState<boolean>(false);

  useEffect(() => {
    if (!isMobileDrawer) return;

    // Body scroll lock on mobile
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onCloseMobileDrawer) {
        onCloseMobileDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileDrawer, onCloseMobileDrawer]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isMobileDrawer) return;
    setTouchStartX(e.touches[0].clientX);
    setIsSwiping(true);
    setTouchDeltaX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isMobileDrawer || touchStartX === null) return;
    const currentX = e.touches[0].clientX;
    const delta = currentX - touchStartX;
    // Only allow swiping left (dismissing drawer)
    if (delta < 0) {
      setTouchDeltaX(delta);
    }
  };

  const handleTouchEnd = () => {
    if (!isMobileDrawer) return;
    if (touchDeltaX < -60 && onCloseMobileDrawer) {
      onCloseMobileDrawer();
    }
    setTouchStartX(null);
    setTouchDeltaX(0);
    setIsSwiping(false);
  };

  const handleItemClick = (id: NavigationSection) => {
    onSelectSection(id);
    if (isMobileDrawer && onCloseMobileDrawer) {
      onCloseMobileDrawer();
    }
  };

  const content = (
    <div className="flex flex-col h-full bg-[#FFFFFF] overflow-hidden select-none">
      {/* Brand Header with Animated Logo */}
      <div className="p-4 sm:p-5 border-b border-[#E2DDD4] bg-[#FFFFFF] shrink-0">
        <div className="flex items-center justify-between">
          <BrandLogo variant="primary" showReplay={true} size="md" />

          {/* Close button for mobile drawer with min 44x44px touch area */}
          {isMobileDrawer && (
            <button
              onClick={onCloseMobileDrawer}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8] active:bg-[#E2DDD4] transition cursor-pointer"
              aria-label="Close navigation menu"
              title="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Active paper indicator */}
        <div className="mt-4 pt-3 border-t border-[#E2DDD4]">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#687078] mb-1.5">
            <span className="uppercase tracking-wider text-[10px]">{t('overview.recentPapers')}</span>
            <span className="text-[10px] text-[#B65F48] font-mono">{papers.length}</span>
          </div>

          <div className="relative">
            <select
              value={activePaper?.id || ''}
              onChange={(e) => {
                const found = papers.find(p => p.id === e.target.value);
                if (found) {
                  onSelectPaper(found);
                  if (isMobileDrawer && onCloseMobileDrawer) {
                    onCloseMobileDrawer();
                  }
                }
              }}
              className="w-full bg-[#F5F0E8] border border-[#E2DDD4] text-xs font-medium text-[#263F50] rounded-xl px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-[#B65F48] truncate cursor-pointer hover:border-[#C8C0B2] transition"
            >
              {papers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title.slice(0, 36)}... ({p.year})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Navigation List */}
      <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#687078]">
          {t('common.actions')}
        </div>

        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-[#263F50] text-[#FFFFFF] shadow-sm'
                  : 'text-[#30363B] hover:text-[#263F50] hover:bg-[#F5F0E8]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className={`shrink-0 ${isActive ? 'text-[#DCE5DE]' : 'text-[#687078]'}`}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </div>

              {item.badge !== undefined && (
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                  isActive 
                    ? 'bg-[#B65F48] text-[#FFFFFF]' 
                    : 'bg-[#DCE5DE] text-[#263F50]'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Language Selector in Sidebar */}
      <div className="px-4 py-2.5 border-t border-[#E2DDD4] bg-[#FFFFFF] shrink-0">
        <div className="flex items-center justify-between text-[11px] font-semibold text-[#687078] mb-1.5">
          <span className="uppercase tracking-wider text-[10px]">{t('header.language')}</span>
        </div>
        <LanguageSelector variant="sidebar" />
      </div>

      {/* Quick Launch Action Buttons */}
      <div className="p-4 border-t border-[#E2DDD4] bg-[#F5F0E8]/70 space-y-2 shrink-0">
        <button
          onClick={() => {
            onOpenUpload();
            if (isMobileDrawer && onCloseMobileDrawer) onCloseMobileDrawer();
          }}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white shadow-sm transition active:scale-[0.98]"
        >
          <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{t('action.uploadPaper')}</span>
        </button>

        <button
          onClick={() => {
            onOpenPubMed();
            if (isMobileDrawer && onCloseMobileDrawer) onCloseMobileDrawer();
          }}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold bg-[#FFFFFF] hover:bg-[#DCE5DE]/50 text-[#263F50] border border-[#E2DDD4] transition"
        >
          <Search className="w-3.5 h-3.5 text-[#263F50]" />
          <span>{t('header.pubMed')}</span>
        </button>
      </div>
    </div>
  );

  // If mobile drawer, render with overlay, backdrop tap, and capacitive swipe dismissal
  if (isMobileDrawer) {
    return (
      <div 
        className="fixed inset-0 z-50 flex lg:hidden bg-black/45 backdrop-blur-xs transition-opacity duration-200"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Drawer"
      >
        <div 
          className="fixed inset-0" 
          onClick={onCloseMobileDrawer}
          aria-hidden="true" 
        />
        <div 
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            transform: isSwiping ? `translateX(${Math.min(0, touchDeltaX)}px)` : 'translateX(0px)',
            transition: isSwiping ? 'none' : 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="relative w-72 max-w-[85vw] h-full shadow-2xl z-50 touch-pan-y"
        >
          {content}
        </div>
      </div>
    );
  }

  // Desktop persistent sidebar
  return (
    <aside className="hidden lg:flex w-72 shrink-0 bg-[#FFFFFF] border-r border-[#E2DDD4] flex-col h-full shadow-xs z-30 overflow-hidden">
      {content}
    </aside>
  );
};
