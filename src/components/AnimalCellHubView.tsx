import React, { useState } from 'react';
import { 
  Sparkles, 
  Search, 
  Layers, 
  ArrowRight, 
  Scale, 
  Lightbulb, 
  Video, 
  ExternalLink, 
  Check, 
  Copy, 
  Plus, 
  FileText, 
  AlertCircle, 
  Microscope, 
  Filter, 
  Download, 
  Bookmark, 
  RefreshCw,
  FolderPlus,
  Compass,
  Building2,
  Calendar,
  UserCheck,
  CheckCircle2,
  Share2
} from 'lucide-react';
import { ResearchPaper, NavigationSection, ResearchProject } from '../types';
import { useI18n } from '../i18n/I18nContext';
import { 
  loadProjectsFromStorage, 
  addItemToProject, 
  saveProjectsToStorage 
} from '../services/workspaceService';

interface AnimalCellHubViewProps {
  papers: ResearchPaper[];
  onSelectPaper: (paper: ResearchPaper) => void;
  onNavigate: (section: NavigationSection) => void;
  onOpenPubMed: (presetQuery?: string) => void;
}

type HubTab = 'explorer' | 'comparison' | 'gaps' | 'webinar';

interface ResearchGapCard {
  id: string;
  gapTitle: string;
  opportunityType: string;
  unaddressedBiologicalQuestion: string;
  currentEvidenceState: string;
  evidenceTensionOrDeficit: string;
  suggestedExperimentalApproach: string;
  recommendedModelSystem?: string;
  opportunityDisclaimer: string;
  relevanceScore: number;
  webinarConnection?: string;
  supportingCitations: Array<{
    paperTitle: string;
    quote: string;
    sectionAnchor: string;
  }>;
}

export const AnimalCellHubView: React.FC<AnimalCellHubViewProps> = ({
  papers,
  onSelectPaper,
  onNavigate,
  onOpenPubMed,
}) => {
  const { t, currentLanguage } = useI18n();
  const [activeTab, setActiveTab] = useState<HubTab>('explorer');

  // Filter papers for Animal Cell Engineering
  const animalCellPapers = papers.filter(p => 
    p.topicField?.toLowerCase().includes('animal') ||
    p.topicField?.toLowerCase().includes('cell culture') ||
    p.topicField?.toLowerCase().includes('tissue engineering') ||
    p.topicField?.toLowerCase().includes('cell-based') ||
    p.topicField?.toLowerCase().includes('bioprocessing') ||
    p.topicField?.toLowerCase().includes('stem cell') ||
    p.id?.includes('cho') ||
    p.id?.includes('cart') ||
    p.id?.includes('3d') ||
    p.id?.includes('hipsc')
  );

  // Tab 1: Explorer State
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('all');
  const [explorerSearch, setExplorerSearch] = useState('');

  // Tab 2: Comparison State
  const [selectedForComparison, setSelectedForComparison] = useState<string[]>([
    'paper-cho-cell-engineering',
    'paper-cart-exhaustion-engineering',
    'paper-3d-bioprinted-scaffold',
    'paper-hipsc-differentiation'
  ]);

  // Tab 3: Research Gap Finder State
  const [isAnalyzingGaps, setIsAnalyzingGaps] = useState(false);
  const [gapResults, setGapResults] = useState<{
    executiveGapSynthesis: string;
    gaps: ResearchGapCard[];
  } | null>(null);
  const [gapFilterType, setGapFilterType] = useState<string>('all');

  // Tab 4: Webinar Workspace State
  const [savedNotification, setSavedNotification] = useState<string | null>(null);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [recordedQuestions, setRecordedQuestions] = useState<Array<{
    id: string;
    question: string;
    timestamp: string;
    linkedSession: string;
    status: 'Open' | 'Hypothesis Formulated' | 'Literature Review Started';
  }>>([
    {
      id: 'q-1',
      question: 'How can targeted epigenetic demethylation (dCas9-TET1) protect CMV promoters in CHO cells over 120 generations in continuous perfusion?',
      timestamp: '2026-10-18T11:15:00Z',
      linkedSession: 'Session 1: Mammalian Cell Factories (UCL × KAIST)',
      status: 'Hypothesis Formulated'
    },
    {
      id: 'q-2',
      question: 'What biochemical morphogen gradients (VEGF/Ang-1) can trigger true sub-20 µm capillary sprouting into GelMA without sacrificing construct burst pressure?',
      timestamp: '2026-10-18T14:40:00Z',
      linkedSession: 'Session 2: 3D Tissue Scaffolds (Science 2022 Discussion)',
      status: 'Open'
    },
    {
      id: 'q-3',
      question: 'Can continuous 1-Hz electrical field stimulation accelerate binucleation and T-tubule electrophysiology in stirred-tank hiPSC cardiomyocytes?',
      timestamp: '2026-10-18T16:20:00Z',
      linkedSession: 'Session 4: Scalable Stem Cell Bioprocessing Standards',
      status: 'Literature Review Started'
    }
  ]);

  // Filtered papers in Explorer
  const filteredExplorerPapers = animalCellPapers.filter(paper => {
    // Topic filtering
    if (selectedTopicFilter !== 'all') {
      const match = paper.topicField?.toLowerCase().includes(selectedTopicFilter.toLowerCase());
      if (!match) return false;
    }
    // Search filtering
    if (!explorerSearch.trim()) return true;
    const q = explorerSearch.toLowerCase();
    return (
      paper.title.toLowerCase().includes(q) ||
      paper.authors.some(a => a.toLowerCase().includes(q)) ||
      (paper.analysis?.metadata.cellLines || []).some(c => c.toLowerCase().includes(q)) ||
      (paper.analysis?.metadata.targetMolecules || []).some(m => m.toLowerCase().includes(q))
    );
  });

  // Toggle paper in comparison selection
  const handleToggleComparePaper = (id: string) => {
    setSelectedForComparison(prev => 
      prev.includes(id) 
        ? prev.length > 2 ? prev.filter(x => x !== id) : prev
        : prev.length < 4 ? [...prev, id] : [...prev.slice(1), id]
    );
  };

  // Run Gap Finder
  const handleRunGapFinder = async () => {
    setIsAnalyzingGaps(true);
    try {
      const targetPapers = papers.filter(p => selectedForComparison.includes(p.id));
      const res = await fetch('/api/research-gap-finder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          papers: targetPapers.length >= 2 ? targetPapers : animalCellPapers,
          focusTopic: 'Animal Cell Engineering, Bioprocessing & Tissue Regeneration',
          language: currentLanguage.code,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setGapResults({
          executiveGapSynthesis: data.executiveGapSynthesis,
          gaps: data.gaps || [],
        });
      }
    } catch (err) {
      console.warn('Failed to fetch research gaps:', err);
    } finally {
      setIsAnalyzingGaps(false);
    }
  };

  // Save Gap to Webinar Workspace
  const handleSaveGapToWorkspace = (gap: ResearchGapCard) => {
    const projects = loadProjectsFromStorage();
    let webinarProj = projects.find(p => p.id === 'project-animal-cell-webinar' || p.id.includes('webinar')) || projects[0];

    if (webinarProj) {
      const newItem = {
        type: 'research_brief' as const,
        title: `Research Question: ${gap.gapTitle}`,
        data: {
          gapTitle: gap.gapTitle,
          opportunityType: gap.opportunityType,
          unaddressedQuestion: gap.unaddressedBiologicalQuestion,
          suggestedApproach: gap.suggestedExperimentalApproach,
          citations: gap.supportingCitations
        },
        notes: `Saved from Animal Cell Engineering Research Hub (Grounded Gap Analysis).`
      };
      addItemToProject(webinarProj.id, newItem);
      setSavedNotification(`Saved "${gap.gapTitle.slice(0, 30)}..." to ${webinarProj.name}!`);
      setTimeout(() => setSavedNotification(null), 3500);
    }
  };

  // Add new research question
  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim()) return;

    const newQ = {
      id: `q-${Date.now()}`,
      question: newQuestionText.trim(),
      timestamp: new Date().toISOString(),
      linkedSession: 'General Animal Cell Engineering Inquiries',
      status: 'Open' as const
    };

    setRecordedQuestions(prev => [newQ, ...prev]);
    setNewQuestionText('');
    setSavedNotification('New research question added to webinar workspace!');
    setTimeout(() => setSavedNotification(null), 3000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      
      {/* Toast Notification */}
      {savedNotification && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#263F50] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-[#DCE5DE]/30 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-[#DCE5DE]" />
          <span className="text-xs font-semibold">{savedNotification}</span>
        </div>
      )}

      {/* Hero Header */}
      <div className="bg-gradient-to-br from-[#263F50] via-[#2F4F64] to-[#1E3342] text-white rounded-3xl p-6 sm:p-8 shadow-md border border-[#E2DDD4]/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-[#B65F48]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-24 -bottom-12 w-64 h-64 bg-[#345E53]/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold text-[#DCE5DE] mb-4 border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-[#B65F48]" />
            <span>Animal Cell Engineering Research Initiative</span>
          </div>

          <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-3">
            Animal Cell Engineering Research Hub
          </h1>

          <p className="text-xs sm:text-sm text-[#DCE5DE]/90 leading-relaxed mb-6 font-medium">
            A dedicated intelligence environment for animal cell culture, mammalian bioprocessing, tissue engineering, and cell therapies. Discover scientific publications, cross-audit wet-lab parameters, uncover grounded research gaps, and transform webinar insights into structured literature review projects.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10">
            <div className="bg-white/5 rounded-2xl p-3 backdrop-blur-xs">
              <span className="text-[10px] uppercase font-bold text-[#DCE5DE]/70 block tracking-wider">Benchmark Papers</span>
              <span className="text-xl font-bold text-white font-mono mt-0.5 block">{animalCellPapers.length}</span>
              <span className="text-[10px] text-[#DCE5DE]/60">Wet-Lab Grounded</span>
            </div>
            <div className="bg-white/5 rounded-2xl p-3 backdrop-blur-xs">
              <span className="text-[10px] uppercase font-bold text-[#DCE5DE]/70 block tracking-wider">Comparison Tool</span>
              <span className="text-xl font-bold text-white font-mono mt-0.5 block">4 Pillars</span>
              <span className="text-[10px] text-[#DCE5DE]/60">Side-by-side matrices</span>
            </div>
            <div className="bg-white/5 rounded-2xl p-3 backdrop-blur-xs">
              <span className="text-[10px] uppercase font-bold text-[#DCE5DE]/70 block tracking-wider">Research Gap Finder</span>
              <span className="text-xl font-bold text-white font-mono mt-0.5 block">Zero-Hallucination</span>
              <span className="text-[10px] text-[#DCE5DE]/60">Quote-verified gaps</span>
            </div>
            <div className="bg-white/5 rounded-2xl p-3 backdrop-blur-xs">
              <span className="text-[10px] uppercase font-bold text-[#DCE5DE]/70 block tracking-wider">Webinar Workspace</span>
              <span className="text-xl font-bold text-white font-mono mt-0.5 block">Active Workspace</span>
              <span className="text-[10px] text-[#DCE5DE]/60">Ready to take notes</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tab Bar */}
      <div className="bg-white border border-[#E2DDD4] rounded-2xl p-1.5 shadow-2xs flex flex-wrap gap-1 sm:gap-2">
        <button
          onClick={() => setActiveTab('explorer')}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'explorer'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>1. Research Explorer</span>
        </button>

        <button
          onClick={() => setActiveTab('comparison')}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'comparison'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>2. Paper Comparison Tool</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
            activeTab === 'comparison' ? 'bg-white/20 text-white' : 'bg-[#E2DDD4] text-[#263F50]'
          }`}>
            {selectedForComparison.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('gaps');
            if (!gapResults) handleRunGapFinder();
          }}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'gaps'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5 text-[#B65F48]" />
          <span>3. Research Gap Finder</span>
        </button>

        <button
          onClick={() => setActiveTab('webinar')}
          className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'webinar'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <Video className="w-3.5 h-3.5 text-[#345E53]" />
          <span>4. Webinar-to-Research Workspace</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: ANIMAL CELL ENGINEERING EXPLORER
      ========================================================================= */}
      {activeTab === 'explorer' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Controls: Search and Topic Filter Pills */}
          <div className="bg-white border border-[#E2DDD4] rounded-2xl p-4 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#687078] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={explorerSearch}
                  onChange={(e) => setExplorerSearch(e.target.value)}
                  placeholder="Filter by title, host cell line (CHO, Primary T-cells, PHH, hiPSC), or target molecule..."
                  className="w-full pl-9 pr-4 py-2 bg-[#F5F0E8]/50 border border-[#E2DDD4] rounded-xl text-xs text-[#30363B] placeholder-[#687078] focus:outline-none focus:border-[#263F50] focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onOpenPubMed('animal cell culture OR CHO bioprocessing OR tissue engineering')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#263F50] bg-[#F5F0E8] hover:bg-[#DCE5DE] border border-[#E2DDD4] rounded-xl transition cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search PubMed Live</span>
                </button>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E2DDD4]/60">
              <span className="text-[10px] uppercase font-bold text-[#687078] tracking-wider mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3" /> Topic Focus:
              </span>
              {[
                { id: 'all', label: 'All Cell Engineering' },
                { id: 'bioprocessing', label: 'Mammalian Bioprocessing & CHO' },
                { id: 'therapies', label: 'CAR-T & Cell-Based Therapies' },
                { id: 'tissue engineering', label: '3D Bioprinting & Tissue Scaffolds' },
                { id: 'stem cell', label: 'Stem Cells & hiPSC Differentiation' }
              ].map(tag => (
                <button
                  key={tag.id}
                  onClick={() => setSelectedTopicFilter(tag.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-medium transition cursor-pointer ${
                    selectedTopicFilter === tag.id
                      ? 'bg-[#263F50] text-white font-bold shadow-2xs'
                      : 'bg-[#F5F0E8]/70 hover:bg-[#E2DDD4] text-[#30363B] border border-[#E2DDD4]'
                  }`}
                >
                  {tag.label}
                </button>
              ))}
            </div>
          </div>

          {/* Paper Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredExplorerPapers.map((paper) => {
              const isSelected = selectedForComparison.includes(paper.id);
              const meta = paper.analysis?.metadata;
              const summary = paper.analysis?.executiveSummary;

              return (
                <div 
                  key={paper.id} 
                  className="bg-white border border-[#E2DDD4] hover:border-[#263F50]/50 rounded-2xl p-5 shadow-2xs transition flex flex-col justify-between group"
                >
                  <div>
                    {/* Header Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-[#263F50]/10 text-[#263F50]">
                          {paper.topicField || 'Animal Cell Engineering'}
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4]">
                          {paper.year} • {paper.journal}
                        </span>
                      </div>

                      <button
                        onClick={() => handleToggleComparePaper(paper.id)}
                        className={`text-[11px] font-semibold px-2 py-1 rounded-lg border transition flex items-center gap-1 cursor-pointer ${
                          isSelected
                            ? 'bg-[#B65F48] text-white border-[#B65F48]'
                            : 'bg-white hover:bg-[#F5F0E8] text-[#687078] border-[#E2DDD4]'
                        }`}
                      >
                        <Scale className="w-3 h-3" />
                        <span>{isSelected ? 'In Comparison' : '+ Compare'}</span>
                      </button>
                    </div>

                    {/* Title */}
                    <h3 className="font-editorial text-base sm:text-lg font-bold text-[#263F50] leading-snug group-hover:text-[#B65F48] transition mb-2">
                      {paper.title}
                    </h3>

                    {/* Authors */}
                    <p className="text-xs text-[#687078] font-medium mb-3">
                      {paper.authors.slice(0, 3).join(', ')}{paper.authors.length > 3 ? ` et al.` : ''}
                    </p>

                    {/* Biological Host & Targets */}
                    <div className="bg-[#F5F0E8]/50 border border-[#E2DDD4] rounded-xl p-2.5 mb-3 text-xs space-y-1">
                      <div className="flex items-start gap-1.5">
                        <span className="font-bold text-[#263F50] shrink-0 text-[11px]">Host / Cell Line:</span>
                        <span className="text-[#30363B] text-[11px] truncate">
                          {meta?.cellLines?.join(', ') || 'Reported in manuscript'}
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <span className="font-bold text-[#263F50] shrink-0 text-[11px]">Targets / CQAs:</span>
                        <span className="text-[#30363B] text-[11px] truncate">
                          {meta?.targetMolecules?.join(', ') || 'Reported in manuscript'}
                        </span>
                      </div>
                    </div>

                    {/* Primary Breakthrough */}
                    <p className="text-xs text-[#30363B] line-clamp-3 leading-relaxed mb-4">
                      {summary?.primaryBreakthrough || paper.abstract}
                    </p>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-[#E2DDD4] flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        onSelectPaper(paper);
                        onNavigate('paper-analysis');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#263F50] hover:bg-[#1E3342] transition shadow-2xs active:scale-[0.98] cursor-pointer"
                    >
                      <Microscope className="w-3.5 h-3.5" />
                      <span>Deep Analysis</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setSelectedForComparison([paper.id, 'paper-cho-cell-engineering']);
                          setActiveTab('comparison');
                        }}
                        className="p-1.5 rounded-lg text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8] transition cursor-pointer"
                        title="Compare in Matrix"
                      >
                        <Scale className="w-4 h-4" />
                      </button>

                      {paper.doi && (
                        <a
                          href={`https://doi.org/${paper.doi}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8] transition"
                          title="Open DOI Link"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: RESEARCH PAPER COMPARISON TOOL (4 PILLARS)
      ========================================================================= */}
      {activeTab === 'comparison' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Comparison Selector Ribbon */}
          <div className="bg-white border border-[#E2DDD4] rounded-2xl p-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-[#E2DDD4]">
              <div>
                <h3 className="font-editorial text-base font-bold text-[#263F50]">
                  Comparative Paper Selector (2 to 4 Publications)
                </h3>
                <p className="text-xs text-[#687078]">
                  Select animal cell engineering publications to cross-evaluate across the 4 core scientific pillars.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedForComparison([
                    'paper-cho-cell-engineering',
                    'paper-cart-exhaustion-engineering',
                    'paper-3d-bioprinted-scaffold',
                    'paper-hipsc-differentiation'
                  ])}
                  className="text-xs font-semibold px-2.5 py-1 rounded-xl bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition cursor-pointer"
                >
                  All 4 Benchmarks
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {animalCellPapers.map(p => {
                const isSelected = selectedForComparison.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => handleToggleComparePaper(p.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition flex items-center gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#263F50] text-white font-bold shadow-2xs'
                        : 'bg-[#F5F0E8]/70 hover:bg-[#E2DDD4] text-[#30363B] border border-[#E2DDD4]'
                    }`}
                  >
                    <span className="truncate max-w-[200px]">{p.title}</span>
                    {isSelected ? <Check className="w-3.5 h-3.5 text-[#DCE5DE]" /> : <Plus className="w-3.5 h-3.5 text-[#687078]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-Pillar Comparison Matrix Table */}
          <div className="bg-white border border-[#E2DDD4] rounded-2xl overflow-hidden shadow-2xs">
            <div className="p-4 bg-[#F5F0E8]/60 border-b border-[#E2DDD4] flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#B65F48] tracking-wider block">
                  Animal Cell Engineering Cross-Analysis
                </span>
                <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                  4-Pillar Evidence & Methodology Comparison Matrix
                </h3>
              </div>

              <button
                onClick={() => {
                  const comparisonPaperObjects = papers.filter(p => selectedForComparison.includes(p.id));
                  const md = `# Animal Cell Engineering Comparative Matrix\n\n${comparisonPaperObjects.map(p => `## ${p.title}\n- Host: ${p.analysis?.metadata.cellLines?.join(', ')}\n- Objective: ${p.analysis?.executiveSummary.coreHypothesis}\n- Findings: ${p.analysis?.keyFindings.map(k => k.claim).join('; ')}\n`).join('\n')}`;
                  navigator.clipboard.writeText(md);
                  setSavedNotification('Matrix Markdown copied to clipboard!');
                  setTimeout(() => setSavedNotification(null), 3000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#263F50] bg-white hover:bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Markdown</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#263F50] text-white">
                    <th className="p-4 font-bold text-xs uppercase tracking-wider w-48 border-r border-white/10 shrink-0">
                      Scientific Pillar
                    </th>
                    {selectedForComparison.map(id => {
                      const paper = papers.find(p => p.id === id);
                      return (
                        <th key={id} className="p-4 font-bold text-xs border-r border-white/10 min-w-[260px] max-w-[320px] align-top">
                          <span className="block font-editorial text-sm text-white mb-1 leading-snug">
                            {paper?.title || id}
                          </span>
                          <span className="text-[10px] text-[#DCE5DE] font-normal block">
                            {paper?.journal} ({paper?.year})
                          </span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E2DDD4]">
                  
                  {/* PILLAR 1: OBJECTIVES & HYPOTHESES */}
                  <tr className="bg-[#FAF7F2]/60 hover:bg-[#FAF7F2]">
                    <td className="p-4 font-bold text-[#263F50] bg-[#F5F0E8]/70 border-r border-[#E2DDD4] align-top">
                      <div className="flex items-center gap-1.5 text-[#B65F48] mb-1">
                        <Compass className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Pillar 1</span>
                      </div>
                      <span className="font-editorial text-sm font-bold block text-[#263F50]">
                        Objectives & Hypotheses
                      </span>
                      <p className="text-[11px] text-[#687078] font-normal mt-0.5">
                        Central bottleneck & testable biological question.
                      </p>
                    </td>

                    {selectedForComparison.map(id => {
                      const paper = papers.find(p => p.id === id);
                      const ex = paper?.analysis?.executiveSummary;
                      return (
                        <td key={id} className="p-4 border-r border-[#E2DDD4] align-top space-y-2">
                          <div>
                            <span className="text-[10px] font-bold text-[#B65F48] uppercase block">Problem:</span>
                            <p className="text-xs text-[#30363B] leading-relaxed">
                              {ex?.problemStatement || 'Reported in manuscript text.'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-[#263F50] uppercase block">Core Hypothesis:</span>
                            <p className="text-xs text-[#30363B] leading-relaxed font-medium">
                              {ex?.coreHypothesis || 'Reported in manuscript text.'}
                            </p>
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* PILLAR 2: METHODOLOGIES & PARAMETERS */}
                  <tr className="bg-white hover:bg-[#FAF7F2]">
                    <td className="p-4 font-bold text-[#263F50] bg-[#F5F0E8]/70 border-r border-[#E2DDD4] align-top">
                      <div className="flex items-center gap-1.5 text-[#263F50] mb-1">
                        <Microscope className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Pillar 2</span>
                      </div>
                      <span className="font-editorial text-sm font-bold block text-[#263F50]">
                        Methodologies & Parameters
                      </span>
                      <p className="text-[11px] text-[#687078] font-normal mt-0.5">
                        Host cells, bioreactor type, delivery & assays.
                      </p>
                    </td>

                    {selectedForComparison.map(id => {
                      const paper = papers.find(p => p.id === id);
                      const meta = paper?.analysis?.metadata;
                      const audit = paper?.analysis?.methodologyAudit;
                      return (
                        <td key={id} className="p-4 border-r border-[#E2DDD4] align-top space-y-2.5">
                          <div className="bg-[#F5F0E8]/50 p-2 rounded-lg space-y-1">
                            <div className="flex items-start gap-1 text-[11px]">
                              <strong className="text-[#263F50] shrink-0">Host:</strong>
                              <span className="text-[#30363B]">{meta?.cellLines?.join(', ') || 'N/A'}</span>
                            </div>
                            <div className="flex items-start gap-1 text-[11px]">
                              <strong className="text-[#263F50] shrink-0">Study Type:</strong>
                              <span className="text-[#30363B]">{meta?.studyType || 'Primary Wet-Lab'}</span>
                            </div>
                            <div className="flex items-start gap-1 text-[11px]">
                              <strong className="text-[#263F50] shrink-0">Replicates:</strong>
                              <span className="text-[#30363B]">{audit?.sampleSizeAndReplicates || 'n=3'}</span>
                            </div>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold text-[#263F50] uppercase block mb-1">Key Assays:</span>
                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-[#30363B]">
                              {(audit?.assaysAndTechniques || []).slice(0, 3).map((a, i) => (
                                <li key={i}><strong>{a.name}:</strong> {a.purpose}</li>
                              ))}
                            </ul>
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* PILLAR 3: FINDINGS & QUANTITATIVE METRICS */}
                  <tr className="bg-[#FAF7F2]/60 hover:bg-[#FAF7F2]">
                    <td className="p-4 font-bold text-[#263F50] bg-[#F5F0E8]/70 border-r border-[#E2DDD4] align-top">
                      <div className="flex items-center gap-1.5 text-[#345E53] mb-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Pillar 3</span>
                      </div>
                      <span className="font-editorial text-sm font-bold block text-[#263F50]">
                        Findings & Quantitative Metrics
                      </span>
                      <p className="text-[11px] text-[#687078] font-normal mt-0.5">
                        Titer, viability, cytotoxicity, statistical p-values.
                      </p>
                    </td>

                    {selectedForComparison.map(id => {
                      const paper = papers.find(p => p.id === id);
                      const findings = paper?.analysis?.keyFindings || [];
                      return (
                        <td key={id} className="p-4 border-r border-[#E2DDD4] align-top space-y-2">
                          {findings.slice(0, 2).map((k, idx) => (
                            <div key={idx} className="bg-white p-2.5 rounded-xl border border-[#E2DDD4] shadow-2xs">
                              <span className="inline-block px-1.5 py-0.2 bg-[#345E53]/10 text-[#345E53] text-[9px] font-bold rounded uppercase mb-1">
                                {k.quantitativeMetrics}
                              </span>
                              <p className="text-xs text-[#30363B] font-medium leading-snug">
                                {k.claim}
                              </p>
                            </div>
                          ))}
                        </td>
                      );
                    })}
                  </tr>

                  {/* PILLAR 4: LIMITATIONS, BOTTLENECKS & CONTROLS */}
                  <tr className="bg-white hover:bg-[#FAF7F2]">
                    <td className="p-4 font-bold text-[#263F50] bg-[#F5F0E8]/70 border-r border-[#E2DDD4] align-top">
                      <div className="flex items-center gap-1.5 text-[#B65F48] mb-1">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">Pillar 4</span>
                      </div>
                      <span className="font-editorial text-sm font-bold block text-[#263F50]">
                        Limitations & Technical Gaps
                      </span>
                      <p className="text-[11px] text-[#687078] font-normal mt-0.5">
                        Scale boundaries, shear stress, unverified in vivo.
                      </p>
                    </td>

                    {selectedForComparison.map(id => {
                      const paper = papers.find(p => p.id === id);
                      const lims = paper?.analysis?.limitationsAndBiases || [];
                      return (
                        <td key={id} className="p-4 border-r border-[#E2DDD4] align-top">
                          <ul className="space-y-1.5">
                            {lims.slice(0, 3).map((lim, i) => (
                              <li key={i} className="text-xs text-[#687078] leading-relaxed flex items-start gap-1.5">
                                <span className="text-[#B65F48] font-bold">•</span>
                                <span>{lim}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      );
                    })}
                  </tr>

                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: AI-ASSISTED RESEARCH GAP FINDER
      ========================================================================= */}
      {activeTab === 'gaps' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Header Action Banner */}
          <div className="bg-white border border-[#E2DDD4] rounded-2xl p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-[#B65F48]" />
                <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                  Grounded Research Gap & Opportunity Engine
                </h3>
              </div>
              <p className="text-xs text-[#687078] mt-0.5 max-w-2xl">
                Automatically analyzes the scientific evidence boundaries of the selected literature to propose concrete, testable biological questions supported by exact paper citations.
              </p>
            </div>

            <button
              onClick={handleRunGapFinder}
              disabled={isAnalyzingGaps}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#B65F48] hover:bg-[#9E523E] shadow-sm transition active:scale-95 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzingGaps ? 'animate-spin' : ''}`} />
              <span>{isAnalyzingGaps ? 'Auditing Literature Gaps...' : 'Re-Analyze Research Gaps'}</span>
            </button>
          </div>

          {/* Gap Results Display */}
          {gapResults && (
            <div className="space-y-6">
              
              {/* Executive Gap Synthesis Banner */}
              <div className="bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl p-5">
                <span className="text-[10px] uppercase font-bold text-[#B65F48] tracking-wider block mb-1">
                  Executive Boundary Synthesis
                </span>
                <p className="text-xs sm:text-sm text-[#263F50] leading-relaxed font-medium">
                  {gapResults.executiveGapSynthesis}
                </p>
              </div>

              {/* Research Gap Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {gapResults.gaps.map((gap, index) => (
                  <div 
                    key={gap.id || index}
                    className="bg-white border border-[#E2DDD4] hover:border-[#263F50]/60 rounded-2xl p-5 shadow-2xs transition flex flex-col justify-between"
                  >
                    <div className="space-y-3.5">
                      
                      {/* Badge Header */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-[#B65F48]/10 text-[#B65F48]">
                          {gap.opportunityType}
                        </span>
                        <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-[#F5F0E8] text-[#263F50]">
                          Relevance: {gap.relevanceScore}%
                        </span>
                      </div>

                      {/* Gap Title */}
                      <h4 className="font-editorial text-base sm:text-lg font-bold text-[#263F50] leading-snug">
                        {gap.gapTitle}
                      </h4>

                      {/* Unaddressed Biological Question (Core Highlight) */}
                      <div className="bg-[#F5F0E8]/70 border-l-4 border-[#B65F48] p-3 rounded-r-xl">
                        <span className="text-[10px] uppercase font-bold text-[#687078] tracking-wider block mb-1">
                          Unaddressed Research Question:
                        </span>
                        <p className="text-xs font-bold text-[#263F50] leading-snug">
                          "{gap.unaddressedBiologicalQuestion}"
                        </p>
                      </div>

                      {/* Current Literature State vs What Remains Unaddressed */}
                      <div className="text-xs space-y-2">
                        <div>
                          <strong className="text-[#345E53] text-[11px] block">Proven Literature Grounding:</strong>
                          <p className="text-[#30363B] text-[11px] leading-relaxed">
                            {gap.currentEvidenceState}
                          </p>
                        </div>
                        <div>
                          <strong className="text-[#B65F48] text-[11px] block">Scientific Deficit / Unresolved Tension:</strong>
                          <p className="text-[#687078] text-[11px] leading-relaxed">
                            {gap.evidenceTensionOrDeficit}
                          </p>
                        </div>
                      </div>

                      {/* Concrete Next-Step Experiment */}
                      <div className="bg-white border border-[#E2DDD4] p-3 rounded-xl text-xs space-y-1">
                        <span className="text-[10px] uppercase font-bold text-[#263F50] tracking-wider block">
                          Suggested Student / Lab Experiment:
                        </span>
                        <p className="text-[11px] text-[#30363B] leading-relaxed">
                          {gap.suggestedExperimentalApproach}
                        </p>
                        {gap.recommendedModelSystem && (
                          <p className="text-[10px] text-[#687078] pt-1">
                            <strong>Recommended Model:</strong> {gap.recommendedModelSystem}
                          </p>
                        )}
                      </div>

                      {/* Citations & Quotes */}
                      {gap.supportingCitations?.map((cite, cIdx) => (
                        <div key={cIdx} className="bg-[#FAF7F2] p-2.5 rounded-xl border border-[#E2DDD4] text-[11px]">
                          <span className="text-[9px] font-bold text-[#687078] uppercase block">
                            Evidence Source: {cite.paperTitle} ({cite.sectionAnchor})
                          </span>
                          <p className="italic text-[#30363B] mt-0.5">
                            "{cite.quote}"
                          </p>
                        </div>
                      ))}

                      {gap.webinarConnection && (
                        <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#345E53] bg-[#DCE5DE]/40 px-2.5 py-1 rounded-lg">
                          <Building2 className="w-3 h-3" />
                          <span>{gap.webinarConnection}</span>
                        </div>
                      )}
                    </div>

                    {/* Action Bar */}
                    <div className="pt-4 mt-4 border-t border-[#E2DDD4] flex items-center justify-between gap-2">
                      <span className="text-[9px] text-[#687078] italic">
                        {gap.opportunityDisclaimer}
                      </span>

                      <button
                        onClick={() => handleSaveGapToWorkspace(gap)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#263F50] bg-[#F5F0E8] hover:bg-[#DCE5DE] border border-[#E2DDD4] transition cursor-pointer shrink-0"
                      >
                        <FolderPlus className="w-3.5 h-3.5 text-[#B65F48]" />
                        <span>Save to Workspace</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 4: WEBINAR-TO-RESEARCH WORKSPACE
      ========================================================================= */}
      {activeTab === 'webinar' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Active Webinar Dossier Header */}
          <div className="bg-white border border-[#E2DDD4] rounded-2xl p-6 shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2DDD4]">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase bg-[#345E53]/10 text-[#345E53]">
                    Active Webinar Project
                  </span>
                  <span className="text-xs text-[#687078]">
                    Symposium Date: October 2026
                  </span>
                </div>
                <h3 className="font-editorial text-xl font-bold text-[#263F50]">
                  Animal Cell Engineering Symposium & Webinar Workspace
                </h3>
                <p className="text-xs text-[#687078] mt-1">
                  Frontiers in Mammalian Cell Factories, 3D Tissue Scaffolds, and Advanced Biotherapeutics.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onNavigate('workspaces')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#263F50] bg-[#F5F0E8] hover:bg-[#DCE5DE] border border-[#E2DDD4] rounded-xl transition cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Open Full Workspaces</span>
                </button>

                <button
                  onClick={() => onNavigate('research-briefs')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#B65F48] hover:bg-[#9E523E] rounded-xl transition shadow-2xs cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Generate Literature Review</span>
                </button>
              </div>
            </div>

            {/* Symposium Sessions & Highlights */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              <div className="bg-[#F5F0E8]/50 p-4 rounded-xl border border-[#E2DDD4] space-y-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#263F50]" />
                  <h4 className="font-bold text-xs text-[#263F50]">
                    Session 1: Mammalian Cell Factory Longevity & Bioprocessing
                  </h4>
                </div>
                <p className="text-xs text-[#30363B] leading-relaxed">
                  Focus on targeted multi-locus engineering of CHO cells to suppress lactate buildup while enforcing 100% afucosylation for 50-fold higher ADCC.
                </p>
                <div className="text-[11px] text-[#687078] pt-1">
                  <strong>Linked Publication:</strong> Lee et al. (Biotechnology & Bioengineering 2023).
                </div>
              </div>

              <div className="bg-[#F5F0E8]/50 p-4 rounded-xl border border-[#E2DDD4] space-y-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#263F50]" />
                  <h4 className="font-bold text-xs text-[#263F50]">
                    Session 2: 3D Biomaterial Topologies & Tissue Perfusion
                  </h4>
                </div>
                <p className="text-xs text-[#30363B] leading-relaxed">
                  Focus on solving the 200 µm diffusion necrosis barrier via stereolithographic hydrogel bioprinting. Pulsatile fluidic perfusion sustains 4 mm thick hepatic tissue viability (&gt;92%) and continuous albumin secretion.
                </p>
                <div className="text-[11px] text-[#687078] pt-1">
                  <strong>Linked Publication:</strong> Grigoryan et al. (Science 2022).
                </div>
              </div>

              <div className="bg-[#F5F0E8]/50 p-4 rounded-xl border border-[#E2DDD4] space-y-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#263F50]" />
                  <h4 className="font-bold text-xs text-[#263F50]">
                    Session 3: CAR-T Checkpoint Engineering & Exhaustion Resistance
                  </h4>
                </div>
                <p className="text-xs text-[#30363B] leading-relaxed">
                  Multiplex disruption of PD-1 and LAG-3 using high-fidelity Cas9 RNPs prevents terminal exhaustion under chronic antigen rechallenge, achieving 100% in vivo tumor eradication.
                </p>
                <div className="text-[11px] text-[#687078] pt-1">
                  <strong>Linked Publication:</strong> Irvine et al. (Nature Biotechnology 2024).
                </div>
              </div>

              <div className="bg-[#F5F0E8]/50 p-4 rounded-xl border border-[#E2DDD4] space-y-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#263F50]" />
                  <h4 className="font-bold text-xs text-[#263F50]">
                    Session 4: Scalable Stem Cell Bioprocessing Standards
                  </h4>
                </div>
                <p className="text-xs text-[#30363B] leading-relaxed">
                  Carrier-free stirred-tank bioreactor expansion of human iPSCs with biphasic Wnt modulation, yielding &gt;89% cardiac troponin T purity and adrenergic responsiveness.
                </p>
                <div className="text-[11px] text-[#687078] pt-1">
                  <strong>Linked Publication:</strong> Palecek et al. (Stem Cell Reports 2023).
                </div>
              </div>
            </div>
          </div>

          {/* Formulated Research Questions Registry */}
          <div className="bg-white border border-[#E2DDD4] rounded-2xl p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-base font-bold text-[#263F50]">
                  Formulated Research Questions Registry
                </h3>
                <p className="text-xs text-[#687078]">
                  Record questions and hypotheses generated from webinar talks and literature comparisons.
                </p>
              </div>

              <form onSubmit={handleAddQuestion} className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  placeholder="Record an unanswered research question..."
                  className="flex-1 sm:w-80 px-3 py-1.5 bg-[#F5F0E8]/60 border border-[#E2DDD4] rounded-xl text-xs text-[#30363B] placeholder-[#687078] focus:outline-none focus:border-[#263F50]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-[#263F50] hover:bg-[#1E3342] transition cursor-pointer shrink-0"
                >
                  Add Question
                </button>
              </form>
            </div>

            <div className="divide-y divide-[#E2DDD4]/60">
              {recordedQuestions.map((item) => (
                <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#263F50] leading-snug">
                      "{item.question}"
                    </p>
                    <div className="flex items-center gap-2 text-[10px] text-[#687078]">
                      <span>{item.linkedSession}</span>
                      <span>•</span>
                      <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.status === 'Hypothesis Formulated'
                        ? 'bg-[#B65F48]/15 text-[#B65F48]'
                        : item.status === 'Literature Review Started'
                        ? 'bg-[#345E53]/15 text-[#345E53]'
                        : 'bg-[#F5F0E8] text-[#687078]'
                    }`}>
                      {item.status}
                    </span>

                    <button
                      onClick={() => {
                        const proj = loadProjectsFromStorage().find(p => p.id === 'project-animal-cell-webinar' || p.id.includes('webinar'));
                        if (proj) {
                          addItemToProject(proj.id, {
                            type: 'note',
                            title: `Webinar Question: ${item.question.slice(0, 35)}...`,
                            data: { question: item.question, session: item.linkedSession },
                            notes: 'Recorded in Animal Cell Engineering Hub'
                          });
                          setSavedNotification('Question saved to webinar project notebook!');
                          setTimeout(() => setSavedNotification(null), 3000);
                        }
                      }}
                      className="p-1 rounded hover:bg-[#F5F0E8] text-[#687078] hover:text-[#263F50] transition cursor-pointer"
                      title="Save to Project Notes"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
