import React, { useState, useEffect } from 'react';
import { 
  Network, 
  Search, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  HelpCircle, 
  FileText, 
  ExternalLink, 
  Info, 
  Quote, 
  Layers, 
  ListFilter, 
  LayoutGrid, 
  X,
  ArrowRight,
  ShieldAlert,
  Bot,
  FolderKanban,
  Check
} from 'lucide-react';
import { ResearchPaper, EvidenceItem, EvidenceSupportLevel, NavigationSection } from '../types';
import { queryEvidenceApi } from '../services/apiService';
import { loadProjectsFromStorage, addItemToProject } from '../services/workspaceService';
import { useI18n } from '../i18n/I18nContext';

interface EvidenceMapViewProps {
  papers: ResearchPaper[];
  activePaper: ResearchPaper | null;
  onSelectPaper: (paper: ResearchPaper) => void;
  onNavigate: (section: NavigationSection) => void;
}

export const EvidenceMapView: React.FC<EvidenceMapViewProps> = ({
  papers,
  activePaper,
  onSelectPaper,
  onNavigate,
}) => {
  const { t, currentLanguage } = useI18n();
  const currentFocusPaper = activePaper || papers[0] || null;

  const [question, setQuestion] = useState(() => {
    if (!currentFocusPaper) return 'What are the verified empirical findings and claims in this paper?';
    return `What are the verified empirical findings and claims in "${currentFocusPaper.title.slice(0, 42)}..."?`;
  });
  const [searchScope, setSearchScope] = useState<'all' | 'active'>('all');
  const [viewMode, setViewMode] = useState<'graph' | 'table'>('graph');
  const [supportFilter, setSupportFilter] = useState<'all' | EvidenceSupportLevel>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceItem | null>(null);

  // Workspace saving state
  const [isSavingToWorkspace, setIsSavingToWorkspace] = useState(false);
  const [targetProjectId, setTargetProjectId] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (!selectedEvidence) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedEvidence(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedEvidence]);

  // Helper to extract evidence items from a paper's analysis
  const getEvidenceItemsFromPaper = (paper: ResearchPaper | null): EvidenceItem[] => {
    if (!paper?.analysis) return [];
    const items: EvidenceItem[] = [];

    (paper.analysis.claimsVerification || []).forEach((c, idx) => {
      let level: EvidenceSupportLevel = 'partially_supported';
      if (c.confidenceRating === 'High Confidence') level = 'directly_supported';
      else if (c.confidenceRating === 'Contradicted / Unsupported') level = 'contradicted_or_unsupported';
      else if (c.confidenceRating === 'Speculative / Needs Replication') level = 'ai_interpretation';

      items.push({
        id: c.id || `ev-${paper.id}-claim-${idx}`,
        claim: c.claimText,
        paperId: paper.id,
        paperTitle: paper.title,
        supportingQuote: c.supportingQuote || 'Passage text not explicitly quoted in manuscript.',
        pageOrSection: c.sectionLocation || 'Results / Methods Section',
        supportLevel: level,
        limitationsOrUncertainty: c.potentialCaveats || (c.confidenceScore ? `Audited confidence: ${c.confidenceScore}%` : 'Bounded by manuscript context.'),
        isAiDerivedInterpretation: c.confidenceRating === 'Speculative / Needs Replication',
      });
    });

    (paper.analysis.keyFindings || []).forEach((f, idx) => {
      items.push({
        id: `ev-${paper.id}-finding-${idx}`,
        claim: f.claim,
        paperId: paper.id,
        paperTitle: paper.title,
        supportingQuote: f.supportingQuote || (f.quantitativeMetrics ? `Reported metric: ${f.quantitativeMetrics}` : 'Reported empirical finding.'),
        pageOrSection: f.sectionAnchor || 'Results Section',
        supportLevel: f.evidenceStrength === 'Strong' ? 'directly_supported' : 'partially_supported',
        limitationsOrUncertainty: f.quantitativeMetrics ? `Reported metric: ${f.quantitativeMetrics}` : 'Subject to reported experimental parameters.',
        isAiDerivedInterpretation: false,
      });
    });

    return items;
  };

  const [synthesizedAnswer, setSynthesizedAnswer] = useState<string>(() => {
    return currentFocusPaper?.analysis?.executiveSummary?.primaryBreakthrough ||
      currentFocusPaper?.analysis?.executiveSummary?.problemStatement ||
      currentFocusPaper?.abstract ||
      'No empirical summary loaded.';
  });

  const [evidenceItems, setEvidenceItems] = useState<EvidenceItem[]>(() => {
    return getEvidenceItemsFromPaper(currentFocusPaper);
  });

  // Dynamically refresh evidence items and question whenever the active paper changes
  useEffect(() => {
    if (!currentFocusPaper) {
      setEvidenceItems([]);
      setSynthesizedAnswer('No research papers loaded in library.');
      setSelectedEvidence(null);
      return;
    }

    const items = getEvidenceItemsFromPaper(currentFocusPaper);
    setEvidenceItems(items);
    setSelectedEvidence(null);

    if (currentFocusPaper.analysis) {
      setQuestion(`What are the verified empirical findings and claims in "${currentFocusPaper.title.slice(0, 42)}..."?`);
      setSynthesizedAnswer(
        currentFocusPaper.analysis.executiveSummary?.primaryBreakthrough ||
        currentFocusPaper.analysis.executiveSummary?.problemStatement ||
        currentFocusPaper.abstract ||
        'Empirical findings and claims verified directly against the published manuscript text.'
      );
    } else {
      setQuestion(`What empirical claims are reported in "${currentFocusPaper.title.slice(0, 42)}..."?`);
      setSynthesizedAnswer(currentFocusPaper.abstract || 'Analysis is pending or manuscript abstract was loaded.');
    }
  }, [currentFocusPaper?.id]);

  const presetQuestions = [
    currentFocusPaper ? `What are the core findings in "${currentFocusPaper.title.slice(0, 36)}..."?` : 'What are the core empirical findings in this paper?',
    'What model organisms, target biomolecules, and host cell lines were evaluated?',
    'What negative and positive controls were reported in the experimental methodology?',
    'What primary breakthrough was demonstrated with reported quantitative metrics?'
  ];

  const handleRunQuery = async (customQ?: string) => {
    const qToRun = customQ || question;
    if (!qToRun.trim()) return;

    setIsLoading(true);
    setSelectedEvidence(null);
    if (customQ) setQuestion(customQ);

    try {
      const targetPapers = searchScope === 'active' && activePaper 
        ? [activePaper] 
        : papers;

      const payload = targetPapers.map(p => ({
        id: p.id,
        title: p.title,
        text: p.fullText || p.abstract
      }));

      const res = await queryEvidenceApi({
        question: qToRun,
        papers: payload,
        language: currentLanguage.code,
      });

      setSynthesizedAnswer(res.synthesizedAnswer);
      if (res.evidenceItems && res.evidenceItems.length > 0) {
        setEvidenceItems(res.evidenceItems);
      }
    } catch (err: any) {
      console.warn('Evidence query note:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredEvidence = evidenceItems.filter(item => {
    if (supportFilter === 'all') return true;
    return item.supportLevel === supportFilter;
  });

  const getSupportBadge = (level: EvidenceSupportLevel) => {
    switch (level) {
      case 'directly_supported':
        return {
          label: t('scientific.directlySupported'),
          badge: 'bg-[#263F50] text-[#FFFFFF]',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#DCE5DE]" />
        };
      case 'partially_supported':
        return {
          label: t('scientific.partiallySupported'),
          badge: 'bg-[#B65F48] text-white',
          icon: <AlertTriangle className="w-3.5 h-3.5" />
        };
      case 'ai_interpretation':
        return {
          label: t('evidence.filterAi'),
          badge: 'bg-[#DCE5DE] text-[#263F50] font-bold border border-[#E2DDD4]',
          icon: <Bot className="w-3.5 h-3.5 text-[#263F50]" />
        };
      case 'contradicted_or_unsupported':
        return {
          label: 'Contradicted / Unsupported',
          badge: 'bg-[#B65F48] text-white font-bold',
          icon: <ShieldAlert className="w-3.5 h-3.5" />
        };
      case 'unverified':
      default:
        return {
          label: t('scientific.notSupported'),
          badge: 'bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4]',
          icon: <HelpCircle className="w-3.5 h-3.5 text-[#687078]" />
        };
    }
  };

  const handleSaveQueryToWorkspace = () => {
    const projects = loadProjectsFromStorage();
    const projId = targetProjectId || projects[0]?.id;
    if (!projId) return;

    addItemToProject(projId, {
      type: 'evidence_query',
      title: `Evidence Map: "${question.slice(0, 36)}..."`,
      data: {
        query: question,
        synthesizedAnswer,
        groundedCount: evidenceItems.length,
      },
      notes: `Extracted ${evidenceItems.length} grounded passage nodes.`,
    });

    setIsSavingToWorkspace(false);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  if (papers.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-10 shadow-sm">
          <Network className="w-12 h-12 text-[#687078] mx-auto mb-4" />
          <h2 className="font-editorial text-2xl font-bold text-[#263F50] mb-2">
            No Research Papers Loaded
          </h2>
          <p className="text-xs text-[#687078] mb-6">
            Upload a research PDF or import a manuscript to map empirical scientific claims to supporting passages.
          </p>
          <button
            onClick={() => onNavigate('overview')}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#B65F48] text-white hover:bg-[#9E523E] transition shadow-sm"
          >
            Go to Overview
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      
      {/* Evidence Query Input Card */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <Network className="w-5 h-5 text-[#B65F48]" />
          <h1 className="font-editorial text-2xl font-bold text-[#263F50]">
            {t('evidence.bannerTitle')}
          </h1>
        </div>
        <p className="text-xs text-[#687078] font-medium mb-4">
          {t('evidence.bannerSubtitle')}
        </p>

        {/* Input Form */}
        <div className="bg-[#F5F0E8] rounded-2xl p-3 border border-[#E2DDD4] focus-within:border-[#B65F48] transition mb-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRunQuery()}
              placeholder={t('evidence.inputPlaceholder')}
              className="flex-1 bg-transparent text-xs sm:text-sm text-[#30363B] placeholder-[#687078] focus:outline-none font-medium px-2"
            />
            <div className="flex items-center gap-2">
              <select
                value={searchScope}
                onChange={(e) => setSearchScope(e.target.value as any)}
                className="bg-[#FFFFFF] border border-[#E2DDD4] text-xs text-[#263F50] rounded-xl px-2.5 py-1.5 focus:outline-none"
              >
                <option value="all">All Library Papers ({papers.length})</option>
                {activePaper && <option value="active">Active Paper Only</option>}
              </select>

              <button
                onClick={() => handleRunQuery()}
                disabled={isLoading || !question.trim()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white shadow-sm transition active:scale-95 disabled:opacity-50"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>{isLoading ? t('evidence.analyzing') : t('evidence.queryButton')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Preset Question Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-[#687078] mr-1">Pre-tested inquiries:</span>
          {presetQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleRunQuery(q)}
              className="text-[11px] text-[#30363B] hover:text-[#B65F48] bg-[#F5F0E8] hover:bg-[#DCE5DE]/50 px-2.5 py-1 rounded-lg border border-[#E2DDD4] transition text-left truncate max-w-xs"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Synthesized Answer Box */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2 pb-2 border-b border-[#E2DDD4]">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-[#263F50]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#263F50]">
              {t('evidence.answerTitle')}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#687078] font-mono">
              Grounding: {evidenceItems.length} Passages Extracted
            </span>
            <button
              onClick={() => setIsSavingToWorkspace(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
            >
              {savedFeedback ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <FolderKanban className="w-3.5 h-3.5 text-[#B65F48]" />}
              <span>{savedFeedback ? 'Saved!' : 'Save to Workspace'}</span>
            </button>
          </div>
        </div>

        <p className="text-sm text-[#30363B] leading-relaxed font-serif italic mb-4">
          "{synthesizedAnswer}"
        </p>

        {/* Evidence Integrity Notice */}
        <div className="flex items-start gap-2 bg-[#DCE5DE]/50 border border-[#E2DDD4] p-3 rounded-xl text-xs text-[#263F50]">
          <Info className="w-4 h-4 text-[#263F50] shrink-0 mt-0.5" />
          <p className="text-[11px] leading-relaxed">
            {t('evidence.uncertainty')}
          </p>
        </div>
      </div>

      {/* View Mode & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 bg-[#FFFFFF] p-1 rounded-xl border border-[#E2DDD4] text-xs">
          <button
            onClick={() => setViewMode('graph')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
              viewMode === 'graph'
                ? 'bg-[#263F50] text-white'
                : 'text-[#687078] hover:text-[#263F50]'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>{t('evidence.modeGraph')}</span>
          </button>

          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
              viewMode === 'table'
                ? 'bg-[#263F50] text-white'
                : 'text-[#687078] hover:text-[#263F50]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t('evidence.modeTable')}</span>
          </button>
        </div>

        {/* Support Level Filter */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          <span className="text-[11px] font-bold text-[#687078]">{t('common.filter')}:</span>
          {[
            { id: 'all', label: t('evidence.filterAll') },
            { id: 'directly_supported', label: t('evidence.filterDirect') },
            { id: 'partially_supported', label: t('evidence.filterPartial') },
            { id: 'ai_interpretation', label: t('evidence.filterAi') },
            { id: 'contradicted_or_unsupported', label: 'Contradicted / Unsupported' },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setSupportFilter(f.id as any)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                supportFilter === f.id
                  ? 'bg-[#263F50] text-white border-[#263F50]'
                  : 'bg-[#FFFFFF] text-[#687078] border-[#E2DDD4] hover:text-[#263F50]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main View: Interactive Graph or Table */}
      {viewMode === 'graph' ? (
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm relative overflow-hidden">
          
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-editorial text-lg font-bold text-[#263F50]">
              Interactive Grounded Evidence Network
            </h3>
            <span className="text-xs text-[#687078]">
              Click on any claim or paper node to inspect verbatim evidence
            </span>
          </div>

          {/* Connected SVG Graph Canvas */}
          <div className="relative min-h-[480px] bg-[#F5F0E8]/50 rounded-2xl border border-[#E2DDD4] p-6 flex flex-col justify-between">
            
            {/* Top Root Node: Query */}
            <div className="flex justify-center mb-6">
              <div className="bg-[#263F50] text-white px-5 py-3 rounded-2xl shadow-md max-w-lg text-center border border-[#1A2C38]">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#DCE5DE] block mb-1">
                  Central Question
                </span>
                <p className="text-xs font-bold leading-snug">
                  "{question}"
                </p>
              </div>
            </div>

            {/* Connecting Lines Graphic / Cards */}
            {filteredEvidence.length === 0 ? (
              <div className="text-center py-16 px-6 bg-[#FFFFFF] rounded-2xl border border-dashed border-[#E2DDD4]">
                <HelpCircle className="w-10 h-10 text-[#687078] mx-auto mb-3 opacity-60" />
                <h4 className="text-sm font-bold text-[#263F50] mb-1">
                  {supportFilter !== 'all' ? 'No Passages Match the Filter' : 'No Evidence Extracted Yet'}
                </h4>
                <p className="text-xs text-[#687078] max-w-md mx-auto mb-4 leading-relaxed">
                  {supportFilter !== 'all'
                    ? `No scientific claims in "${activePaper?.title || 'the selected publication'}" were classified with support level "${supportFilter}".`
                    : `No claim-to-evidence links have been verified for this publication. Enter a question above or click one of the suggested inquiries to trace supporting passages.`}
                </p>
                {supportFilter !== 'all' && (
                  <button
                    onClick={() => setSupportFilter('all')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#263F50] text-white hover:bg-[#1C2E3B] transition"
                  >
                    Reset Support Filter
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredEvidence.map((item, idx) => {
                  const isSelected = selectedEvidence?.id === item.id;
                  const badgeInfo = getSupportBadge(item.supportLevel);

                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedEvidence(item)}
                      className={`bg-[#FFFFFF] border rounded-2xl p-4 transition-all cursor-pointer shadow-sm relative flex flex-col justify-between hover:shadow-md ${
                        isSelected
                          ? 'border-[#B65F48] ring-2 ring-[#B65F48]/20 bg-[#FFFFFF]'
                          : 'border-[#E2DDD4] hover:border-[#263F50]/50'
                      }`}
                    >
                      <div>
                        {/* Top status bar */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${badgeInfo.badge}`}>
                            {badgeInfo.icon}
                            <span>{badgeInfo.label}</span>
                          </span>
                          <span className="text-[10px] font-mono text-[#687078]">
                            Node #{idx + 1}
                          </span>
                        </div>

                        {/* Claim statement */}
                        <h4 className="text-xs font-bold text-[#263F50] mb-2 leading-snug">
                          {item.claim}
                        </h4>

                        {/* Grounded excerpt preview */}
                        <p className="text-[11px] text-[#30363B] font-serif italic line-clamp-3 bg-[#F5F0E8] p-2.5 rounded-xl border border-[#E2DDD4]/60 mb-2">
                          "{item.supportingQuote}"
                        </p>
                      </div>

                      {/* Paper source attribution */}
                      <div className="pt-2 border-t border-[#E2DDD4] mt-1 flex items-center justify-between text-[11px]">
                        <span className="text-[#687078] truncate max-w-[180px] font-medium">
                          {item.paperTitle}
                        </span>
                        <span className="text-[#B65F48] font-bold flex items-center gap-0.5 shrink-0">
                          Inspect <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>

          {/* Graph Legend */}
          <div className="mt-4 pt-3 border-t border-[#E2DDD4] flex flex-wrap items-center justify-between gap-3 text-xs text-[#687078]">
            <div className="flex items-center gap-4">
              <span className="font-bold text-[#263F50]">Node Legend:</span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#263F50]" /> Directly Supported
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#B65F48]" /> Partially Supported
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DCE5DE] border border-[#263F50]" /> AI Interpretation
              </span>
            </div>
            <span className="text-[11px]">Click nodes to review source text</span>
          </div>

        </div>
      ) : (
        /* Structured Table / List View */
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl overflow-hidden shadow-sm">
          <div className="p-4 bg-[#F5F0E8] border-b border-[#E2DDD4] flex items-center justify-between">
            <h3 className="font-editorial text-base font-bold text-[#263F50]">
              Extracted Grounded Evidence Table ({filteredEvidence.length})
            </h3>
            <span className="text-xs text-[#687078]">
              Tabulated by claim, source, anchor, and limitations
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2DDD4] bg-[#F5F0E8]/50 text-[#687078] uppercase text-[10px] font-bold tracking-wider">
                  <th className="py-3 px-4 w-44">Support Level</th>
                  <th className="py-3 px-4 w-64">Claim / Proposition</th>
                  <th className="py-3 px-4 min-w-[280px]">Verbatim Source Excerpt</th>
                  <th className="py-3 px-4 w-48">Paper & Section Anchor</th>
                  <th className="py-3 px-4 min-w-[200px]">Limitations / Uncertainty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD4]">
                {filteredEvidence.map((item) => {
                  const badgeInfo = getSupportBadge(item.supportLevel);
                  return (
                    <tr 
                      key={item.id}
                      onClick={() => setSelectedEvidence(item)}
                      className="hover:bg-[#F5F0E8]/50 transition cursor-pointer"
                    >
                      <td className="py-3.5 px-4 align-top">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${badgeInfo.badge}`}>
                          {badgeInfo.icon}
                          <span>{badgeInfo.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-[#263F50] align-top">
                        {item.claim}
                      </td>

                      <td className="py-3.5 px-4 font-serif italic text-[#30363B] leading-relaxed align-top">
                        "{item.supportingQuote}"
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        <div className="font-bold text-[#263F50] line-clamp-1">{item.paperTitle}</div>
                        <div className="text-[10px] font-mono text-[#687078] mt-0.5">{item.pageOrSection}</div>
                      </td>

                      <td className="py-3.5 px-4 text-[#687078] text-[11px] align-top">
                        {item.limitationsOrUncertainty || 'Standard biological model bounds.'}
                      </td>
                    </tr>
                  );
                })}
                {filteredEvidence.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-xs text-[#687078] bg-[#F5F0E8]/40">
                      <HelpCircle className="w-8 h-8 text-[#687078] mx-auto mb-2 opacity-50" />
                      <p className="font-semibold text-[#263F50] mb-1">No evidence items match the selected filter</p>
                      <p className="text-[11px] text-[#687078]">Try selecting "All Evidence Levels" or submit a new inquiry above.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Selected Evidence Detail Drawer / Modal */}
      {selectedEvidence && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedEvidence(null);
          }}
        >
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto my-auto">
            
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E2DDD4]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                  Evidence Node Inspection
                </span>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${getSupportBadge(selectedEvidence.supportLevel).badge}`}>
                  {getSupportBadge(selectedEvidence.supportLevel).icon}
                  <span>{getSupportBadge(selectedEvidence.supportLevel).label}</span>
                </span>
              </div>
              <button
                onClick={() => setSelectedEvidence(null)}
                className="p-1 rounded-lg text-[#687078] hover:text-[#263F50] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Claim */}
            <div>
              <span className="text-[10px] uppercase font-bold text-[#687078] block mb-1">
                Factual Claim
              </span>
              <p className="text-sm font-bold text-[#263F50] leading-snug">
                "{selectedEvidence.claim}"
              </p>
            </div>

            {/* Verbatim Supporting Quote */}
            <div className="bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4]">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#B65F48] mb-1.5 font-bold">
                <span>Verbatim Source Quotation</span>
                <span className="text-[#687078]">{selectedEvidence.pageOrSection}</span>
              </div>
              <p className="text-xs text-[#30363B] font-serif italic leading-relaxed">
                "{selectedEvidence.supportingQuote}"
              </p>
            </div>

            {/* Limitations Callout */}
            {selectedEvidence.limitationsOrUncertainty && (
              <div className="bg-[#DCE5DE]/40 p-3.5 rounded-xl border border-[#E2DDD4] text-xs">
                <div className="flex items-center gap-1.5 text-[#B65F48] font-bold text-[11px] mb-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Reported Limitations & Uncertainties</span>
                </div>
                <p className="text-[#30363B] leading-relaxed">
                  {selectedEvidence.limitationsOrUncertainty}
                </p>
              </div>
            )}

            {/* Source Paper Link */}
            <div className="pt-2 border-t border-[#E2DDD4] flex items-center justify-between">
              <span className="text-xs text-[#687078] font-medium truncate max-w-xs">
                Source: {selectedEvidence.paperTitle}
              </span>
              <button
                onClick={() => {
                  const found = papers.find(p => p.id === selectedEvidence.paperId);
                  if (found) {
                    onSelectPaper(found);
                    setSelectedEvidence(null);
                    onNavigate('paper-analysis');
                  }
                }}
                className="text-xs font-bold text-[#263F50] hover:text-[#B65F48] flex items-center gap-1 transition"
              >
                <span>Open in Paper Analysis</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Save to Workspace Modal */}
      {isSavingToWorkspace && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setIsSavingToWorkspace(false)}
        >
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
              <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                Save Evidence Map to Project
              </h3>
              <button 
                onClick={() => setIsSavingToWorkspace(false)}
                className="p-1 rounded-lg text-[#687078] hover:text-[#263F50]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#687078]">
              Select which research workspace project you would like to pin this evidence inquiry and its grounded nodes to:
            </p>

            <div className="space-y-2">
              {loadProjectsFromStorage().map((proj) => (
                <label 
                  key={proj.id}
                  className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition ${
                    (targetProjectId || loadProjectsFromStorage()[0]?.id) === proj.id
                      ? 'bg-[#263F50] text-white border-[#263F50]'
                      : 'bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4] hover:bg-[#DCE5DE]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="target_evidence_proj"
                      checked={(targetProjectId || loadProjectsFromStorage()[0]?.id) === proj.id}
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
                onClick={handleSaveQueryToWorkspace}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] text-white hover:bg-[#9E523E]"
              >
                Confirm &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
