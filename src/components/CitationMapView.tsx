import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Waypoints, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Filter, 
  Search, 
  BookOpen, 
  ExternalLink, 
  ArrowRight, 
  Info, 
  Layers, 
  FileText,
  X,
  Share2,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Quote,
  RefreshCw,
  Eye,
  Hash,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { ResearchPaper, ReferenceItem, CitationLink, NavigationSection } from '../types';
import { 
  extractEvidenceLinksFromPaper, 
  extractReferencesFromManuscript, 
  checkQuoteInText, 
  extractPotentialReferenceSnippets,
  EvidenceLinkItem,
  EvidenceVerificationStatus
} from '../utils/referenceParser';
import { useI18n } from '../i18n/I18nContext';
import { trackCitationMapOpened } from '../services/analytics';

interface CitationMapViewProps {
  papers: ResearchPaper[];
  activePaper: ResearchPaper | null;
  onSelectPaper: (paper: ResearchPaper) => void;
  onNavigate: (section: NavigationSection) => void;
}

export const CitationMapView: React.FC<CitationMapViewProps> = ({
  papers,
  activePaper,
  onSelectPaper,
  onNavigate,
}) => {
  const { t } = useI18n();

  // Tab mode: 'evidence_links' (claims to passages) vs 'citation_network' (paper-to-paper & references)
  const [activeTab, setActiveTab] = useState<'evidence_links' | 'citation_network'>('evidence_links');

  // Currently focused paper
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(activePaper?.id || papers[0]?.id || null);

  // Sync with activePaper changes so switching tabs or uploading new papers updates immediately
  useEffect(() => {
    if (activePaper) {
      setSelectedPaperId(activePaper.id);
    } else if (papers.length > 0 && !selectedPaperId) {
      setSelectedPaperId(papers[0].id);
    }
  }, [activePaper, papers]);

  const selectedPaper = useMemo(() => {
    return papers.find(p => p.id === selectedPaperId) || activePaper || papers[0] || null;
  }, [papers, selectedPaperId, activePaper]);

  // Track citation map opened event (deduplicated per view session)
  const hasTrackedOpenRef = useRef(false);
  useEffect(() => {
    if (!hasTrackedOpenRef.current) {
      hasTrackedOpenRef.current = true;
      trackCitationMapOpened({
        sourceSection: 'citation_map_view',
        paperId: selectedPaperId || undefined,
        citationsCount: selectedPaper?.references?.length || 0,
      });
    }
  }, [selectedPaperId, selectedPaper]);

  // Reset inspection and edge states when focused paper changes
  useEffect(() => {
    setInspectingEvidence(null);
    setSelectedEdge(null);
    setManualRescanFeedback(null);
  }, [selectedPaperId]);

  // Filters for evidence links
  const [evidenceFilter, setEvidenceFilter] = useState<'all' | 'verified' | 'unverified' | 'findings' | 'claims'>('all');
  const [evidenceSearch, setEvidenceSearch] = useState('');

  // Filters for paper-to-paper network
  const [filterTopic, setFilterTopic] = useState<string>('all');
  const [filterYearMin, setFilterYearMin] = useState<number>(2010);
  const [authorQuery, setAuthorQuery] = useState('');

  // Graph pan & zoom
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedEdge, setSelectedEdge] = useState<CitationLink | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Inspection drawer / modal for full passage in manuscript context
  const [inspectingEvidence, setInspectingEvidence] = useState<EvidenceLinkItem | null>(null);
  const [inspectingSnippetContext, setInspectingSnippetContext] = useState<string | null>(null);

  // Modal to inspect manuscript text for references when no structured bibliography was found
  const [isInspectReferencesModalOpen, setIsInspectReferencesModalOpen] = useState(false);
  const [manualRescanFeedback, setManualRescanFeedback] = useState<string | null>(null);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectingEvidence(null);
        setIsInspectReferencesModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // When user inspects an evidence item, locate the exact surrounding passage in paper text
  useEffect(() => {
    if (inspectingEvidence && selectedPaper) {
      const fullText = selectedPaper.fullText || selectedPaper.abstract || '';
      const match = checkQuoteInText(fullText, inspectingEvidence.supportingQuote);
      if (match.found && match.snippet) {
        setInspectingSnippetContext(match.snippet);
      } else {
        setInspectingSnippetContext(null);
      }
    } else {
      setInspectingSnippetContext(null);
    }
  }, [inspectingEvidence, selectedPaper]);

  // Extract evidence links from currently selected paper
  const evidenceLinks: EvidenceLinkItem[] = useMemo(() => {
    if (!selectedPaper) return [];
    return extractEvidenceLinksFromPaper(selectedPaper);
  }, [selectedPaper]);

  // Verified & parsed references for the currently selected paper
  // If the paper object does not have references populated, dynamically parse from manuscript text against library
  const paperReferences: ReferenceItem[] = useMemo(() => {
    if (!selectedPaper) return [];
    if (selectedPaper.references && selectedPaper.references.length > 0) {
      return selectedPaper.references;
    }
    // Attempt dynamic parse from fullText
    if (selectedPaper.fullText) {
      return extractReferencesFromManuscript(selectedPaper.fullText, papers);
    }
    return [];
  }, [selectedPaper, papers]);

  // Filtered evidence items
  const filteredEvidenceItems = useMemo(() => {
    return evidenceLinks.filter(item => {
      if (evidenceFilter === 'verified' && item.verificationStatus !== 'verified_in_text') return false;
      if (evidenceFilter === 'unverified' && item.verificationStatus !== 'unverified_or_missing') return false;
      if (evidenceFilter === 'findings' && item.type !== 'empirical_finding') return false;
      if (evidenceFilter === 'claims' && item.type !== 'audited_claim') return false;

      if (evidenceSearch.trim()) {
        const q = evidenceSearch.toLowerCase();
        const matchesClaim = item.claim.toLowerCase().includes(q);
        const matchesQuote = item.supportingQuote.toLowerCase().includes(q);
        const matchesLoc = item.location.toLowerCase().includes(q);
        if (!matchesClaim && !matchesQuote && !matchesLoc) return false;
      }
      return true;
    });
  }, [evidenceLinks, evidenceFilter, evidenceSearch]);

  // Evidence stats counts
  const verifiedCount = useMemo(() => {
    return evidenceLinks.filter(i => i.verificationStatus === 'verified_in_text').length;
  }, [evidenceLinks]);

  const empiricalCount = useMemo(() => {
    return evidenceLinks.filter(i => i.type === 'empirical_finding').length;
  }, [evidenceLinks]);

  const unverifiedCount = useMemo(() => {
    return evidenceLinks.filter(i => i.verificationStatus === 'unverified_or_missing').length;
  }, [evidenceLinks]);

  // Cross-paper citation links in library
  const citationLinks: CitationLink[] = useMemo(() => {
    const links: CitationLink[] = [];
    papers.forEach(sourcePaper => {
      // Check references for matches in library
      (sourcePaper.references || []).forEach(ref => {
        if (ref.isVerifiedInLibrary && ref.citedPaperId) {
          links.push({
            sourceId: sourcePaper.id,
            targetId: ref.citedPaperId,
            citationContext: ref.citationContext || 'Cited in manuscript body.',
            citationIntent: ref.citationIntent || 'Foundational Theory',
            verified: true,
          });
        }
      });

      // Also check citesPaperIds
      (sourcePaper.citesPaperIds || []).forEach(targetId => {
        if (!links.some(l => l.sourceId === sourcePaper.id && l.targetId === targetId)) {
          links.push({
            sourceId: sourcePaper.id,
            targetId,
            citationContext: 'Direct citation indexed in bibliographic references.',
            citationIntent: 'Foundational Theory',
            verified: true,
          });
        }
      });
    });
    return links;
  }, [papers]);

  const uniqueTopics = useMemo(() => {
    const set = new Set<string>();
    papers.forEach(p => {
      if (p.topicField) set.add(p.topicField);
    });
    return Array.from(set);
  }, [papers]);

  const filteredPapersForNetwork = useMemo(() => {
    return papers.filter(p => {
      const year = parseInt(p.year, 10) || 2024;
      if (year < filterYearMin) return false;
      if (filterTopic !== 'all' && p.topicField && p.topicField !== filterTopic) return false;
      if (authorQuery.trim()) {
        const match = p.authors.some(a => a.toLowerCase().includes(authorQuery.toLowerCase()));
        if (!match) return false;
      }
      return true;
    });
  }, [papers, filterYearMin, filterTopic, authorQuery]);

  // Node layout coordinates for the network graph canvas (adaptive concentric multi-ring for large libraries)
  const nodePositions = useMemo(() => {
    const positions: Record<string, { x: number; y: number; r: number; fontSize: number }> = {};
    const count = filteredPapersForNetwork.length;
    if (count === 0) return positions;

    const centerX = 360;
    const centerY = 240;

    if (count === 1) {
      positions[filteredPapersForNetwork[0].id] = {
        x: centerX,
        y: centerY,
        r: 28,
        fontSize: 11,
      };
      return positions;
    }

    if (count <= 12) {
      // Single ring layout with comfortable spacing
      const radius = count > 6 ? 160 : 130;
      const r = count > 8 ? 24 : 26;
      const fontSize = 10;

      filteredPapersForNetwork.forEach((paper, i) => {
        const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
        positions[paper.id] = {
          x: centerX + radius * Math.cos(angle),
          y: centerY + radius * Math.sin(angle),
          r,
          fontSize,
        };
      });
      return positions;
    }

    // Concentric dual-ring layout for larger libraries (eliminates crowding & node overlap)
    // Inner ring contains earlier publications; outer ring contains later publications
    const sorted = [...filteredPapersForNetwork].sort((a, b) => {
      const yA = parseInt(a.year, 10) || 2024;
      const yB = parseInt(b.year, 10) || 2024;
      return yA - yB;
    });

    const innerCount = Math.floor(count / 2);
    const outerCount = count - innerCount;
    const innerRadius = 100;
    const outerRadius = 180;
    const r = count > 20 ? 18 : 22;
    const fontSize = count > 20 ? 8 : 9;

    // Place inner ring
    for (let i = 0; i < innerCount; i++) {
      const paper = sorted[i];
      const angle = (i / innerCount) * 2 * Math.PI - Math.PI / 2;
      positions[paper.id] = {
        x: centerX + innerRadius * Math.cos(angle),
        y: centerY + innerRadius * Math.sin(angle),
        r,
        fontSize,
      };
    }

    // Place outer ring (staggered offset by half-step)
    const stagger = Math.PI / outerCount;
    for (let i = 0; i < outerCount; i++) {
      const paper = sorted[innerCount + i];
      const angle = (i / outerCount) * 2 * Math.PI - Math.PI / 2 + stagger;
      positions[paper.id] = {
        x: centerX + outerRadius * Math.cos(angle),
        y: centerY + outerRadius * Math.sin(angle),
        r,
        fontSize,
      };
    }

    return positions;
  }, [filteredPapersForNetwork]);

  // Topology coordinates for Evidence Links (Tree of Publication -> Claim Categories -> Passages)
  const evidenceTreeLayout = useMemo(() => {
    if (!selectedPaper || evidenceLinks.length === 0) return null;

    const root = { x: 90, y: 220, label: selectedPaper.title.slice(0, 36) + '...' };
    const items = evidenceLinks.slice(0, 6);
    const nodes = items.map((item, idx) => {
      const total = items.length;
      const stepY = 380 / (total + 1);
      const claimY = 40 + (idx + 1) * stepY;
      const claimX = 330;
      const passageX = 570;
      const passageY = claimY + (idx % 2 === 0 ? -12 : 12);

      return {
        item,
        claimNode: { x: claimX, y: claimY },
        passageNode: { x: passageX, y: passageY },
      };
    });

    return { root, nodes };
  }, [selectedPaper, evidenceLinks]);

  const handleResetZoom = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
    setSelectedEdge(null);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX - panOffset.x, y: e.touches[0].clientY - panOffset.y });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    setPanOffset({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const handlePaperSelect = (paper: ResearchPaper) => {
    setSelectedPaperId(paper.id);
    onSelectPaper(paper);
  };

  const handleManualReScan = () => {
    if (!selectedPaper?.fullText) {
      setManualRescanFeedback('No manuscript full text available to re-scan.');
      return;
    }
    const freshRefs = extractReferencesFromManuscript(selectedPaper.fullText, papers);
    selectedPaper.references = freshRefs;
    setManualRescanFeedback(`Re-scan completed: Found ${freshRefs.length} bibliographic references.`);
    setTimeout(() => setManualRescanFeedback(null), 4000);
  };

  // Potential reference snippets if formal bibliography is missing
  const potentialReferenceSnippets = useMemo(() => {
    if (!selectedPaper?.fullText) return [];
    return extractPotentialReferenceSnippets(selectedPaper.fullText);
  }, [selectedPaper]);

  // Loading state when paper is actively being analyzed
  if (selectedPaper?.isAnalyzing) {
    return (
      <div className="max-w-5xl mx-auto py-12 px-4">
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-10 text-center shadow-sm">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-[#DCE5DE]/50 border border-[#263F50]/20 flex items-center justify-center animate-pulse">
            <RefreshCw className="w-8 h-8 text-[#263F50] animate-spin" />
          </div>
          <h2 className="font-editorial text-2xl font-bold text-[#263F50] mb-2">
            {t('citation.analyzingNotice')}
          </h2>
          <p className="text-xs text-[#687078] max-w-lg mx-auto mb-6 leading-relaxed">
            Extracting empirical claims, cross-verifying supporting quotations with verbatim manuscript text, and indexing bibliographic references for <span className="font-bold text-[#263F50]">"{selectedPaper.title}"</span>.
          </p>
          <div className="inline-flex items-center gap-3 bg-[#F5F0E8] border border-[#E2DDD4] px-4 py-2 rounded-xl text-xs font-mono text-[#263F50]">
            <span className="w-2 h-2 rounded-full bg-[#B65F48] animate-ping" />
            <span>AI Evidence Auditor Running...</span>
          </div>
        </div>
      </div>
    );
  }

  // Empty state if no papers exist
  if (papers.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-10 shadow-sm">
          <Waypoints className="w-12 h-12 text-[#687078] mx-auto mb-4" />
          <h2 className="font-editorial text-2xl font-bold text-[#263F50] mb-2">
            No Research Papers Loaded
          </h2>
          <p className="text-xs text-[#687078] mb-6">
            Upload a research PDF or select a benchmark manuscript to generate citation maps and verify scientific claims.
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
    <div className="space-y-6 pb-20 max-w-7xl mx-auto">
      
      {/* Top Banner & Control Deck */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <div className="w-8 h-8 rounded-xl bg-[#DCE5DE] flex items-center justify-center text-[#263F50]">
                <Waypoints className="w-4 h-4" />
              </div>
              <h1 className="font-editorial text-2xl font-bold text-[#263F50]">
                {t('citation.bannerTitle')}
              </h1>
            </div>
            <p className="text-xs text-[#687078] font-medium max-w-3xl leading-relaxed">
              {t('citation.bannerSubtitle')}
            </p>
          </div>

          {/* Active Publication Selector */}
          <div className="flex items-center gap-3 bg-[#F5F0E8] p-2 rounded-2xl border border-[#E2DDD4]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] pl-2 shrink-0">
              {t('citation.selectPaper')}:
            </span>
            <select
              value={selectedPaper?.id || ''}
              onChange={(e) => {
                const found = papers.find(p => p.id === e.target.value);
                if (found) handlePaperSelect(found);
              }}
              className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl px-3 py-1.5 text-xs text-[#263F50] font-medium focus:outline-none max-w-[260px] truncate"
            >
              {papers.map(p => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.year})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Paper Meta Strip */}
        {selectedPaper && (
          <div className="bg-[#F5F0E8]/70 border border-[#E2DDD4] rounded-2xl p-4 mb-5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-[#263F50] truncate max-w-md">
                {selectedPaper.title}
              </span>
              <span className="text-[#687078] shrink-0">
                • {selectedPaper.authors[0] || 'Author'} et al. ({selectedPaper.year})
              </span>
              {selectedPaper.doi && (
                <a
                  href={`https://doi.org/${selectedPaper.doi}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[10px] text-[#B65F48] hover:underline shrink-0 bg-[#FFFFFF] px-2 py-0.5 rounded-md border border-[#E2DDD4]"
                >
                  <span>DOI:{selectedPaper.doi}</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#263F50] text-white">
                {selectedPaper.isBenchmark ? 'Benchmark Reference' : 'Uploaded Manuscript'}
              </span>
              <button
                onClick={() => {
                  onSelectPaper(selectedPaper);
                  onNavigate('paper-analysis');
                }}
                className="text-[11px] font-bold text-[#B65F48] hover:text-[#9E523E] flex items-center gap-1 transition"
              >
                <span>Full Analysis</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Mode Selector Tabs (Evidence Links vs Citation Relationships) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#E2DDD4] pt-4">
          <div className="flex items-center gap-2 bg-[#F5F0E8] p-1 rounded-2xl border border-[#E2DDD4]">
            <button
              onClick={() => setActiveTab('evidence_links')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'evidence_links'
                  ? 'bg-[#263F50] text-white shadow-sm'
                  : 'text-[#687078] hover:text-[#263F50]'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>{t('citation.tabEvidenceLinks')}</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                activeTab === 'evidence_links' ? 'bg-[#FFFFFF]/20 text-white' : 'bg-[#E2DDD4] text-[#263F50]'
              }`}>
                {evidenceLinks.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('citation_network')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'citation_network'
                  ? 'bg-[#263F50] text-white shadow-sm'
                  : 'text-[#687078] hover:text-[#263F50]'
              }`}
            >
              <Waypoints className="w-3.5 h-3.5" />
              <span>{t('citation.tabPaperCitations')}</span>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                activeTab === 'citation_network' ? 'bg-[#FFFFFF]/20 text-white' : 'bg-[#E2DDD4] text-[#263F50]'
              }`}>
                {paperReferences.length} Refs
              </span>
            </button>
          </div>

          {/* Zoom Controls for Canvas */}
          <div className="flex items-center gap-1.5 bg-[#F5F0E8] p-1 rounded-xl border border-[#E2DDD4] self-end sm:self-auto">
            <button
              onClick={() => setZoomLevel(prev => Math.min(prev + 0.15, 1.8))}
              className="p-1.5 text-[#263F50] hover:bg-[#FFFFFF] rounded-lg transition"
              title={t('citation.zoomIn')}
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoomLevel(prev => Math.max(prev - 0.15, 0.6))}
              className="p-1.5 text-[#263F50] hover:bg-[#FFFFFF] rounded-lg transition"
              title={t('citation.zoomOut')}
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetZoom}
              className="p-1.5 text-[#263F50] hover:bg-[#FFFFFF] rounded-lg transition"
              title={t('citation.resetPan')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* MODE 1: EVIDENCE LINKS (Claim to Supporting Passage Map)                   */}
      {/* ========================================================================= */}
      {activeTab === 'evidence_links' && (
        <div className="space-y-6">
          
          {/* Evidence Metrics Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-4 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                Total Extracted Claims
              </span>
              <div className="flex items-baseline justify-between">
                <span className="font-editorial text-2xl font-bold text-[#263F50]">
                  {evidenceLinks.length}
                </span>
                <span className="text-[10px] font-mono text-[#687078]">
                  From analysis
                </span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#DCE5DE] rounded-2xl p-4 shadow-sm bg-gradient-to-br from-[#FFFFFF] to-[#DCE5DE]/20">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#263F50] block mb-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3 h-3 text-[#263F50]" />
                <span>Verified in Manuscript</span>
              </span>
              <div className="flex items-baseline justify-between">
                <span className="font-editorial text-2xl font-bold text-[#263F50]">
                  {verifiedCount}
                </span>
                <span className="text-[10px] font-mono text-[#263F50]">
                  Verbatim matched
                </span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-4 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                Empirical Discoveries
              </span>
              <div className="flex items-baseline justify-between">
                <span className="font-editorial text-2xl font-bold text-[#263F50]">
                  {empiricalCount}
                </span>
                <span className="text-[10px] font-mono text-[#687078]">
                  Metrics & findings
                </span>
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#B65F48]/30 rounded-2xl p-4 shadow-sm bg-gradient-to-br from-[#FFFFFF] to-[#B65F48]/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#B65F48] block mb-1 flex items-center gap-1.5">
                <AlertTriangle className="w-3 h-3 text-[#B65F48]" />
                <span>Needs Verification</span>
              </span>
              <div className="flex items-baseline justify-between">
                <span className="font-editorial text-2xl font-bold text-[#B65F48]">
                  {unverifiedCount}
                </span>
                <span className="text-[10px] font-mono text-[#B65F48]">
                  Unsubstantiated / missing
                </span>
              </div>
            </div>
          </div>

          {/* Visual Topology: Publication -> Claims -> Supporting Passages */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-editorial text-lg font-bold text-[#263F50]">
                  Claim-to-Evidence Topology
                </h2>
                <p className="text-xs text-[#687078]">
                  Visual tracing of scientific claims to verified supporting passages and section anchors in the paper.
                </p>
              </div>
              <span className="text-[11px] font-mono text-[#687078] bg-[#F5F0E8] px-2.5 py-1 rounded-lg border border-[#E2DDD4]">
                Interactive Trace Canvas
              </span>
            </div>

            {/* SVG Interactive Canvas */}
            <div className="relative bg-[#F5F0E8]/50 border border-[#E2DDD4] rounded-2xl h-[420px] overflow-hidden flex items-center justify-center">
              {evidenceLinks.length === 0 ? (
                <div className="text-center p-8">
                  <p className="text-xs text-[#687078]">No claims or empirical findings extracted for this document yet.</p>
                </div>
              ) : (
                <svg
                  className={`w-full h-full select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                  viewBox="0 0 720 440"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  style={{
                    transform: `scale(${zoomLevel}) translate(${panOffset.x}px, ${panOffset.y}px)`,
                    transformOrigin: 'center center',
                    transition: isDragging ? 'none' : 'transform 0.15s ease-out'
                  }}
                >
                  <defs>
                    <marker
                      id="evidenceArrow"
                      markerWidth="8"
                      markerHeight="8"
                      refX="14"
                      refY="4"
                      orient="auto"
                    >
                      <polygon points="0 0, 8 4, 0 8" fill="#263F50" />
                    </marker>
                    <marker
                      id="passageArrow"
                      markerWidth="8"
                      markerHeight="8"
                      refX="14"
                      refY="4"
                      orient="auto"
                    >
                      <polygon points="0 0, 8 4, 0 8" fill="#B65F48" />
                    </marker>
                  </defs>

                  {evidenceTreeLayout && (
                    <>
                      {/* Root Publication Node */}
                      <g
                        transform={`translate(${evidenceTreeLayout.root.x}, ${evidenceTreeLayout.root.y})`}
                        className="cursor-pointer"
                        onClick={() => {
                          if (selectedPaper) onSelectPaper(selectedPaper);
                        }}
                      >
                        <circle r="36" fill="#263F50" stroke="#B65F48" strokeWidth="2.5" />
                        <text textAnchor="middle" dy="-4" fill="#FFFFFF" fontSize="9" fontWeight="bold" fontFamily="monospace">
                          SOURCE
                        </text>
                        <text textAnchor="middle" dy="10" fill="#DCE5DE" fontSize="10" fontWeight="bold">
                          {selectedPaper?.year || '2024'}
                        </text>
                        <text textAnchor="middle" y="52" fill="#263F50" fontSize="10" fontWeight="bold" fontFamily="Newsreader, serif">
                          {selectedPaper?.authors[0]?.split(' ')[0] || 'Paper'} et al.
                        </text>
                      </g>

                      {/* Branches to Claims and Passages */}
                      {evidenceTreeLayout.nodes.map((node, i) => {
                        const isVerified = node.item.verificationStatus === 'verified_in_text';
                        const isUnverified = node.item.verificationStatus === 'unverified_or_missing';
                        const strokeColor = isVerified ? '#263F50' : isUnverified ? '#B65F48' : '#D97706';

                        // Curve from Root to Claim
                        const startX = evidenceTreeLayout.root.x + 36;
                        const startY = evidenceTreeLayout.root.y;
                        const claimX = node.claimNode.x - 20;
                        const claimY = node.claimNode.y;
                        const cx1 = (startX + claimX) / 2;

                        // Curve from Claim to Passage
                        const pStartX = node.claimNode.x + 20;
                        const pStartY = node.claimNode.y;
                        const passX = node.passageNode.x - 18;
                        const passY = node.passageNode.y;
                        const cx2 = (pStartX + passX) / 2;

                        return (
                          <g key={node.item.id}>
                            {/* Line from paper to claim */}
                            <path
                              d={`M ${startX} ${startY} C ${cx1} ${startY}, ${cx1} ${claimY}, ${claimX} ${claimY}`}
                              fill="none"
                              stroke="#263F50"
                              strokeWidth="1.8"
                              strokeDasharray={isVerified ? 'none' : '4,2'}
                              markerEnd="url(#evidenceArrow)"
                              opacity="0.75"
                            />

                            {/* Line from claim to passage */}
                            <path
                              d={`M ${pStartX} ${pStartY} C ${cx2} ${pStartY}, ${cx2} ${passY}, ${passX} ${passY}`}
                              fill="none"
                              stroke={strokeColor}
                              strokeWidth="1.8"
                              strokeDasharray={isVerified ? 'none' : '3,3'}
                              markerEnd="url(#passageArrow)"
                              opacity="0.85"
                            />

                            {/* Claim Node */}
                            <g
                              transform={`translate(${node.claimNode.x}, ${node.claimNode.y})`}
                              className="cursor-pointer"
                              onClick={() => setInspectingEvidence(node.item)}
                            >
                              <circle
                                r="18"
                                fill="#FFFFFF"
                                stroke={strokeColor}
                                strokeWidth="2.5"
                              />
                              <text textAnchor="middle" dy=".3em" fontSize="9" fontWeight="bold" fill="#263F50" fontFamily="monospace">
                                C{i + 1}
                              </text>
                              {/* Claim label */}
                              <text textAnchor="middle" y="28" fontSize="9" fill="#30363B" fontWeight="600" className="select-none">
                                {node.item.claim.slice(0, 24)}...
                              </text>
                            </g>

                            {/* Supporting Passage Node */}
                            <g
                              transform={`translate(${node.passageNode.x}, ${node.passageNode.y})`}
                              className="cursor-pointer"
                              onClick={() => setInspectingEvidence(node.item)}
                            >
                              <rect
                                x="-14"
                                y="-14"
                                width="28"
                                height="28"
                                rx="8"
                                fill={isVerified ? '#DCE5DE' : isUnverified ? '#FEE2E2' : '#FEF3C7'}
                                stroke={strokeColor}
                                strokeWidth="2"
                              />
                              <text textAnchor="middle" dy=".3em" fontSize="8" fontWeight="bold" fill="#263F50" fontFamily="monospace">
                                {isVerified ? 'VER' : isUnverified ? 'UNV' : 'EMP'}
                              </text>
                              {/* Location badge */}
                              <text textAnchor="middle" y="24" fontSize="8.5" fill="#687078" fontFamily="monospace">
                                {node.item.location.slice(0, 20)}
                              </text>
                            </g>
                          </g>
                        );
                      })}
                    </>
                  )}
                </svg>
              )}
            </div>

            {/* Legend & Instructions */}
            <div className="mt-4 pt-3 border-t border-[#E2DDD4] flex flex-wrap items-center justify-between text-xs text-[#687078] gap-3">
              <div className="flex items-center gap-4">
                <span className="font-bold text-[#263F50]">Map Legend:</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#263F50]" /> Publication
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#FFFFFF] border-2 border-[#263F50]" /> Scientific Claim
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-[#DCE5DE] border border-[#263F50]" /> Verified Passage
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-md bg-[#FEE2E2] border border-[#B65F48]" /> Unverified / Missing
                </span>
              </div>
              <span className="text-[11px] italic">
                Click any claim or passage node to inspect verbatim manuscript text.
              </span>
            </div>
          </div>

          {/* Interactive Evidence Filter & Cards Deck */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
            
            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setEvidenceFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    evidenceFilter === 'all'
                      ? 'bg-[#263F50] text-white shadow-sm'
                      : 'bg-[#F5F0E8] text-[#687078] hover:text-[#263F50]'
                  }`}
                >
                  {t('citation.allEvidence')} ({evidenceLinks.length})
                </button>
                <button
                  onClick={() => setEvidenceFilter('verified')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    evidenceFilter === 'verified'
                      ? 'bg-[#263F50] text-white shadow-sm'
                      : 'bg-[#F5F0E8] text-[#687078] hover:text-[#263F50]'
                  }`}
                >
                  {t('citation.verifiedOnly')} ({verifiedCount})
                </button>
                <button
                  onClick={() => setEvidenceFilter('unverified')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    evidenceFilter === 'unverified'
                      ? 'bg-[#B65F48] text-white shadow-sm'
                      : 'bg-[#F5F0E8] text-[#687078] hover:text-[#B65F48]'
                  }`}
                >
                  {t('citation.unverifiedOnly')} ({unverifiedCount})
                </button>
                <button
                  onClick={() => setEvidenceFilter('findings')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    evidenceFilter === 'findings'
                      ? 'bg-[#263F50] text-white shadow-sm'
                      : 'bg-[#F5F0E8] text-[#687078] hover:text-[#263F50]'
                  }`}
                >
                  {t('citation.empiricalFindings')} ({empiricalCount})
                </button>
                <button
                  onClick={() => setEvidenceFilter('claims')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    evidenceFilter === 'claims'
                      ? 'bg-[#263F50] text-white shadow-sm'
                      : 'bg-[#F5F0E8] text-[#687078] hover:text-[#263F50]'
                  }`}
                >
                  {t('citation.auditedClaims')}
                </button>
              </div>

              {/* Keyword Search */}
              <div className="relative min-w-[240px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#687078]" />
                <input
                  type="text"
                  value={evidenceSearch}
                  onChange={(e) => setEvidenceSearch(e.target.value)}
                  placeholder="Filter claims or keywords..."
                  className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#30363B] placeholder-[#687078] focus:outline-none"
                />
              </div>
            </div>

            {/* Evidence Items Grid */}
            <div className="space-y-4">
              {filteredEvidenceItems.map((item, index) => {
                const isVerified = item.verificationStatus === 'verified_in_text';
                const isUnverified = item.verificationStatus === 'unverified_or_missing';

                return (
                  <div
                    key={item.id}
                    className={`p-5 rounded-2xl border transition-all ${
                      isVerified
                        ? 'bg-[#FFFFFF] border-[#E2DDD4] hover:border-[#263F50]/40'
                        : isUnverified
                        ? 'bg-[#FEE2E2]/20 border-[#B65F48]/40'
                        : 'bg-[#FFFFFF] border-[#E2DDD4]'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-3">
                      
                      {/* Left: Claim & Status */}
                      <div className="space-y-1.5 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2">
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#DCE5DE] text-[#263F50] border border-[#263F50]/30 font-mono">
                              <CheckCircle2 className="w-3 h-3 text-[#263F50]" />
                              <span>{t('citation.verifiedPassage')}</span>
                            </span>
                          ) : isUnverified ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#FEE2E2] text-[#B65F48] border border-[#B65F48]/30 font-mono">
                              <AlertTriangle className="w-3 h-3 text-[#B65F48]" />
                              <span>{t('citation.unverifiedPassage')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 font-mono">
                              <Sparkles className="w-3 h-3 text-[#92400E]" />
                              <span>Empirical Metric / Finding</span>
                            </span>
                          )}

                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4]">
                            {item.type === 'audited_claim' ? 'Audited Hypothesis' : 'Empirical Discovery'}
                          </span>

                          <span className="text-[10px] font-mono text-[#687078]">
                            Confidence: {item.confidenceScore}%
                          </span>
                        </div>

                        {/* Claim Text */}
                        <h3 className="font-editorial text-base font-bold text-[#263F50] leading-snug pt-1">
                          {item.claim}
                        </h3>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => setInspectingEvidence(item)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#263F50]" />
                          <span>{t('citation.inspectContext')}</span>
                        </button>
                      </div>
                    </div>

                    {/* Supporting Passage Box */}
                    <div className="mt-3 bg-[#F5F0E8]/60 border border-[#E2DDD4] rounded-xl p-3.5 text-xs">
                      <div className="flex items-center justify-between mb-1 text-[10px] text-[#687078] font-mono uppercase tracking-wider">
                        <span className="flex items-center gap-1.5 text-[#263F50] font-bold">
                          <Quote className="w-3 h-3 text-[#B65F48]" />
                          <span>{t('citation.passageLabel')}</span>
                        </span>
                        <span>
                          {t('citation.locationLabel')}: <strong className="text-[#263F50]">{item.location}</strong>
                        </span>
                      </div>

                      {isUnverified ? (
                        <div className="text-[#B65F48] font-medium leading-relaxed italic bg-[#FFFFFF] p-2.5 rounded-lg border border-[#B65F48]/30">
                          "{item.supportingQuote}"
                          <p className="mt-1 text-[11px] not-italic text-[#687078]">
                            ⚠️ This claim was articulated in the paper synthesis, but exact verbatim matching could not be confirmed in the loaded manuscript text. Verify manually.
                          </p>
                        </div>
                      ) : (
                        <p className="text-[#30363B] font-serif leading-relaxed italic bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E2DDD4]">
                          "{item.supportingQuote}"
                        </p>
                      )}

                      {/* Caveats or Limitations if present */}
                      {item.caveats && (
                        <div className="mt-2 text-[11px] text-[#687078] flex items-start gap-1.5 pt-1">
                          <Info className="w-3.5 h-3.5 text-[#B65F48] shrink-0 mt-0.5" />
                          <span><strong>Audit Note / Caveat:</strong> {item.caveats}</span>
                        </div>
                      )}
                    </div>

                    {/* Source Paper Metadata Footer */}
                    <div className="mt-3 pt-2.5 border-t border-[#E2DDD4]/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#687078]">
                      <div>
                        <span>Source: </span>
                        <strong className="text-[#263F50]">{item.paperTitle}</strong>
                      </div>
                      {item.doi && (
                        <a
                          href={`https://doi.org/${item.doi}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#B65F48] hover:underline font-mono"
                        >
                          <span>{t('citation.doiLabel')}: {item.doi}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredEvidenceItems.length === 0 && (
                <div className="text-center py-12 text-xs text-[#687078] bg-[#F5F0E8]/40 rounded-2xl border border-dashed border-[#E2DDD4]">
                  No evidence items match the selected filter.
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: CITATION RELATIONSHIPS (Paper-to-Paper Network & Reference List)    */}
      {/* ========================================================================= */}
      {activeTab === 'citation_network' && (
        <div className="space-y-6">
          
          {/* Main Network Graph & References Split */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left 2 Cols: Interactive Circular Topology Network */}
            <div className="lg:col-span-2 bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="font-editorial text-lg font-bold text-[#263F50]">
                      Directed Citation Network
                    </h2>
                    <p className="text-xs text-[#687078]">
                      Verified directional citation links between publications loaded in your library.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#687078] bg-[#F5F0E8] px-2.5 py-1 rounded-lg border border-[#E2DDD4]">
                    {filteredPapersForNetwork.length} Nodes • {citationLinks.length} Directed Links
                  </span>
                </div>

                {/* SVG Visual Network */}
                <div className="relative bg-[#F5F0E8]/60 border border-[#E2DDD4] rounded-2xl h-[460px] overflow-hidden flex items-center justify-center">
                  {filteredPapersForNetwork.length === 0 ? (
                    <div className="text-center p-8">
                      <p className="text-xs text-[#687078]">No papers match the current filters.</p>
                    </div>
                  ) : (
                    <svg
                      className={`w-full h-full select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                      viewBox="0 0 720 480"
                      onMouseDown={handleMouseDown}
                      onMouseMove={handleMouseMove}
                      onMouseUp={handleMouseUp}
                      onMouseLeave={handleMouseUp}
                      onTouchStart={handleTouchStart}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      style={{
                        transform: `scale(${zoomLevel}) translate(${panOffset.x}px, ${panOffset.y}px)`,
                        transformOrigin: 'center center',
                        transition: isDragging ? 'none' : 'transform 0.15s ease-out'
                      }}
                    >
                      <defs>
                        <marker
                          id="networkArrowhead"
                          markerWidth="8"
                          markerHeight="8"
                          refX="18"
                          refY="4"
                          orient="auto"
                        >
                          <polygon points="0 0, 8 4, 0 8" fill="#B65F48" />
                        </marker>
                      </defs>

                      {/* Directed Citation Edges */}
                      {citationLinks.map((link, idx) => {
                        const start = nodePositions[link.sourceId];
                        const end = nodePositions[link.targetId];
                        if (!start || !end) return null;

                        const isSelected = selectedEdge === link;
                        const dx = end.x - start.x;
                        const dy = end.y - start.y;
                        const qx = (start.x + end.x) / 2 - dy * 0.15;
                        const qy = (start.y + end.y) / 2 + dx * 0.15;

                        return (
                          <g key={idx} className="cursor-pointer" onClick={() => setSelectedEdge(link)}>
                            <path
                              d={`M ${start.x} ${start.y} Q ${qx} ${qy} ${end.x} ${end.y}`}
                              fill="none"
                              stroke={isSelected ? '#B65F48' : '#263F50'}
                              strokeWidth={isSelected ? '3' : '2'}
                              strokeDasharray={isSelected ? 'none' : '4,2'}
                              markerEnd="url(#networkArrowhead)"
                              opacity={isSelected ? 1 : 0.75}
                            />
                            {/* Hit-box */}
                            <path
                              d={`M ${start.x} ${start.y} Q ${qx} ${qy} ${end.x} ${end.y}`}
                              fill="none"
                              stroke="transparent"
                              strokeWidth="14"
                            />
                          </g>
                        );
                      })}

                      {/* Paper Nodes */}
                      {filteredPapersForNetwork.map((paper) => {
                        const pos = nodePositions[paper.id];
                        if (!pos) return null;
                        const isSelected = selectedPaper?.id === paper.id;
                        const label = `${paper.authors[0]?.split(' ')[0] || 'Author'} (${paper.year})`;

                        const r = pos.r || 26;
                        const fontSize = pos.fontSize || 10;

                        return (
                          <g
                            key={paper.id}
                            transform={`translate(${pos.x}, ${pos.y})`}
                            onClick={() => handlePaperSelect(paper)}
                            className="cursor-pointer transition-transform"
                          >
                            {/* Outer Glow on Selected */}
                            {isSelected && (
                              <circle r={r + 8} fill="#B65F48" opacity="0.2" />
                            )}

                            {/* Node Circle */}
                            <circle
                              r={r}
                              fill={isSelected ? '#263F50' : '#FFFFFF'}
                              stroke={isSelected ? '#B65F48' : '#263F50'}
                              strokeWidth={isSelected ? '3' : '2'}
                            />

                            {/* Node Year */}
                            <text
                              textAnchor="middle"
                              dy=".3em"
                              fontSize={fontSize}
                              fontFamily="monospace"
                              fontWeight="bold"
                              fill={isSelected ? '#FFFFFF' : '#263F50'}
                            >
                              {paper.year}
                            </text>

                            {/* Title text banner below */}
                            <text
                              textAnchor="middle"
                              y={r + 15}
                              fontSize={fontSize}
                              fontFamily="Newsreader, serif"
                              fontWeight="bold"
                              fill="#263F50"
                              className="select-none"
                            >
                              {label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>
              </div>

              {/* Edge details callout if an arrow is clicked */}
              {selectedEdge && (
                <div className="mt-4 p-4 bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2 text-[#B65F48] font-bold mb-1">
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Verified Citation Link Context</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#DCE5DE] text-[#263F50]">
                        {selectedEdge.citationIntent}
                      </span>
                    </div>
                    <p className="text-[#30363B] font-medium leading-relaxed">
                      "{selectedEdge.citationContext}"
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedEdge(null)}
                    className="text-[#687078] hover:text-[#263F50] p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {citationLinks.length === 0 && filteredPapersForNetwork.length > 0 && (
                <div className="mt-3 p-3 bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl text-[11px] text-[#687078] flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#263F50] shrink-0" />
                  <span>
                    No cross-publication citations exist between papers in your active library. Directed citation edges connect publications that cite one another within this collection. External bibliographic citations are cataloged in the Reference Registry on the right.
                  </span>
                </div>
              )}

              {/* Network Legend */}
              <div className="mt-4 pt-3 border-t border-[#E2DDD4] flex flex-wrap items-center justify-between text-xs text-[#687078] gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#263F50]">Network Legend:</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-[#263F50]" /> Paper Node
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-6 h-0.5 border-t-2 border-dashed border-[#B65F48]" /> Directed Citation (Citing &rarr; Cited)
                  </span>
                </div>
                <span className="text-[11px]">Click nodes to select paper</span>
              </div>
            </div>

            {/* Right Col: Selected Paper's Parsed References List */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              {selectedPaper ? (
                <div className="space-y-4">
                  <div className="pb-3 border-b border-[#E2DDD4]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                      Bibliographic Reference Registry
                    </span>
                    <h3 className="font-editorial text-lg font-bold text-[#263F50] leading-snug">
                      {selectedPaper.title}
                    </h3>
                    <p className="text-xs text-[#687078] mt-1 font-medium">
                      {selectedPaper.authors.join(', ')} • <span className="font-mono text-[#263F50] font-bold">{selectedPaper.year}</span>
                    </p>
                  </div>

                  {/* Reference Header & Re-scan */}
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#263F50] flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Extracted References ({paperReferences.length})</span>
                    </h4>
                    <button
                      onClick={handleManualReScan}
                      className="text-[10px] font-bold text-[#B65F48] hover:underline flex items-center gap-1"
                      title={t('citation.reparseReferences')}
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>{t('citation.reparseReferences')}</span>
                    </button>
                  </div>

                  {manualRescanFeedback && (
                    <div className="p-2.5 bg-[#DCE5DE]/60 border border-[#263F50]/20 rounded-xl text-[11px] text-[#263F50] font-medium">
                      {manualRescanFeedback}
                    </div>
                  )}

                  {/* References Scrollable List */}
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {paperReferences.map((ref, idx) => (
                      <div
                        key={ref.id || `ref-${idx}`}
                        className={`p-3 rounded-xl border text-xs transition ${
                          ref.isVerifiedInLibrary
                            ? 'bg-[#DCE5DE]/40 border-[#263F50]/40'
                            : 'bg-[#F5F0E8]/50 border-[#E2DDD4]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <span className="font-bold text-[#263F50] leading-snug">
                            {idx + 1}. {ref.title}
                          </span>
                          {ref.isVerifiedInLibrary && (
                            <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 rounded bg-[#263F50] text-white shrink-0">
                              {t('citation.verifiedLibrary')}
                            </span>
                          )}
                        </div>

                        <div className="text-[10px] text-[#687078]">
                          {ref.authors[0]} et al. ({ref.year}) • {ref.journal}
                        </div>

                        {ref.doi && (
                          <div className="mt-1">
                            <a
                              href={`https://doi.org/${ref.doi}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] font-mono text-[#B65F48] hover:underline"
                            >
                              <span>DOI:{ref.doi}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        )}

                        {ref.citationContext && (
                          <p className="mt-1.5 text-[11px] text-[#30363B] font-serif italic bg-[#FFFFFF] p-2 rounded-lg border border-[#E2DDD4]/60">
                            "{ref.citationContext}"
                          </p>
                        )}
                      </div>
                    ))}

                    {/* Helpful scientific explanation when 0 references are parsed */}
                    {paperReferences.length === 0 && (
                      <div className="p-5 text-center text-xs bg-[#F5F0E8]/70 border border-[#E2DDD4] rounded-2xl space-y-3">
                        <AlertCircle className="w-6 h-6 text-[#B65F48] mx-auto" />
                        <div>
                          <h5 className="font-bold text-[#263F50] mb-1">
                            {t('citation.noReferencesTitle')}
                          </h5>
                          <p className="text-[11px] text-[#687078] leading-relaxed">
                            {t('citation.noReferencesDesc')}
                          </p>
                        </div>
                        <button
                          onClick={() => setIsInspectReferencesModalOpen(true)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#263F50] text-white hover:bg-[#1D313F] transition shadow-sm"
                        >
                          {t('citation.inspectRawReferences')}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Jump to Analysis */}
                  <div className="pt-3 border-t border-[#E2DDD4] flex justify-end">
                    <button
                      onClick={() => {
                        onSelectPaper(selectedPaper);
                        onNavigate('paper-analysis');
                      }}
                      className="flex items-center gap-1.5 text-xs font-bold text-[#B65F48] hover:text-[#9E523E]"
                    >
                      <span>Open Deep Paper Analysis</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-xs text-[#687078]">
                  Select a paper node from the graph to inspect bibliographic citations.
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* DRAWER / MODAL: Inspect Passage in Manuscript Context                     */}
      {/* ========================================================================= */}
      {inspectingEvidence && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectingEvidence(null);
          }}
        >
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative my-auto">
            
            {/* Modal Header */}
            <div className="p-6 border-b border-[#E2DDD4] flex items-center justify-between bg-[#F5F0E8]/40">
              <div className="flex items-center gap-2">
                <Quote className="w-4 h-4 text-[#B65F48]" />
                <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                  Verbatim Manuscript Evidence Inspector
                </h3>
              </div>
              <button
                onClick={() => setInspectingEvidence(null)}
                className="text-[#687078] hover:text-[#263F50] p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              
              {/* Claim Title */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                  Extracted Scientific Claim / Finding
                </span>
                <p className="font-editorial text-base font-bold text-[#263F50] leading-snug">
                  {inspectingEvidence.claim}
                </p>
              </div>

              {/* Status and Location */}
              <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
                {inspectingEvidence.verificationStatus === 'verified_in_text' ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-[#DCE5DE] text-[#263F50]">
                    <CheckCircle2 className="w-3 h-3 text-[#263F50]" />
                    <span>Verified Match in Full Text</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-[#FEE2E2] text-[#B65F48]">
                    <AlertTriangle className="w-3 h-3 text-[#B65F48]" />
                    <span>Verbatim Match Unconfirmed in Text</span>
                  </span>
                )}
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4]">
                  Location: {inspectingEvidence.location}
                </span>
                {inspectingEvidence.doi && (
                  <a
                    href={`https://doi.org/${inspectingEvidence.doi}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[10px] font-mono text-[#B65F48] hover:underline"
                  >
                    <span>DOI:{inspectingEvidence.doi}</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>

              {/* Verbatim Supporting Passage */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1.5">
                  Supporting Passage
                </span>
                <div className="p-4 rounded-xl bg-[#F5F0E8] border border-[#E2DDD4] text-xs font-serif leading-relaxed text-[#30363B] italic">
                  "{inspectingEvidence.supportingQuote}"
                </div>
              </div>

              {/* Context in Surrounding Text if located */}
              {inspectingSnippetContext && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#263F50] block mb-1.5 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Surrounding Manuscript Paragraph Context</span>
                  </span>
                  <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#263F50]/30 text-xs leading-relaxed font-mono text-[#30363B] whitespace-pre-wrap">
                    ...{inspectingSnippetContext}...
                  </div>
                </div>
              )}

              {/* Caveats */}
              {inspectingEvidence.caveats && (
                <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/30 text-xs text-[#92400E]">
                  <strong>Audit Notes & Caveats:</strong> {inspectingEvidence.caveats}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#E2DDD4] flex justify-end bg-[#F5F0E8]/40">
              <button
                onClick={() => setInspectingEvidence(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#263F50] text-white hover:bg-[#1D313F] transition shadow-sm"
              >
                Close Inspector
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: Inspect Manuscript Text for Potential References                   */}
      {/* ========================================================================= */}
      {isInspectReferencesModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsInspectReferencesModalOpen(false);
          }}
        >
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative my-auto">
            
            <div className="p-6 border-b border-[#E2DDD4] flex items-center justify-between bg-[#F5F0E8]/40">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#263F50]" />
                <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                  Manuscript Reference Excerpt Inspector
                </h3>
              </div>
              <button
                onClick={() => setIsInspectReferencesModalOpen(false)}
                className="text-[#687078] hover:text-[#263F50] p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <p className="text-xs text-[#687078] leading-relaxed">
                Scanning manuscript text for potential author-year citation patterns, bracketed numbering, or DOI links:
              </p>

              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {potentialReferenceSnippets.map((snippet, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#F5F0E8]/70 border border-[#E2DDD4] text-xs font-mono">
                    <span className="text-[10px] text-[#B65F48] font-bold block mb-1">
                      Line {snippet.index}:
                    </span>
                    <p className="text-[#30363B] leading-relaxed">
                      {snippet.line}
                    </p>
                  </div>
                ))}

                {potentialReferenceSnippets.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#687078] bg-[#F5F0E8]/30 rounded-xl">
                    No citation-like lines identified in the text snippet. This document may be a brief summary or cell assay protocol without formal academic references.
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-[#E2DDD4] flex items-center justify-between bg-[#F5F0E8]/40">
              <span className="text-[11px] text-[#687078]">
                Found {potentialReferenceSnippets.length} potential citation lines
              </span>
              <button
                onClick={() => setIsInspectReferencesModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#263F50] text-white hover:bg-[#1D313F] transition shadow-sm"
              >
                Done
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
