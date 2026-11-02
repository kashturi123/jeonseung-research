import { 
  Download, 
  Upload, 
  Search, 
  Menu,
  MessageSquare
} from 'lucide-react';
import { NavigationSection, ResearchPaper } from '../types';
import { BrandLogo } from './BrandLogo';
import { LanguageSelector } from './LanguageSelector';
import { useI18n } from '../i18n/I18nContext';

interface TopBarProps {
  activeSection: NavigationSection;
  activePaper: ResearchPaper | null;
  onOpenUpload: () => void;
  onOpenPubMed: () => void;
  onOpenExport: () => void;
  onOpenMobileNav: () => void;
  onOpenFeedback?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  activePaper,
  onOpenUpload,
  onOpenPubMed,
  onOpenExport,
  onOpenMobileNav,
  onOpenFeedback,
}) => {
  const { t } = useI18n();

  const getSectionTitle = () => {
    switch (activeSection) {
      case 'overview': return t('title.overview');
      case 'cell-engineering': return t('title.cellEngineering');
      case 'hotspot-finder': return t('title.hotspotFinder');
      case 'data-enrichment': return t('title.dataEnrichment');
      case 'semantic-explorer': return t('title.semanticExplorer');
      case 'modelling-studio': return t('title.modellingStudio');
      case 'my-papers': return t('title.myPapers');
      case 'paper-analysis': return t('title.paperAnalysis');
      case 'compare-papers': return t('title.comparePapers');
      case 'evidence-map': return t('title.evidenceMap');
      case 'citation-map': return t('title.citationMap');
      case 'research-briefs': return t('title.researchBriefs');
      case 'workspaces': return t('title.workspaces');
      case 'settings': return t('title.settings');
      default: return t('title.overview');
    }
  };

  const getSectionSubtitle = () => {
    switch (activeSection) {
      case 'overview': return t('subtitle.overview');
      case 'cell-engineering': return t('subtitle.cellEngineering');
      case 'hotspot-finder': return t('subtitle.hotspotFinder');
      case 'data-enrichment': return t('subtitle.dataEnrichment');
      case 'semantic-explorer': return t('subtitle.semanticExplorer');
      case 'modelling-studio': return t('subtitle.modellingStudio');
      case 'my-papers': return t('subtitle.myPapers');
      case 'paper-analysis': return activePaper ? `"${activePaper.title.slice(0, 52)}..."` : t('subtitle.paperAnalysis');
      case 'compare-papers': return t('subtitle.comparePapers');
      case 'evidence-map': return t('subtitle.evidenceMap');
      case 'citation-map': return t('subtitle.citationMap');
      case 'research-briefs': return t('subtitle.researchBriefs');
      case 'workspaces': return t('subtitle.workspaces');
      case 'settings': return t('subtitle.settings');
      default: return t('subtitle.overview');
    }
  };

  return (
    <header className="shrink-0 z-20 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E2DDD4] px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4 shadow-2xs">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        
        {/* Mobile menu trigger */}
        <button
          onClick={onOpenMobileNav}
          className="lg:hidden p-1.5 sm:p-2 rounded-xl text-[#263F50] hover:bg-[#F5F0E8] border border-[#E2DDD4] transition shrink-0"
          title={t('header.openMenu')}
          aria-label={t('header.openMenu')}
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile mini brand logo */}
        <div className="lg:hidden shrink-0">
          <BrandLogo variant="icon" size="sm" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="font-editorial text-sm sm:text-base md:text-lg font-bold text-[#263F50] leading-tight truncate">
              {getSectionTitle()}
            </h1>
          </div>
          <p className="text-[11px] sm:text-xs text-[#687078] font-medium truncate max-w-sm sm:max-w-md hidden xl:block">
            {getSectionSubtitle()}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Language Selector Dropdown */}
        <LanguageSelector variant="header" />

        <button
          onClick={onOpenPubMed}
          className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#263F50] bg-[#F5F0E8] hover:bg-[#DCE5DE] border border-[#E2DDD4] rounded-xl transition"
        >
          <Search className="w-3.5 h-3.5" />
          <span>{t('header.pubMed')}</span>
        </button>

        <button
          onClick={onOpenUpload}
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white bg-[#B65F48] hover:bg-[#9E523E] rounded-xl shadow-sm transition active:scale-95"
        >
          <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
          <span className="hidden sm:inline">{t('header.upload')}</span>
        </button>

        <button
          onClick={onOpenExport}
          className="hidden md:flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#263F50] bg-[#FFFFFF] hover:bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl transition"
          title={t('header.export')}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">{t('header.export')}</span>
        </button>

        {onOpenFeedback && (
          <button
            onClick={onOpenFeedback}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#263F50] bg-[#FFFFFF] hover:bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl transition cursor-pointer"
            title="Feedback & Inquiries"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#B65F48]" />
            <span className="hidden md:inline">Feedback</span>
          </button>
        )}
      </div>
    </header>
  );
};
