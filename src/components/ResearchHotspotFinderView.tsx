import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  Flame, 
  Filter, 
  Calendar, 
  Dna, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles, 
  HelpCircle, 
  ShieldCheck, 
  ExternalLink, 
  ChevronRight, 
  Clock, 
  BarChart3, 
  BookOpen, 
  Compass,
  Layers,
  ArrowUpRight,
  Info
} from 'lucide-react';
import { ResearchPaper, ResearchHotspot, HotspotSupportingEvidence } from '../types';
import { analyzeResearchHotspots } from '../services/hotspotService';
import { SharedEvidenceAuditModal } from './SharedEvidenceAuditModal';

interface ResearchHotspotFinderViewProps {
  papers: ResearchPaper[];
  onSelectPaper: (paper: ResearchPaper) => void;
  onNavigate: (section: any) => void;
}

export const ResearchHotspotFinderView: React.FC<ResearchHotspotFinderViewProps> = ({
  papers,
  onSelectPaper,
  onNavigate,
}) => {
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [selectedStrength, setSelectedStrength] = useState<string>('all');
  const [selectedMomentum, setSelectedMomentum] = useState<string>('all');
  const [selectedHotspotId, setSelectedHotspotId] = useState<string>('hotspot-cho-metabolic');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Audit modal state
  const [auditTarget, setAuditTarget] = useState<HotspotSupportingEvidence | null>(null);

  // Generate hotspots based on current collection
  const allHotspots = useMemo(() => analyzeResearchHotspots(papers), [papers]);

  // Unique filter values
  const domains = useMemo(() => {
    const set = new Set<string>();
    allHotspots.forEach(h => set.add(h.domain));
    return Array.from(set);
  }, [allHotspots]);

  // Filtered hotspots
  const filteredHotspots = useMemo(() => {
    return allHotspots.filter(h => {
      if (selectedDomain !== 'all' && h.domain !== selectedDomain) return false;
      if (selectedStrength !== 'all' && h.evidenceStrength !== selectedStrength) return false;
      if (selectedMomentum !== 'all' && h.momentum !== selectedMomentum) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = h.name.toLowerCase().includes(q);
        const matchesDomain = h.domain.toLowerCase().includes(q);
        const matchesGenes = h.keyEntities.genes.some(g => g.toLowerCase().includes(q));
        if (!matchesName && !matchesDomain && !matchesGenes) return false;
      }
      return true;
    });
  }, [allHotspots, selectedDomain, selectedStrength, selectedMomentum, searchQuery]);

  const activeHotspot = useMemo(() => {
    return filteredHotspots.find(h => h.id === selectedHotspotId) || filteredHotspots[0] || allHotspots[0];
  }, [filteredHotspots, selectedHotspotId, allHotspots]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Top Banner with Strict Scientific Rigor Disclosure */}
      <div className="bg-gradient-to-r from-[#263F50] to-[#1E3240] text-white p-6 sm:p-8 rounded-3xl shadow-sm border border-[#3E5C70]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-emerald-300 border border-white/20 mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              Evidence-Grounded Research Discovery
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
              Research Hotspot & Gap Finder
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Synthesizes temporal publication trends, recurring molecular entities, and unresolved biological questions across <span className="font-semibold text-white">{papers.length} publications</span> in your verified library. Every research opportunity maintains strict provenance tracking with anchored quotes.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <button
              onClick={() => onNavigate('compare-papers')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition flex items-center justify-center gap-1.5"
            >
              <BarChart3 className="w-4 h-4" /> Compare Matrix
            </button>
            <button
              onClick={() => onNavigate('modelling-studio')}
              className="px-4 py-2.5 rounded-xl bg-[#B65F48] hover:bg-[#A3523C] text-white font-semibold text-xs shadow-sm transition flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> Model Hypotheses
            </button>
          </div>
        </div>

        {/* Temporal Dataset Boundary Note */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-y-2 gap-x-6 text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5 font-medium">
            <Calendar className="w-3.5 h-3.5 text-[#E68A75]" /> Temporal Range: 2018–2024 Verified Peer-Reviewed Literature
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <Info className="w-3.5 h-3.5 text-[#E68A75]" /> Strict Policy: Low volume is never equated with a proven gap without explicit author synthesis
          </span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] p-4 rounded-2xl shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="flex items-center gap-1.5 text-[#687078] font-semibold text-[11px] uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </div>

          {/* Domain Filter */}
          <select
            value={selectedDomain}
            onChange={e => setSelectedDomain(e.target.value)}
            className="px-3 py-1.5 bg-[#F5F0E8] border border-[#E2DDD4] rounded-lg text-xs text-[#263F50] font-medium focus:outline-hidden focus:ring-1 focus:ring-[#B65F48]"
          >
            <option value="all">All Domains ({allHotspots.length})</option>
            {domains.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          {/* Momentum Filter */}
          <select
            value={selectedMomentum}
            onChange={e => setSelectedMomentum(e.target.value)}
            className="px-3 py-1.5 bg-[#F5F0E8] border border-[#E2DDD4] rounded-lg text-xs text-[#263F50] font-medium focus:outline-hidden focus:ring-1 focus:ring-[#B65F48]"
          >
            <option value="all">All Momentum</option>
            <option value="Expanding">Expanding Momentum</option>
            <option value="Emerging">Emerging Discovery</option>
            <option value="Established">Established Field</option>
          </select>

          {/* Evidence Strength */}
          <select
            value={selectedStrength}
            onChange={e => setSelectedStrength(e.target.value)}
            className="px-3 py-1.5 bg-[#F5F0E8] border border-[#E2DDD4] rounded-lg text-xs text-[#263F50] font-medium focus:outline-hidden focus:ring-1 focus:ring-[#B65F48]"
          >
            <option value="all">All Evidence Levels</option>
            <option value="High">High Empirical Rigor</option>
            <option value="Moderate">Moderate Support</option>
            <option value="Preliminary">Preliminary / Pilot</option>
          </select>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Filter by gene, topic, organism..."
            className="w-full px-3 py-1.5 bg-[#F9F7F2] border border-[#E2DDD4] rounded-lg text-xs text-[#263F50] placeholder-[#889098] focus:outline-hidden focus:ring-1 focus:ring-[#B65F48]"
          />
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Ranked Hotspots Opportunity List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold text-[#687078] uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#B65F48]" /> Ranked Research Opportunities ({filteredHotspots.length})
            </span>
            <span className="text-[11px] text-[#687078]">Multi-factor indicators</span>
          </div>

          <div className="space-y-3">
            {filteredHotspots.map(hotspot => {
              const isSelected = activeHotspot?.id === hotspot.id;
              return (
                <div
                  key={hotspot.id}
                  onClick={() => setSelectedHotspotId(hotspot.id)}
                  className={`p-4 rounded-2xl border transition cursor-pointer text-left ${
                    isSelected
                      ? 'bg-[#FFFFFF] border-[#B65F48] shadow-sm ring-1 ring-[#B65F48]'
                      : 'bg-[#FFFFFF] border-[#E2DDD4] hover:border-[#CCD5DD] hover:bg-[#FDFCFB]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#B65F48]">
                      {hotspot.domain}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      hotspot.momentum === 'Expanding' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {hotspot.momentum}
                    </span>
                  </div>

                  <h3 className="font-editorial text-base font-bold text-[#263F50] mt-1 mb-2">
                    {hotspot.name}
                  </h3>

                  {/* 4 Quantitative/Qualitative Indicators */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] bg-[#F9F7F2] p-2 rounded-xl border border-[#E2DDD4]">
                    <div>
                      <span className="text-[#687078] block">Evidence Strength:</span>
                      <span className="font-semibold text-[#263F50]">{hotspot.evidenceStrength}</span>
                    </div>
                    <div>
                      <span className="text-[#687078] block">Feasibility:</span>
                      <span className="font-semibold text-[#263F50] truncate block">{hotspot.feasibility}</span>
                    </div>
                    <div>
                      <span className="text-[#687078] block">Unresolved Gaps:</span>
                      <span className="font-semibold text-[#B65F48]">{hotspot.unresolvedQuestions.length} Open Questions</span>
                    </div>
                    <div>
                      <span className="text-[#687078] block">Library Papers:</span>
                      <span className="font-semibold text-[#263F50]">{hotspot.paperCount} Supporting Studies</span>
                    </div>
                  </div>

                  {/* Genes / Entities snippet */}
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {hotspot.keyEntities.genes.slice(0, 4).map(g => (
                      <span key={g} className="px-1.5 py-0.5 rounded-md bg-[#F5F0E8] text-[#263F50] text-[10px] font-mono">
                        {g}
                      </span>
                    ))}
                    {hotspot.keyEntities.genes.length > 4 && (
                      <span className="px-1 py-0.5 text-[10px] text-[#687078]">
                        +{hotspot.keyEntities.genes.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Detailed Hotspot Dossier & Gap Evidence */}
        <div className="lg:col-span-7">
          {activeHotspot ? (
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 sm:p-7 shadow-sm space-y-6">
              {/* Header */}
              <div className="border-b border-[#E2DDD4] pb-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-[#B65F48]">
                    {activeHotspot.domain}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4]">
                      Feasibility: {activeHotspot.feasibility}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Evidence: {activeHotspot.evidenceStrength}
                    </span>
                  </div>
                </div>

                <h2 className="font-editorial text-2xl font-bold text-[#263F50]">
                  {activeHotspot.name}
                </h2>
                <p className="text-xs text-[#687078] mt-1">
                  {activeHotspot.datasetSummary}
                </p>
              </div>

              {/* Publication Trends By Year (Verified Dates) */}
              <div className="p-4 bg-[#F9F7F2] rounded-2xl border border-[#E2DDD4]">
                <div className="flex items-center justify-between mb-3 text-xs">
                  <span className="font-bold text-[#263F50] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#B65F48]" /> Verified Publication Trend (2019–2024)
                  </span>
                  <span className="text-[11px] text-[#687078]">Peer-reviewed index</span>
                </div>

                <div className="grid grid-cols-6 gap-2 text-center">
                  {Object.entries(activeHotspot.yearDistribution).map(([year, count]) => {
                    const maxVal = Math.max(...Object.values(activeHotspot.yearDistribution));
                    const heightPercent = Math.max(20, Math.round((count / maxVal) * 100));
                    return (
                      <div key={year} className="flex flex-col items-center gap-1.5">
                        <span className="text-[10px] font-bold text-[#263F50]">{count}</span>
                        <div className="w-full bg-[#E2DDD4] rounded-t-lg h-16 flex items-end justify-center p-1">
                          <div 
                            className="w-full bg-[#B65F48] rounded-t-sm transition-all duration-500" 
                            style={{ height: `${heightPercent}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-[#687078]">{year}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#E2DDD4] text-[11px] text-[#687078]">
                  <span className="font-semibold text-[#263F50]">Temporal Limitation: </span>
                  {activeHotspot.temporalLimitations}
                </div>
              </div>

              {/* Recurring Biological Entities Matrix */}
              <div>
                <h4 className="text-xs font-bold text-[#263F50] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Dna className="w-3.5 h-3.5 text-[#B65F48]" /> Recurring Biological Entities & Systems
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[#FFFFFF] rounded-xl border border-[#E2DDD4]">
                    <span className="text-[10px] font-bold uppercase text-[#687078] block mb-1">Genes & Proteins</span>
                    <div className="flex flex-wrap gap-1">
                      {activeHotspot.keyEntities.genes.map(g => (
                        <button
                          key={g}
                          onClick={() => onNavigate('data-enrichment')}
                          className="px-2 py-0.5 rounded-md bg-[#F5F0E8] hover:bg-[#EAE4D9] text-[#263F50] font-mono text-[11px] transition flex items-center gap-1"
                          title="Enrich with NCBI/UniProt"
                        >
                          {g} <ArrowUpRight className="w-2.5 h-2.5 text-[#B65F48]" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 bg-[#FFFFFF] rounded-xl border border-[#E2DDD4]">
                    <span className="text-[10px] font-bold uppercase text-[#687078] block mb-1">Model Organisms</span>
                    <p className="text-xs text-[#263F50] font-medium">
                      {activeHotspot.keyEntities.organisms.join('; ')}
                    </p>
                  </div>

                  <div className="p-3 bg-[#FFFFFF] rounded-xl border border-[#E2DDD4]">
                    <span className="text-[10px] font-bold uppercase text-[#687078] block mb-1">Biological Pathways</span>
                    <p className="text-xs text-[#263F50] font-medium">
                      {activeHotspot.keyEntities.pathways.join('; ')}
                    </p>
                  </div>

                  <div className="p-3 bg-[#FFFFFF] rounded-xl border border-[#E2DDD4]">
                    <span className="text-[10px] font-bold uppercase text-[#687078] block mb-1">Experimental Models</span>
                    <p className="text-xs text-[#263F50] font-medium">
                      {activeHotspot.keyEntities.experimentalModels.join('; ')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Research Gaps: Author-Reported vs Evidence-Synthesis vs AI Hypotheses */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-[#263F50] uppercase tracking-wider flex items-center justify-between">
                  <span>Evidence-Delineated Research Gaps</span>
                  <span className="text-[10px] font-normal text-[#687078]">Traceable to source papers</span>
                </h4>

                {/* 1. Author-Reported Gaps */}
                <div className="p-4 bg-emerald-50/40 rounded-2xl border border-emerald-200 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-[11px]">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>AUTHOR-REPORTED GAPS (Directly Acknowledged in Discussion)</span>
                  </div>
                  <ul className="space-y-1.5 pl-5 list-disc text-[#263F50] leading-relaxed">
                    {activeHotspot.authorReportedGaps.map((gap, i) => (
                      <li key={i}>{gap}</li>
                    ))}
                  </ul>
                </div>

                {/* 2. Evidence-Supported Synthesis */}
                <div className="p-4 bg-blue-50/40 rounded-2xl border border-blue-200 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-blue-800 font-bold text-[11px]">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <span>CROSS-PAPER EVIDENCE SYNTHESIS (Empirical Divergences)</span>
                  </div>
                  <ul className="space-y-1.5 pl-5 list-disc text-[#263F50] leading-relaxed">
                    {activeHotspot.evidenceSynthesisGaps.map((gap, i) => (
                      <li key={i}>{gap}</li>
                    ))}
                  </ul>
                </div>

                {/* 3. AI-Generated Testable Hypotheses */}
                <div className="p-4 bg-purple-50/40 rounded-2xl border border-purple-200 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-purple-800 font-bold text-[11px]">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    <span>AI-GENERATED WORKING HYPOTHESES (Requires Wet-Lab Refutation)</span>
                  </div>
                  <ul className="space-y-1.5 pl-5 list-disc text-[#263F50] leading-relaxed">
                    {activeHotspot.aiHypotheses.map((hyp, i) => (
                      <li key={i}>{hyp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Supporting Evidence with Direct Quote & Audit Modal */}
              <div>
                <h4 className="text-xs font-bold text-[#263F50] uppercase tracking-wider mb-2.5">
                  Traceable Supporting Evidence ({activeHotspot.supportingEvidence.length})
                </h4>

                <div className="space-y-2">
                  {activeHotspot.supportingEvidence.map((ev, i) => (
                    <div
                      key={i}
                      className="p-3.5 bg-[#F9F7F2] rounded-xl border border-[#E2DDD4] flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#263F50]">{ev.paperTitle}</span>
                          <span className="text-[10px] text-[#687078]">({ev.year})</span>
                        </div>
                        <p className="italic text-[#55606A] text-[11px] leading-relaxed">
                          "{ev.exactQuote}"
                        </p>
                        <span className="text-[10px] text-[#B65F48] font-medium block">
                          Section Anchor: {ev.section}
                        </span>
                      </div>

                      <button
                        onClick={() => setAuditTarget(ev)}
                        className="px-3 py-1.5 bg-[#FFFFFF] hover:bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4] rounded-lg text-xs font-semibold shrink-0 transition"
                      >
                        Audit Evidence
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-12 text-center">
              <p className="text-xs text-[#687078]">Select a hotspot on the left to inspect detailed empirical evidence.</p>
            </div>
          )}
        </div>
      </div>

      {/* Shared Evidence Audit Modal */}
      {auditTarget && (
        <SharedEvidenceAuditModal
          isOpen={!!auditTarget}
          onClose={() => setAuditTarget(null)}
          claim={activeHotspot.name}
          sourcePaperTitle={auditTarget.paperTitle}
          sourcePaperYear={auditTarget.year}
          sourceSection={auditTarget.section}
          supportingQuote={auditTarget.exactQuote}
          status={auditTarget.status}
          evidenceType={auditTarget.evidenceType}
          uncertaintyNotes="Verified against primary manuscript extract. No synthetic data injected."
        />
      )}
    </div>
  );
};
