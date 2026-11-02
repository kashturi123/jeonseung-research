import React from 'react';
import { 
  Dna, 
  BookOpen, 
  Scale, 
  Network, 
  Waypoints, 
  ScrollText, 
  Upload, 
  Search, 
  ArrowRight, 
  CheckCircle2, 
  FileText, 
  Sparkles,
  Layers,
  ShieldCheck,
  Microscope,
  TrendingUp,
  Orbit,
  Binary
} from 'lucide-react';
import { NavigationSection, ResearchPaper } from '../types';
import { BrandLogo } from './BrandLogo';
import { useI18n } from '../i18n/I18nContext';

interface OverviewViewProps {
  papers: ResearchPaper[];
  activePaper: ResearchPaper | null;
  onSelectPaper: (paper: ResearchPaper) => void;
  onNavigate: (section: NavigationSection) => void;
  onOpenUpload: () => void;
  onOpenPubMed: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  papers,
  activePaper,
  onSelectPaper,
  onNavigate,
  onOpenUpload,
  onOpenPubMed,
}) => {
  const { t } = useI18n();
  const totalClaims = papers.reduce((acc, p) => acc + (p.analysis?.claimsVerification.length || 0), 0);
  const totalReferences = papers.reduce((acc, p) => acc + (p.references?.length || 0), 0);

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto">
      
      {/* Editorial Welcome Banner */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DCE5DE] text-[#263F50] text-xs font-semibold mb-4 border border-[#E2DDD4]">
              <Dna className="w-3.5 h-3.5 text-[#263F50]" />
              <span>{t('brand.name')} • {t('brand.tagline')}</span>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#263F50] tracking-tight leading-tight mb-3">
              {t('overview.welcome')}
            </h1>

            <p className="text-sm text-[#687078] leading-relaxed mb-6 font-medium">
              {t('overview.feature1Desc')}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={onOpenUpload}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white shadow-sm transition active:scale-95"
              >
                <Upload className="w-4 h-4 stroke-[2.5]" />
                <span>{t('action.uploadPaper')}</span>
              </button>

              <button
                onClick={onOpenPubMed}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
              >
                <Search className="w-4 h-4" />
                <span>{t('header.pubMed')}</span>
              </button>

              <button
                onClick={() => onNavigate('evidence-map')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#FFFFFF] hover:bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4] transition"
              >
                <Network className="w-4 h-4 text-[#B65F48]" />
                <span>{t('title.evidenceMap')}</span>
              </button>
            </div>
          </div>

          {/* Dedicated Logo Showcase in Welcome Banner */}
          <div className="hidden md:flex flex-col items-center justify-center p-4 bg-[#F5F0E8] rounded-2xl border border-[#E2DDD4] shrink-0 w-56 text-center">
            <span className="text-[10px] font-bold text-[#687078] uppercase tracking-wider mb-2">
              {t('brand.tagline')}
            </span>
            <BrandLogo variant="primary" size="md" showReplay={true} />
            <span className="text-[10px] text-[#687078] mt-3">
              {t('brand.replayAnimation')}
            </span>
          </div>
        </div>
      </div>

      {/* Metric Counters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-5 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
            {t('overview.statsPapers')}
          </span>
          <div className="font-editorial text-3xl font-bold text-[#263F50]">
            {papers.length}
          </div>
          <span className="text-xs text-[#687078] mt-1 block">
            {t('nav.myPapers')}
          </span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-5 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
            {t('overview.statsVerifiedClaims')}
          </span>
          <div className="font-editorial text-3xl font-bold text-[#B65F48]">
            {totalClaims}
          </div>
          <span className="text-xs text-[#687078] mt-1 block">
            {t('evidence.grounded')}
          </span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-5 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
            {t('overview.statsCitations')}
          </span>
          <div className="font-editorial text-3xl font-bold text-[#263F50]">
            {totalReferences}
          </div>
          <span className="text-xs text-[#687078] mt-1 block">
            {t('citations.bannerTitle')}
          </span>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-5 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
            {t('overview.statsLanguages')}
          </span>
          <div className="font-editorial text-3xl font-bold text-[#263F50]">
            100%
          </div>
          <span className="text-xs text-[#687078] mt-1 block">
            {t('analysis.positiveControls')} & {t('analysis.negativeControls')}
          </span>
        </div>
      </div>

      {/* Four Core Workspaces Launchers */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-editorial text-xl font-bold text-[#263F50]">
            {t('common.actions')}
          </h2>
          <span className="text-xs text-[#687078] font-medium">
            {t('overview.quickStart')}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Workspace 1: Paper Analysis */}
          <div 
            onClick={() => onNavigate('paper-analysis')}
            className="bg-[#FFFFFF] hover:bg-[#F5F0E8]/50 border border-[#E2DDD4] hover:border-[#263F50]/40 rounded-2xl p-6 shadow-sm transition cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#DCE5DE] text-[#263F50] flex items-center justify-center mb-4">
                <Microscope className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-lg font-bold text-[#263F50] group-hover:text-[#B65F48] transition mb-1">
                {t('overview.feature1Title')}
              </h3>
              <p className="text-xs text-[#687078] leading-relaxed mb-4">
                {t('overview.feature1Desc')}
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-[#263F50] group-hover:text-[#B65F48] transition gap-1">
              <span>{t('papers.inspectAnalysis')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Workspace 2: Evidence Map */}
          <div 
            onClick={() => onNavigate('evidence-map')}
            className="bg-[#FFFFFF] hover:bg-[#F5F0E8]/50 border border-[#E2DDD4] hover:border-[#263F50]/40 rounded-2xl p-6 shadow-sm transition cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#DCE5DE] text-[#263F50] flex items-center justify-center mb-4">
                <Network className="w-5 h-5 text-[#B65F48]" />
              </div>
              <h3 className="font-editorial text-lg font-bold text-[#263F50] group-hover:text-[#B65F48] transition mb-1">
                {t('overview.feature2Title')}
              </h3>
              <p className="text-xs text-[#687078] leading-relaxed mb-4">
                {t('overview.feature2Desc')}
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-[#263F50] group-hover:text-[#B65F48] transition gap-1">
              <span>{t('papers.traceEvidence')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Workspace 3: Citation Map */}
          <div 
            onClick={() => onNavigate('citation-map')}
            className="bg-[#FFFFFF] hover:bg-[#F5F0E8]/50 border border-[#E2DDD4] hover:border-[#263F50]/40 rounded-2xl p-6 shadow-sm transition cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#DCE5DE] text-[#263F50] flex items-center justify-center mb-4">
                <Waypoints className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-lg font-bold text-[#263F50] group-hover:text-[#B65F48] transition mb-1">
                {t('overview.feature3Title')}
              </h3>
              <p className="text-xs text-[#687078] leading-relaxed mb-4">
                {t('overview.feature3Desc')}
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-[#263F50] group-hover:text-[#B65F48] transition gap-1">
              <span>{t('papers.citationMap')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Workspace 4: Compare Papers */}
          <div 
            onClick={() => onNavigate('compare-papers')}
            className="bg-[#FFFFFF] hover:bg-[#F5F0E8]/50 border border-[#E2DDD4] hover:border-[#263F50]/40 rounded-2xl p-6 shadow-sm transition cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#DCE5DE] text-[#263F50] flex items-center justify-center mb-4">
                <Scale className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-lg font-bold text-[#263F50] group-hover:text-[#B65F48] transition mb-1">
                {t('overview.feature4Title')}
              </h3>
              <p className="text-xs text-[#687078] leading-relaxed mb-4">
                {t('overview.feature4Desc')}
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-[#263F50] group-hover:text-[#B65F48] transition gap-1">
              <span>{t('title.comparePapers')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

        </div>
      </div>

      {/* Advanced Scientific Intelligence Suite Launchers */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2DDD4] pb-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F5F0E8] text-[#B65F48] mb-1">
              <Sparkles className="w-3 h-3" /> Advanced Intelligence Platform
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#263F50]">
              Scientific Intelligence Modules
            </h2>
            <p className="text-xs text-[#687078] mt-0.5">
              Evidence-grounded analytics connecting literature discovery, molecular databases, semantic vectors, and computational biology.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Module 1: Research Hotspots */}
          <div
            onClick={() => onNavigate('hotspot-finder')}
            className="p-5 rounded-2xl border border-[#E2DDD4] bg-[#FDFCFB] hover:border-[#B65F48] hover:shadow-xs transition cursor-pointer group flex flex-col justify-between text-left"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#B65F48] border border-amber-200 flex items-center justify-center mb-3">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-base font-bold text-[#263F50] group-hover:text-[#B65F48] transition mb-1">
                Research Hotspots
              </h3>
              <p className="text-xs text-[#687078] leading-relaxed mb-4">
                Analyze temporal trends, recurring genes/pathways, and author-reported vs evidence gaps.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-[#263F50] group-hover:text-[#B65F48] transition gap-1">
              <span>Explore Hotspots</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Module 2: Biological Data Enrichment */}
          <div
            onClick={() => onNavigate('data-enrichment')}
            className="p-5 rounded-2xl border border-[#E2DDD4] bg-[#FDFCFB] hover:border-[#B65F48] hover:shadow-xs transition cursor-pointer group flex flex-col justify-between text-left"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center mb-3">
                <Dna className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-base font-bold text-[#263F50] group-hover:text-[#B65F48] transition mb-1">
                Biological Enrichment
              </h3>
              <p className="text-xs text-[#687078] leading-relaxed mb-4">
                Enrich entities via live NCBI Gene, UniProt, and RCSB PDB with stable accessions.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-[#263F50] group-hover:text-[#B65F48] transition gap-1">
              <span>Query Databases</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Module 3: Semantic Explorer */}
          <div
            onClick={() => onNavigate('semantic-explorer')}
            className="p-5 rounded-2xl border border-[#E2DDD4] bg-[#FDFCFB] hover:border-[#B65F48] hover:shadow-xs transition cursor-pointer group flex flex-col justify-between text-left"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center mb-3">
                <Orbit className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-base font-bold text-[#263F50] group-hover:text-[#B65F48] transition mb-1">
                Semantic Explorer
              </h3>
              <p className="text-xs text-[#687078] leading-relaxed mb-4">
                Vector similarity search across manuscript passages with 2D conceptual clustering.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-[#263F50] group-hover:text-[#B65F48] transition gap-1">
              <span>Search Vectors</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Module 4: Modelling Studio */}
          <div
            onClick={() => onNavigate('modelling-studio')}
            className="p-5 rounded-2xl border border-[#E2DDD4] bg-[#FDFCFB] hover:border-[#B65F48] hover:shadow-xs transition cursor-pointer group flex flex-col justify-between text-left"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 flex items-center justify-center mb-3">
                <Binary className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-base font-bold text-[#263F50] group-hover:text-[#B65F48] transition mb-1">
                Modelling Studio
              </h3>
              <p className="text-xs text-[#687078] leading-relaxed mb-4">
                Differential expression, Hill dose-response kinetics, pathway ORA, and code exports.
              </p>
            </div>
            <div className="flex items-center text-xs font-bold text-[#263F50] group-hover:text-[#B65F48] transition gap-1">
              <span>Launch Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Publications in Library */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#263F50]" />
            <h2 className="font-editorial text-xl font-bold text-[#263F50]">
              {t('overview.recentPapers')}
            </h2>
          </div>
          <button
            onClick={() => onNavigate('my-papers')}
            className="text-xs font-bold text-[#B65F48] hover:underline"
          >
            {t('common.all')} ({papers.length}) →
          </button>
        </div>

        <div className="divide-y divide-[#E2DDD4]">
          {papers.map((paper) => {
            const isActive = activePaper?.id === paper.id;
            return (
              <div
                key={paper.id}
                className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3 group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-[#DCE5DE] text-[#263F50]">
                      {paper.year}
                    </span>
                    <span className="text-xs text-[#687078] font-medium">{paper.journal}</span>
                    {isActive && (
                      <span className="text-[10px] font-bold text-[#B65F48] bg-[#B65F48]/10 px-2 py-0.5 rounded">
                        {t('common.active')}
                      </span>
                    )}
                  </div>
                  <h3 
                    onClick={() => { onSelectPaper(paper); onNavigate('paper-analysis'); }}
                    className="text-sm font-bold text-[#263F50] group-hover:text-[#B65F48] cursor-pointer transition line-clamp-1"
                  >
                    {paper.title}
                  </h3>
                  <p className="text-xs text-[#687078] line-clamp-1">
                    {paper.authors.join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => { onSelectPaper(paper); onNavigate('paper-analysis'); }}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] rounded-lg border border-[#E2DDD4] transition"
                  >
                    {t('papers.inspectAnalysis')}
                  </button>
                  <button
                    onClick={() => { onSelectPaper(paper); onNavigate('evidence-map'); }}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#F5F0E8] text-[#B65F48] border border-[#E2DDD4] rounded-lg transition"
                  >
                    {t('papers.traceEvidence')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
