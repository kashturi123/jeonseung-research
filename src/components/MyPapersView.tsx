import React, { useState } from 'react';
import { 
  Files, 
  Search, 
  Upload, 
  Trash2, 
  ExternalLink, 
  Microscope, 
  Network, 
  Waypoints, 
  Scale, 
  Filter, 
  CheckSquare, 
  Square,
  FileText,
  Dna,
  Cpu,
  Activity,
  FlaskConical,
  BookOpen
} from 'lucide-react';
import { ResearchPaper, NavigationSection } from '../types';
import { useI18n } from '../i18n/I18nContext';
import { Globe } from 'lucide-react';

interface MyPapersViewProps {
  papers: ResearchPaper[];
  activePaper: ResearchPaper | null;
  onSelectPaper: (paper: ResearchPaper) => void;
  onDeletePaper: (paperId: string) => void;
  onNavigate: (section: NavigationSection) => void;
  onOpenUpload: () => void;
  onOpenPubMed: () => void;
  selectedForComparison: string[];
  onToggleCompareSelection: (paperId: string) => void;
}

export const MyPapersView: React.FC<MyPapersViewProps> = ({
  papers,
  activePaper,
  onSelectPaper,
  onDeletePaper,
  onNavigate,
  onOpenUpload,
  onOpenPubMed,
  selectedForComparison,
  onToggleCompareSelection,
}) => {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudyType, setSelectedStudyType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');

  const filteredPapers = papers.filter((p) => {
    const matchesSearch = 
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.authors.some(a => a.toLowerCase().includes(searchQuery.toLowerCase())) ||
      p.journal.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.abstract.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;

    if (selectedStudyType !== 'all') {
      const type = (p.studyType || p.analysis?.metadata.studyType || '').toLowerCase();
      if (!type.includes(selectedStudyType.toLowerCase())) return false;
    }

    return true;
  }).sort((a, b) => {
    const yearA = parseInt(a.year, 10) || 0;
    const yearB = parseInt(b.year, 10) || 0;
    return sortBy === 'newest' ? yearB - yearA : yearA - yearB;
  });

  const getStudyIcon = (type?: string) => {
    if (!type) return <FlaskConical className="w-3.5 h-3.5 text-[#687078]" />;
    const lower = type.toLowerCase();
    if (lower.includes('silico') || lower.includes('computational')) {
      return <Cpu className="w-3.5 h-3.5 text-[#263F50]" />;
    }
    if (lower.includes('clinical') || lower.includes('trial')) {
      return <Activity className="w-3.5 h-3.5 text-[#B65F48]" />;
    }
    return <FlaskConical className="w-3.5 h-3.5 text-[#263F50]" />;
  };

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      
      {/* Top Banner & Library Control Bar */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Files className="w-5 h-5 text-[#263F50]" />
              <h1 className="font-editorial text-2xl font-bold text-[#263F50]">
                {t('papers.repositoryTitle')}
              </h1>
            </div>
            <p className="text-xs text-[#687078] font-medium">
              {t('papers.repositorySubtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenUpload}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white shadow-sm transition active:scale-95"
            >
              <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{t('papers.uploadPdf')}</span>
            </button>
            <button
              onClick={onOpenPubMed}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{t('papers.importPubMed')}</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-[#E2DDD4]">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#687078]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('papers.searchPlaceholder')}
              className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl pl-9 pr-3 py-2 text-xs text-[#30363B] placeholder-[#687078] focus:outline-none focus:ring-1 focus:ring-[#B65F48]"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-[#687078]" />
            <select
              value={selectedStudyType}
              onChange={(e) => setSelectedStudyType(e.target.value)}
              className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl px-3 py-2 text-xs text-[#30363B] focus:outline-none focus:ring-1 focus:ring-[#B65F48]"
            >
              <option value="all">{t('papers.allStudies')}</option>
              <option value="in vitro">{t('papers.inVitro')}</option>
              <option value="in vivo">{t('papers.inVivo')}</option>
              <option value="in silico">{t('papers.inSilico')}</option>
              <option value="clinical">{t('papers.clinical')}</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 text-xs text-[#687078]">
            <span>{t('common.sort')}:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl px-3 py-2 text-xs text-[#30363B] focus:outline-none focus:ring-1 focus:ring-[#B65F48]"
            >
              <option value="newest">{t('papers.sortNewest')}</option>
              <option value="oldest">{t('papers.sortOldest')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Publications List Cards */}
      <div className="space-y-4">
        {filteredPapers.map((paper) => {
          const isActive = activePaper?.id === paper.id;
          const isComparing = selectedForComparison.includes(paper.id);

          return (
            <div
              key={paper.id}
              className={`bg-[#FFFFFF] border rounded-3xl p-6 transition-all shadow-sm ${
                isActive 
                  ? 'border-[#263F50] ring-1 ring-[#263F50]/20' 
                  : 'border-[#E2DDD4] hover:border-[#C8C0B2]'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                
                {/* Paper Core Info */}
                <div className="space-y-2 flex-1">
                  
                  {/* Meta Badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => onToggleCompareSelection(paper.id)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold border transition ${
                        isComparing
                          ? 'bg-[#B65F48] text-white border-[#B65F48]'
                          : 'bg-[#F5F0E8] text-[#687078] border-[#E2DDD4] hover:text-[#263F50]'
                      }`}
                      title={t('papers.compare')}
                    >
                      {isComparing ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                      <span>{isComparing ? t('papers.comparing') : t('papers.compare')}</span>
                    </button>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#DCE5DE] text-[#263F50]">
                      {getStudyIcon(paper.studyType || paper.analysis?.metadata.studyType)}
                      <span>{paper.studyType || paper.analysis?.metadata.studyType || 'Biotechnology'}</span>
                    </span>

                    <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4]">
                      {paper.year}
                    </span>

                    <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4]">
                      {paper.journal}
                    </span>

                    {paper.isBenchmark ? (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#DCE5DE] text-[#263F50]">
                        {t('papers.verifiedBenchmark')}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F5F0E8] text-[#B65F48]">
                        {t('papers.userUpload')}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4]">
                      <Globe className="w-2.5 h-2.5 text-[#B65F48]" />
                      <span>{paper.sourceLanguage ? paper.sourceLanguage.toUpperCase() : 'EN'}</span>
                    </span>
                  </div>

                  {/* Title */}
                  <h2 
                    onClick={() => { onSelectPaper(paper); onNavigate('paper-analysis'); }}
                    className="font-editorial text-xl font-bold text-[#263F50] hover:text-[#B65F48] transition cursor-pointer leading-snug"
                  >
                    {paper.title}
                  </h2>

                  {/* Authors */}
                  <p className="text-xs text-[#687078] font-medium">
                    {paper.authors.join(', ')}
                  </p>

                  {/* Abstract snippet */}
                  <p className="text-xs text-[#30363B] line-clamp-2 leading-relaxed font-serif italic bg-[#F5F0E8]/40 p-3 rounded-xl border border-[#E2DDD4]/60">
                    "{paper.abstract}"
                  </p>

                  {/* Organisms & Key targets */}
                  {paper.analysis?.metadata && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] uppercase font-bold text-[#687078] mr-1">{t('papers.biologicalScope')}</span>
                      {(paper.analysis.metadata.organisms || []).slice(0, 3).map((org, i) => (
                        <span key={i} className="text-[10px] font-mono text-[#263F50] bg-[#DCE5DE]/60 px-2 py-0.5 rounded">
                          {org}
                        </span>
                      ))}
                      {(paper.analysis.metadata.targetMolecules || []).slice(0, 2).map((tgt, i) => (
                        <span key={i} className="text-[10px] font-mono text-[#B65F48] bg-[#F5F0E8] px-2 py-0.5 rounded border border-[#E2DDD4]">
                          {tgt}
                        </span>
                      ))}
                    </div>
                  )}

                </div>

                {/* Right Column: Actions & Details */}
                <div className="flex flex-col justify-between items-end gap-4 shrink-0">
                  <div className="flex items-center gap-2">
                    {paper.doi && (
                      <a
                        href={`https://doi.org/${paper.doi}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-mono text-[#263F50] hover:text-[#B65F48] flex items-center gap-1 bg-[#F5F0E8] px-2.5 py-1 rounded-lg border border-[#E2DDD4] transition"
                      >
                        DOI <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {paper.pmid && (
                      <a
                        href={`https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-mono text-[#263F50] hover:text-[#B65F48] flex items-center gap-1 bg-[#F5F0E8] px-2.5 py-1 rounded-lg border border-[#E2DDD4] transition"
                      >
                        PMID <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {!paper.isBenchmark && (
                      <button
                        onClick={() => onDeletePaper(paper.id)}
                        className="p-1.5 text-[#687078] hover:text-rose-600 transition"
                        title={t('papers.removeTooltip')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => { onSelectPaper(paper); onNavigate('paper-analysis'); }}
                      className="px-3.5 py-2 text-xs font-bold bg-[#263F50] hover:bg-[#1A2C38] text-white rounded-xl shadow-sm transition"
                    >
                      {t('papers.inspectAnalysis')}
                    </button>

                    <button
                      onClick={() => { onSelectPaper(paper); onNavigate('evidence-map'); }}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] rounded-xl transition"
                    >
                      {t('papers.traceEvidence')}
                    </button>

                    <button
                      onClick={() => { onSelectPaper(paper); onNavigate('citation-map'); }}
                      className="px-3 py-2 text-xs font-semibold bg-[#FFFFFF] hover:bg-[#F5F0E8] text-[#B65F48] border border-[#E2DDD4] rounded-xl transition"
                    >
                      {t('papers.citationMap')}
                    </button>
                  </div>
                </div>

              </div>
            </div>
          );
        })}

        {filteredPapers.length === 0 && (
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-12 text-center">
            <h3 className="font-editorial text-lg font-bold text-[#263F50] mb-1">
              {t('papers.noPapersTitle')}
            </h3>
            <p className="text-xs text-[#687078] mb-4">
              {t('papers.noPapersSubtitle')}
            </p>
            <button
              onClick={onOpenUpload}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] text-white"
            >
              {t('action.uploadPaper')}
            </button>
          </div>
        )}
      </div>

    </div>
  );
};
