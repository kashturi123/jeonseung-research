import React, { useState, useEffect } from 'react';
import { 
  Scale, 
  Sparkles, 
  Layers, 
  CheckSquare, 
  Square, 
  Download, 
  GitCompare, 
  AlertCircle, 
  CheckCircle2, 
  HelpCircle,
  FileSpreadsheet,
  FolderKanban,
  Check,
  Quote,
  X,
  ExternalLink,
  Flame,
  Lightbulb,
  Info,
  BookOpen
} from 'lucide-react';
import { ResearchPaper, PaperComparisonResult, ContradictionItem, ResearchGapItem } from '../types';
import { comparePapersApi } from '../services/apiService';
import { loadProjectsFromStorage, addItemToProject } from '../services/workspaceService';
import { useI18n } from '../i18n/I18nContext';

interface CompareViewProps {
  papers: ResearchPaper[];
  selectedPaperIds: string[];
  onTogglePaperSelection: (paperId: string) => void;
}

interface PassageModalData {
  paperTitle: string;
  sectionAnchor: string;
  quote: string;
  contextText?: string;
}

export const CompareView: React.FC<CompareViewProps> = ({
  papers,
  selectedPaperIds,
  onTogglePaperSelection,
}) => {
  const { t, currentLanguage } = useI18n();
  const [comparisonResult, setComparisonResult] = useState<PaperComparisonResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Workspace save state
  const [isSavingToWorkspace, setIsSavingToWorkspace] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [targetProjectId, setTargetProjectId] = useState<string>('');

  // Source passage inspection modal state
  const [activePassage, setActivePassage] = useState<PassageModalData | null>(null);

  const selectedPapers = papers.filter(p => selectedPaperIds.includes(p.id));

  // Auto-run if at least 2 papers are selected and no result yet
  useEffect(() => {
    if (selectedPapers.length >= 2 && !comparisonResult && !isLoading) {
      handleRunComparison();
    }
  }, [selectedPaperIds.length]);

  // Close modal on Escape
  useEffect(() => {
    if (!activePassage && !isSavingToWorkspace) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePassage(null);
        setIsSavingToWorkspace(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePassage, isSavingToWorkspace]);

  const handleRunComparison = async () => {
    if (selectedPapers.length < 2) {
      setError('Please select at least 2 publications to generate an evidence comparison matrix.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const payload = selectedPapers.map(p => ({
        id: p.id,
        title: p.title,
        year: p.year,
        text: p.fullText || p.abstract
      }));

      const result = await comparePapersApi(payload, currentLanguage.code);
      setComparisonResult(result);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate cross-study evidence synthesis');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (!comparisonResult) return;
    const headers = ['Comparison Axis', ...selectedPapers.map(p => `"${p.title.replace(/"/g, '""')}"`)];
    const rows = comparisonResult.comparisonAxes.map(axis => {
      const vals = selectedPapers.map(p => `"${(axis.values[p.id] || '').replace(/"/g, '""')}"`);
      return [`"${axis.axisName}"`, ...vals].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Jeonseung_Research_Evidence_Matrix.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveToProject = () => {
    if (!comparisonResult) return;
    const projects = loadProjectsFromStorage();
    const projId = targetProjectId || projects[0]?.id;
    if (!projId) return;

    addItemToProject(projId, {
      type: 'comparison',
      title: comparisonResult.matrixTitle || 'Cross-Publication Evidence Matrix',
      data: {
        papersCompared: selectedPapers.map(p => p.title),
        summary: comparisonResult.executiveSynthesis,
        divergences: comparisonResult.divergences,
        consensus: comparisonResult.consensusFindings,
      },
      notes: `Generated across ${selectedPapers.length} papers on ${new Date().toLocaleDateString()}`,
    });

    setIsSavingToWorkspace(false);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const openPassageInspection = (paperTitle: string, sectionAnchor: string, quote: string) => {
    const matchedPaper = papers.find(p => p.title.toLowerCase().includes(paperTitle.toLowerCase()) || paperTitle.toLowerCase().includes(p.title.toLowerCase()));
    let contextText = '';
    if (matchedPaper) {
      const text = matchedPaper.fullText || matchedPaper.abstract;
      const idx = text.indexOf(quote);
      if (idx !== -1) {
        const start = Math.max(0, idx - 180);
        const end = Math.min(text.length, idx + quote.length + 180);
        contextText = text.slice(start, end);
      } else {
        contextText = text.slice(0, 450);
      }
    }

    setActivePassage({
      paperTitle,
      sectionAnchor,
      quote,
      contextText,
    });
  };

  const getTensionBadgeColor = (tensionType: ContradictionItem['tensionType']) => {
    switch (tensionType) {
      case 'Direct Contradiction':
        return 'bg-[#B65F48] text-white';
      case 'Methodological Divergence':
        return 'bg-[#263F50] text-white';
      case 'Different Sensitivity Thresholds':
        return 'bg-[#DCE5DE] text-[#263F50] font-bold';
      case 'Model System Gap':
      default:
        return 'bg-[#F5F0E8] text-[#30363B] border border-[#E2DDD4] font-bold';
    }
  };

  const getOpportunityBadgeColor = (opportunityType: ResearchGapItem['opportunityType']) => {
    switch (opportunityType) {
      case 'Unexplored Mechanism':
        return 'bg-[#263F50] text-white';
      case 'Missing In Vivo Validation':
        return 'bg-[#B65F48] text-white';
      case 'Unresolved Delivery Barrier':
        return 'bg-[#DCE5DE] text-[#263F50] font-bold';
      case 'Lack of Replicate / Scalability Data':
      default:
        return 'bg-[#F5F0E8] text-[#30363B] border border-[#E2DDD4] font-bold';
    }
  };

  const availableProjects = loadProjectsFromStorage();

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      
      {/* Top Controls Banner in Editorial White Card */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Scale className="w-5 h-5 text-[#263F50]" />
              <h1 className="font-editorial text-2xl font-bold text-[#263F50]">
                {t('compare.bannerTitle')}
              </h1>
            </div>
            <p className="text-xs text-[#687078] font-medium">
              {t('compare.bannerSubtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {comparisonResult && (
              <>
                <button
                  onClick={handleExportCsv}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#263F50] bg-[#F5F0E8] hover:bg-[#DCE5DE] border border-[#E2DDD4] rounded-xl transition"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#263F50]" />
                  <span>{t('compare.exportCsv')}</span>
                </button>

                <button
                  onClick={() => setIsSavingToWorkspace(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#263F50] bg-[#F5F0E8] hover:bg-[#DCE5DE] border border-[#E2DDD4] rounded-xl transition"
                >
                  {savedFeedback ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <FolderKanban className="w-3.5 h-3.5 text-[#B65F48]" />}
                  <span>{savedFeedback ? 'Saved to Project!' : 'Save to Workspace'}</span>
                </button>
              </>
            )}

            <button
              onClick={handleRunComparison}
              disabled={isLoading || selectedPapers.length < 2}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition ${
                isLoading || selectedPapers.length < 2
                  ? 'bg-[#E2DDD4] text-[#687078] cursor-not-allowed'
                  : 'bg-[#B65F48] hover:bg-[#9E523E] text-white active:scale-95'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? t('compare.reRun') : t('compare.runSynthesis')}</span>
            </button>
          </div>
        </div>

        {/* Paper Selector Chips */}
        <div className="pt-4 border-t border-[#E2DDD4]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#687078] block mb-2">
            {t('compare.selectPrompt')} ({selectedPapers.length} / {papers.length}):
          </span>
          <div className="flex flex-wrap gap-2">
            {papers.map(p => {
              const isSelected = selectedPaperIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => onTogglePaperSelection(p.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs transition border ${
                    isSelected
                      ? 'bg-[#263F50] text-white border-[#263F50] shadow-sm'
                      : 'bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4] hover:bg-[#DCE5DE]'
                  }`}
                >
                  {isSelected ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#DCE5DE]" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-[#687078]" />
                  )}
                  <span className="font-semibold max-w-[200px] truncate">{p.title}</span>
                  <span className={`text-[10px] font-mono ${isSelected ? 'text-[#DCE5DE]' : 'text-[#687078]'}`}>
                    ({p.year})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Save to Workspace Modal */}
      {isSavingToWorkspace && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setIsSavingToWorkspace(false)}
        >
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
              <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                Save Comparison to Workspace
              </h3>
              <button 
                onClick={() => setIsSavingToWorkspace(false)}
                className="p-1 rounded-lg text-[#687078] hover:text-[#263F50]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#687078]">
              Select which research workspace project you would like to pin this comparative evidence matrix to:
            </p>

            <div className="space-y-2">
              {availableProjects.map((proj) => (
                <label 
                  key={proj.id}
                  className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition ${
                    (targetProjectId || availableProjects[0]?.id) === proj.id
                      ? 'bg-[#263F50] text-white border-[#263F50]'
                      : 'bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4] hover:bg-[#DCE5DE]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="target_project"
                      checked={(targetProjectId || availableProjects[0]?.id) === proj.id}
                      onChange={() => setTargetProjectId(proj.id)}
                      className="accent-[#B65F48]"
                    />
                    <span className="text-xs font-bold">{proj.name}</span>
                  </div>
                  <span className="text-[10px] font-mono opacity-80">{proj.savedItems.length} items</span>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2DDD4]">
              <button
                onClick={() => setIsSavingToWorkspace(false)}
                className="px-4 py-2 text-xs font-semibold text-[#687078]"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveToProject}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] text-white hover:bg-[#9E523E]"
              >
                Confirm &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="bg-[#FFFFFF] border border-[#B65F48]/40 rounded-2xl p-4 text-xs text-[#B65F48] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-[#B65F48]" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading state skeleton */}
      {isLoading && (
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-12 text-center space-y-3">
          <div className="inline-flex p-3 rounded-2xl bg-[#DCE5DE] text-[#263F50] animate-spin">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-editorial text-lg font-bold text-[#263F50]">
              Cross-Analyzing Selected Publications...
            </h3>
            <p className="text-xs text-[#687078] max-w-md mx-auto">
              Extracting molecular mechanisms, evaluating positive/negative controls, detecting contradictions, and identifying unexplored research gaps.
            </p>
          </div>
        </div>
      )}

      {/* Comparison Results */}
      {!isLoading && comparisonResult && (
        <div className="space-y-6">
          
          {/* Executive Synthesis */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-2 text-[#263F50]">
              <Sparkles className="w-4 h-4 text-[#B65F48]" />
              <h2 className="text-xs font-bold uppercase tracking-wider">
                {comparisonResult.matrixTitle}
              </h2>
            </div>
            <p className="text-sm text-[#30363B] leading-relaxed font-serif italic bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4]">
              "{comparisonResult.executiveSynthesis}"
            </p>
          </div>

          {/* Matrix Comparison Table */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl overflow-hidden shadow-sm">
            <div className="p-4 bg-[#F5F0E8] border-b border-[#E2DDD4] flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-base font-bold text-[#263F50]">
                  Comparative Evidence Matrix
                </h3>
                <p className="text-[11px] text-[#687078]">
                  Structured multi-dimensional evaluation across research objectives, design, methods, controls, metrics, and limitations.
                </p>
              </div>
              <span className="text-xs text-[#687078] font-mono">
                {selectedPapers.length} Publications Cross-Tabulated
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2DDD4] bg-[#F5F0E8]/50">
                    <th className="py-3.5 px-4 font-bold text-[#687078] uppercase text-[10px] tracking-wider w-60 shrink-0">
                      Evaluation Dimension
                    </th>
                    {selectedPapers.map(paper => (
                      <th key={paper.id} className="py-3.5 px-4 font-bold text-[#263F50] border-l border-[#E2DDD4] min-w-[260px]">
                        <div className="line-clamp-2 text-xs font-bold text-[#263F50] mb-0.5">
                          {paper.title}
                        </div>
                        <div className="text-[10px] font-mono text-[#687078] font-normal">
                          {paper.authors[0]} et al. • {paper.year} • {paper.journal}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E2DDD4]">
                  {comparisonResult.comparisonAxes.map((axis, idx) => (
                    <tr key={idx} className="hover:bg-[#F5F0E8]/40 transition">
                      <td className="py-4 px-4 font-bold text-[#263F50] bg-[#F5F0E8]/30 align-top">
                        <div className="font-bold text-[#263F50] mb-0.5">{axis.axisName}</div>
                        <div className="text-[10px] text-[#687078] font-normal leading-snug">{axis.description}</div>
                      </td>

                      {selectedPapers.map(paper => (
                        <td key={paper.id} className="py-4 px-4 text-[#30363B] border-l border-[#E2DDD4] align-top leading-relaxed">
                          {axis.values[paper.id] || (
                            <span className="text-[#687078] italic">Not reported in manuscript</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Divergences & Consensus Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Scientific Divergences / Tensions */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-[#B65F48]">
                <AlertCircle className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  {t('compare.divergencesTitle')}
                </h3>
              </div>
              <div className="space-y-3">
                {comparisonResult.divergences.map((div, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4]">
                    <h4 className="text-xs font-bold text-[#263F50] mb-1">{div.topic}</h4>
                    <p className="text-xs text-[#687078] leading-relaxed">{div.details}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Scientific Consensus */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-[#263F50]">
                <CheckCircle2 className="w-4 h-4 text-[#263F50]" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  {t('compare.consensusTitle')}
                </h3>
              </div>
              <div className="space-y-2.5">
                {comparisonResult.consensusFindings.map((point, i) => (
                  <div key={i} className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] text-xs text-[#30363B] leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#263F50] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* FEATURE 2: CONTRADICTION FINDER & METHODOLOGICAL TENSIONS */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
              <div className="flex items-center gap-2 text-[#B65F48]">
                <Flame className="w-5 h-5 text-[#B65F48]" />
                <div>
                  <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                    Scientific Contradictions &amp; Methodological Tensions
                  </h3>
                  <p className="text-xs text-[#687078]">
                    Opposing empirical claims and methodological divergences grounded in verbatim manuscript passages.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono text-[#687078]">
                {comparisonResult.contradictions?.length || 0} Identified
              </span>
            </div>

            {comparisonResult.contradictions && comparisonResult.contradictions.length > 0 ? (
              <div className="space-y-4">
                {comparisonResult.contradictions.map((contra) => (
                  <div 
                    key={contra.id}
                    className="p-5 rounded-2xl bg-[#F5F0E8]/50 border border-[#E2DDD4] space-y-4 hover:border-[#B65F48]/40 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#263F50]">
                        {contra.topic}
                      </h4>
                      <span className={`text-[10px] px-2.5 py-1 rounded-md uppercase tracking-wider ${getTensionBadgeColor(contra.tensionType)}`}>
                        {contra.tensionType}
                      </span>
                    </div>

                    {/* Side-by-Side Claim Passages */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Study A */}
                      <div className="p-3.5 rounded-xl bg-white border border-[#E2DDD4] space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#B65F48] block">
                          Study A: {contra.claimPaperA.paperTitle}
                        </span>
                        <p className="text-xs font-bold text-[#263F50]">
                          "{contra.claimPaperA.statement}"
                        </p>
                        {contra.claimPaperA.quote && (
                          <div className="p-2.5 rounded-lg bg-[#F5F0E8] border border-[#E2DDD4] text-[11px] text-[#30363B] font-serif italic">
                            "{contra.claimPaperA.quote}"
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-1 text-[10px] text-[#687078]">
                          <span className="font-mono">Anchor: {contra.claimPaperA.sectionAnchor}</span>
                          <button
                            onClick={() => openPassageInspection(contra.claimPaperA.paperTitle, contra.claimPaperA.sectionAnchor, contra.claimPaperA.quote)}
                            className="text-[#263F50] hover:text-[#B65F48] font-bold flex items-center gap-1 transition"
                          >
                            <span>Inspect Passage</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Study B */}
                      <div className="p-3.5 rounded-xl bg-white border border-[#E2DDD4] space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#263F50] block">
                          Study B: {contra.claimPaperB.paperTitle}
                        </span>
                        <p className="text-xs font-bold text-[#263F50]">
                          "{contra.claimPaperB.statement}"
                        </p>
                        {contra.claimPaperB.quote && (
                          <div className="p-2.5 rounded-lg bg-[#F5F0E8] border border-[#E2DDD4] text-[11px] text-[#30363B] font-serif italic">
                            "{contra.claimPaperB.quote}"
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-1 text-[10px] text-[#687078]">
                          <span className="font-mono">Anchor: {contra.claimPaperB.sectionAnchor}</span>
                          <button
                            onClick={() => openPassageInspection(contra.claimPaperB.paperTitle, contra.claimPaperB.sectionAnchor, contra.claimPaperB.quote)}
                            className="text-[#263F50] hover:text-[#B65F48] font-bold flex items-center gap-1 transition"
                          >
                            <span>Inspect Passage</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Likely Root Cause Explanation */}
                    <div className="p-3.5 rounded-xl bg-[#DCE5DE]/40 border border-[#E2DDD4] text-xs">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#263F50] block mb-1">
                        Scientific Explanation of Divergence:
                      </span>
                      <p className="text-[#30363B] leading-relaxed">
                        {contra.likelyRootCause}
                      </p>
                    </div>

                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-[#F5F0E8]/30 border border-dashed border-[#E2DDD4] text-center text-xs text-[#687078]">
                The uploaded papers do not contain sufficient comparative data to establish direct empirical contradictions for this specific comparison.
              </div>
            )}
          </div>

          {/* FEATURE 2: RESEARCH GAPS & UNEXPLORED QUESTIONS FINDER */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
              <div className="flex items-center gap-2 text-[#263F50]">
                <Lightbulb className="w-5 h-5 text-[#B65F48]" />
                <div>
                  <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                    Potential Research Gaps &amp; Opportunities
                  </h3>
                  <p className="text-xs text-[#687078]">
                    Unexplored biological questions, missing in vivo benchmarks, and actionable experimental directions.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono text-[#687078]">
                {comparisonResult.researchGaps?.length || 0} Opportunities Flagged
              </span>
            </div>

            {comparisonResult.researchGaps && comparisonResult.researchGaps.length > 0 ? (
              <div className="space-y-4">
                {comparisonResult.researchGaps.map((gap) => (
                  <div 
                    key={gap.id}
                    className="p-5 rounded-2xl bg-[#F5F0E8]/50 border border-[#E2DDD4] space-y-3 hover:border-[#263F50]/40 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#263F50]">
                        {gap.gapTitle}
                      </h4>
                      <span className={`text-[10px] px-2.5 py-1 rounded-md uppercase tracking-wider ${getOpportunityBadgeColor(gap.opportunityType)}`}>
                        {gap.opportunityType}
                      </span>
                    </div>

                    <p className="text-xs text-[#30363B] leading-relaxed">
                      {gap.description}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      <div className="p-3 rounded-xl bg-white border border-[#E2DDD4] text-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#B65F48] block mb-1">
                          Unaddressed Biological Question:
                        </span>
                        <p className="text-[#30363B] font-medium leading-relaxed">
                          {gap.unaddressedBiologicalQuestion}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-white border border-[#E2DDD4] text-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#263F50] block mb-1">
                          Suggested Experimental Protocol:
                        </span>
                        <p className="text-[#30363B] leading-relaxed font-mono text-[11px]">
                          {gap.suggestedExperimentalApproach}
                        </p>
                      </div>
                    </div>

                    {/* Supporting Citations */}
                    {gap.supportingCitations && gap.supportingCitations.length > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-[#E2DDD4] space-y-1.5 text-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block">
                          Supporting Citation Evidence:
                        </span>
                        {gap.supportingCitations.map((cite, ci) => (
                          <div key={ci} className="flex items-start justify-between gap-2 text-[11px]">
                            <div className="font-serif italic text-[#30363B]">
                              "{cite.quote}" — <span className="font-sans font-semibold text-[#263F50]">{cite.paperTitle}</span> ({cite.sectionAnchor})
                            </div>
                            <button
                              onClick={() => openPassageInspection(cite.paperTitle, cite.sectionAnchor, cite.quote)}
                              className="text-[#263F50] hover:text-[#B65F48] shrink-0 font-bold"
                            >
                              Inspect
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Mandatory Disclaimer */}
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[#DCE5DE]/40 border border-[#E2DDD4] text-[11px] text-[#263F50]">
                      <Info className="w-3.5 h-3.5 shrink-0 text-[#B65F48]" />
                      <span className="font-semibold italic">
                        {gap.opportunityDisclaimer || 'Potential research opportunity / hypothesis, not a proven empirical discovery.'}
                      </span>
                    </div>

                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-[#F5F0E8]/30 border border-dashed border-[#E2DDD4] text-center text-xs text-[#687078]">
                The uploaded papers do not contain sufficient comparative breadth to identify unexplored research gaps.
              </div>
            )}
          </div>

          {/* Actionable Benchmarking Verdict */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
            <h3 className="font-editorial text-lg font-bold text-[#263F50] mb-2 flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-[#B65F48]" />
              <span>{t('compare.verdictTitle')}</span>
            </h3>
            <p className="text-xs sm:text-sm text-[#30363B] leading-relaxed font-serif italic bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4]">
              "{comparisonResult.benchmarkingVerdict}"
            </p>
          </div>

        </div>
      )}

      {/* Source Passage Inspection Modal */}
      {activePassage && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm overflow-y-auto"
          onClick={(e) => e.target === e.currentTarget && setActivePassage(null)}
        >
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 my-auto">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E2DDD4]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                  Manuscript Passage Inspection
                </span>
                <h3 className="text-sm font-bold text-[#263F50]">
                  {activePassage.paperTitle}
                </h3>
                <span className="text-xs font-mono text-[#B65F48] mt-0.5 block">
                  Anchor: {activePassage.sectionAnchor}
                </span>
              </div>
              <button 
                onClick={() => setActivePassage(null)}
                className="p-1 rounded-lg text-[#687078] hover:text-[#263F50]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Verbatim Quote */}
            <div className="bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                Verbatim Cited Quote
              </span>
              <p className="text-xs text-[#30363B] font-serif italic leading-relaxed">
                "{activePassage.quote}"
              </p>
            </div>

            {/* Context Excerpt */}
            {activePassage.contextText && (
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block">
                  Surrounding Manuscript Context
                </span>
                <div className="p-3.5 rounded-xl bg-white border border-[#E2DDD4] text-xs text-[#687078] leading-relaxed max-h-40 overflow-y-auto font-mono text-[11px]">
                  ...{activePassage.contextText}...
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-[#E2DDD4]">
              <button
                onClick={() => setActivePassage(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#263F50] text-white hover:bg-[#1C2E3B]"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
