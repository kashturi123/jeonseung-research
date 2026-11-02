import React, { useState } from 'react';
import { 
  Search, 
  X, 
  ExternalLink, 
  Download, 
  Sparkles, 
  AlertCircle, 
  BookOpen, 
  CheckCircle2, 
  Clock,
  ArrowRight
} from 'lucide-react';
import { ResearchPaper } from '../types';
import { searchPubMedApi, fetchPubMedPaperApi, analyzePaperApi } from '../services/apiService';
import { extractReferencesFromManuscript } from '../utils/referenceParser';
import { useI18n } from '../i18n/I18nContext';
import { trackAnalysisStarted, trackAnalysisCompleted, trackAnalysisFailed } from '../services/analytics';

interface PubMedModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaperAdded: (paper: ResearchPaper) => void;
  initialQuery?: string;
  existingPapers?: ResearchPaper[];
}

export const PubMedModal: React.FC<PubMedModalProps> = ({
  isOpen,
  onClose,
  onPaperAdded,
  initialQuery,
  existingPapers = [],
}) => {
  const { t, currentLanguage } = useI18n();
  const [query, setQuery] = useState('Animal Cell Engineering');
  const [isSearching, setIsSearching] = useState(false);
  const [articles, setArticles] = useState<any[]>([]);
  const [importingPmid, setImportingPmid] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen && initialQuery) {
      setQuery(initialQuery);
    }
  }, [isOpen, initialQuery]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSearch = async () => {
    if (!query.trim()) return;
    setIsSearching(true);
    setErrorMsg(null);

    try {
      const results = await searchPubMedApi(query);
      setArticles(results);
      if (results.length === 0) {
        setErrorMsg('No articles found matching this query in the NCBI PubMed database.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to search NCBI PubMed');
    } finally {
      setIsSearching(false);
    }
  };

  const handleImportArticle = async (article: any) => {
    setImportingPmid(article.pmid);
    setErrorMsg(null);

    try {
      const fetched = await fetchPubMedPaperApi(article.pmid);

      const paperId = `pubmed-${article.pmid}`;
      const newPaper: ResearchPaper = {
        id: paperId,
        title: fetched.title,
        authors: fetched.authors.split(',').map((a: string) => a.trim()),
        journal: fetched.source,
        year: fetched.pubdate.slice(0, 4) || new Date().getFullYear().toString(),
        pmid: article.pmid,
        doi: fetched.doi,
        abstract: fetched.abstract,
        fullText: fetched.fullText,
        uploadedAt: 'Imported from PubMed',
        isBenchmark: false,
        isAnalyzing: true,
        topicField: 'Biomedical Publication',
      };

      const analysisStartTime = performance.now();
      trackAnalysisStarted({
        source: 'pubmed_import',
        paperId,
      });

      try {
        const analysis = await analyzePaperApi({
          text: fetched.fullText,
          title: fetched.title,
          authors: fetched.authors,
          language: currentLanguage.code,
        });
        newPaper.analysis = analysis;
        newPaper.studyType = analysis.metadata.studyType;

        trackAnalysisCompleted({
          durationMs: performance.now() - analysisStartTime,
          claimsCount: analysis.keyFindings?.length || 0,
          studyType: analysis.metadata?.studyType,
        });
      } catch (err: any) {
        console.warn('Analysis pipeline notice:', err);
        trackAnalysisFailed({
          durationMs: performance.now() - analysisStartTime,
          errorType: err?.name || 'analysis_error',
        });
      } finally {
        newPaper.isAnalyzing = false;
      }

      // Extract references from manuscript text
      try {
        const parsedRefs = extractReferencesFromManuscript(fetched.fullText, existingPapers);
        newPaper.references = parsedRefs;
        newPaper.citesPaperIds = parsedRefs
          .filter(r => r.isVerifiedInLibrary && r.citedPaperId)
          .map(r => r.citedPaperId as string);
      } catch (refErr) {
        console.warn('PubMed reference extraction note:', refErr);
        newPaper.references = [];
      }

      onPaperAdded(newPaper);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to import article from PubMed');
    } finally {
      setImportingPmid(null);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl my-auto">
        
        {/* Header */}
        <div className="p-6 border-b border-[#E2DDD4] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#DCE5DE] text-[#263F50]">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#263F50] tracking-tight">
                {t('pubmed.modalTitle')}
              </h2>
              <p className="text-xs text-[#687078]">
                {t('pubmed.modalSubtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#687078] hover:text-[#263F50] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="p-6 pb-4 border-b border-[#E2DDD4] bg-[#F5F0E8]/50 shrink-0">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-[#687078]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder={t('pubmed.searchPlaceholder')}
                className="w-full bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#30363B] placeholder-[#687078] focus:outline-none focus:ring-1 focus:ring-[#B65F48] font-medium"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={isSearching || !query.trim()}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white transition active:scale-95 disabled:opacity-50"
            >
              {isSearching ? t('common.loading') : t('pubmed.searchBtn')}
            </button>
          </div>

          {/* Quick Query Pills */}
          <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
            <span className="text-[10px] text-[#687078] font-bold">Trending topics:</span>
            {['CRISPR-Cas9', 'mRNA Vaccine', 'AlphaFold', 'CAR-T cell', 'scRNA-seq'].map(tag => (
              <button
                key={tag}
                onClick={() => { setQuery(tag); }}
                className="text-[10px] text-[#263F50] hover:text-[#B65F48] bg-[#FFFFFF] px-2 py-0.5 rounded-md border border-[#E2DDD4] transition"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {errorMsg && (
            <div className="bg-[#FFFFFF] border border-[#B65F48] rounded-xl p-3 text-xs text-[#B65F48] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#B65F48] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {articles.length === 0 && !isSearching && !errorMsg && (
            <div className="text-center py-12 text-[#687078] text-xs">
              Search for scientific papers above to fetch peer-reviewed records.
            </div>
          )}

          {isSearching && (
            <div className="text-center py-12 space-y-2">
              <Sparkles className="w-6 h-6 text-[#B65F48] animate-spin mx-auto" />
              <p className="text-xs text-[#687078]">Querying NCBI Entrez API...</p>
            </div>
          )}

          {articles.map((art) => {
            const isImporting = importingPmid === art.pmid;
            return (
              <div
                key={art.pmid}
                className="p-4 rounded-2xl bg-[#F5F0E8]/50 border border-[#E2DDD4] hover:border-[#263F50]/40 transition flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono text-[#263F50] bg-[#DCE5DE] px-1.5 py-0.5 rounded font-bold">
                      PMID: {art.pmid}
                    </span>
                    <span className="text-[10px] font-mono text-[#687078]">{art.pubdate}</span>
                    <span className="text-[10px] text-[#687078] truncate max-w-[200px]">{art.source}</span>
                  </div>

                  <h3 className="text-xs font-bold text-[#263F50] leading-snug mb-1">
                    {art.title}
                  </h3>

                  <p className="text-[11px] text-[#687078] line-clamp-1">
                    {art.authors || 'Authors listed in publication'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E2DDD4] text-xs">
                  <a
                    href={`https://pubmed.ncbi.nlm.nih.gov/${art.pmid}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[#687078] hover:text-[#B65F48] flex items-center gap-1"
                  >
                    View on PubMed <ExternalLink className="w-3 h-3" />
                  </a>

                  <button
                    onClick={() => handleImportArticle(art)}
                    disabled={isImporting}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#263F50] hover:bg-[#1A2C38] text-white transition disabled:opacity-50"
                  >
                    {isImporting ? (
                      <>
                        <Sparkles className="w-3 h-3 animate-spin" />
                        <span>{t('pubmed.importing')}</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3 h-3" />
                        <span>{t('pubmed.importBtn')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#E2DDD4] bg-[#F5F0E8] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-[#687078] hover:text-[#263F50]"
          >
            {t('common.close')}
          </button>
        </div>

      </div>
    </div>
  );
};
