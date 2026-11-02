import React, { useState, useEffect, useMemo } from 'react';
import { 
  Orbit, 
  Search, 
  Filter, 
  BookOpen, 
  ExternalLink, 
  CheckCircle2, 
  Sparkles, 
  Layers, 
  Info, 
  RotateCcw, 
  Sliders, 
  Tag, 
  Calendar, 
  Dna,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { ResearchPaper, SemanticSearchResult, SemanticPassage } from '../types';
import { searchSemanticEmbeddings, extractPassagesFromPaper } from '../services/semanticSearchService';
import { SharedEvidenceAuditModal } from './SharedEvidenceAuditModal';

interface SemanticEmbeddingExplorerViewProps {
  papers: ResearchPaper[];
  onSelectPaper?: (paper: ResearchPaper) => void;
  onNavigate?: (section: any) => void;
}

export const SemanticEmbeddingExplorerView: React.FC<SemanticEmbeddingExplorerViewProps> = ({
  papers,
  onSelectPaper,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('lactate accumulation in continuous mammalian perfusion');
  const [selectedCluster, setSelectedCluster] = useState<string>('all');
  const [yearMin, setYearMin] = useState<number>(2018);
  const [yearMax, setYearMax] = useState<number>(2024);
  const [selectedGene, setSelectedGene] = useState<string>('all');
  const [results, setResults] = useState<SemanticSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [selectedPassage, setSelectedPassage] = useState<SemanticPassage | null>(null);

  // Extract all passages for 2D conceptual scatter plot
  const allPassages = useMemo(() => {
    const list: SemanticPassage[] = [];
    papers.forEach(p => {
      list.push(...extractPassagesFromPaper(p));
    });
    return list;
  }, [papers]);

  const uniqueGenes = useMemo(() => {
    const set = new Set<string>();
    allPassages.forEach(p => p.genes.forEach(g => set.add(g)));
    return Array.from(set);
  }, [allPassages]);

  const handleSearch = async () => {
    setIsSearching(true);
    try {
      const res = await searchSemanticEmbeddings(searchQuery, papers, {
        cluster: selectedCluster,
        yearMin,
        yearMax,
        gene: selectedGene
      });
      setResults(res);
      if (res.length > 0 && !selectedPassage) {
        setSelectedPassage(res[0].passage);
      }
    } catch (err) {
      console.error('Semantic search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, [papers]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#1B3242] to-[#263F50] text-white p-6 sm:p-8 rounded-3xl shadow-sm border border-[#2E4E65]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-emerald-300 border border-white/20 mb-3">
              <Orbit className="w-3.5 h-3.5" />
              High-Dimensional Vector Embedding Retrieval
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
              Semantic Research Embedding Explorer
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Explore passages and literature context via dense semantic vector representations. Retrieve relevant methodological passages and empirical claims across wording variations, mapped into 2D conceptual clusters.
            </p>
          </div>

          <div className="p-4 bg-white/10 rounded-2xl border border-white/15 text-xs text-slate-200 space-y-1 shrink-0">
            <div className="flex items-center gap-2 font-bold text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Vector Space Status
            </div>
            <div>Indexed Passages: <span className="font-mono font-bold text-white">{allPassages.length}</span></div>
            <div>Active Papers: <span className="font-mono font-bold text-white">{papers.length}</span></div>
          </div>
        </div>

        {/* Scientific Precision Warning Banner */}
        <div className="mt-5 pt-4 border-t border-white/10 flex items-start gap-2 text-[11px] text-amber-200 leading-relaxed">
          <Info className="w-4 h-4 shrink-0 text-amber-300 mt-0.5" />
          <span>
            <strong className="text-white">Scientific Semantic Principle:</strong> Cosine similarity scores reflect proximity in vector embedding space. High semantic similarity indicates topical or conceptual relatedness, and <em className="underline">must not be conflated with empirical agreement, causal proof, or scientific validity</em>.
          </span>
        </div>
      </div>

      {/* Search & Multi-Parameter Filter Controls */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] p-5 rounded-2xl shadow-2xs space-y-4 text-xs">
        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#889098] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSearch(); }}
              placeholder="Ask a conceptual biological question or enter keyword phrases..."
              className="w-full pl-9 pr-4 py-2.5 bg-[#F9F7F2] border border-[#E2DDD4] rounded-xl text-xs text-[#263F50] placeholder-[#889098] focus:outline-hidden focus:ring-1 focus:ring-[#B65F48]"
            />
          </div>

          <button
            onClick={handleSearch}
            disabled={isSearching}
            className="px-5 py-2.5 bg-[#B65F48] hover:bg-[#A3523C] text-white font-semibold rounded-xl text-xs shadow-sm transition flex items-center justify-center gap-2 shrink-0"
          >
            <Orbit className="w-3.5 h-3.5" />
            <span>Search Vectors</span>
          </button>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#E2DDD4]">
          <div className="flex items-center gap-1.5 text-[#687078] font-semibold text-[11px] uppercase">
            <Filter className="w-3.5 h-3.5" /> Filters:
          </div>

          {/* Cluster filter */}
          <select
            value={selectedCluster}
            onChange={e => setSelectedCluster(e.target.value)}
            className="px-3 py-1.5 bg-[#F5F0E8] border border-[#E2DDD4] rounded-lg text-xs text-[#263F50] font-medium"
          >
            <option value="all">All Conceptual Clusters</option>
            <option value="Mammalian Metabolic & Glycoengineering">Mammalian Metabolic & Glycoengineering</option>
            <option value="Cellular Immunotherapy & Genomic Editing">Cellular Immunotherapy & Genomic Editing</option>
            <option value="Biomaterials & 3D Tissue Biofabrication">Biomaterials & 3D Tissue Biofabrication</option>
            <option value="Stem Cell Bioprocess & Regenerative Lineages">Stem Cell Bioprocess & Regenerative Lineages</option>
          </select>

          {/* Gene filter */}
          <select
            value={selectedGene}
            onChange={e => setSelectedGene(e.target.value)}
            className="px-3 py-1.5 bg-[#F5F0E8] border border-[#E2DDD4] rounded-lg text-xs text-[#263F50] font-medium"
          >
            <option value="all">All Target Genes</option>
            {uniqueGenes.map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          {/* Year Range */}
          <div className="flex items-center gap-1.5 text-xs text-[#263F50] font-medium">
            <Calendar className="w-3.5 h-3.5 text-[#687078]" />
            <span>Year:</span>
            <input
              type="number"
              value={yearMin}
              onChange={e => setYearMin(parseInt(e.target.value) || 2018)}
              className="w-16 px-2 py-1 bg-[#F5F0E8] border border-[#E2DDD4] rounded-md text-xs font-mono"
            />
            <span>–</span>
            <input
              type="number"
              value={yearMax}
              onChange={e => setYearMax(parseInt(e.target.value) || 2024)}
              className="w-16 px-2 py-1 bg-[#F5F0E8] border border-[#E2DDD4] rounded-md text-xs font-mono"
            />
          </div>

          <button
            onClick={() => {
              setSelectedCluster('all');
              setSelectedGene('all');
              setYearMin(2018);
              setYearMax(2024);
              setSearchQuery('');
            }}
            className="text-[11px] text-[#B65F48] hover:underline ml-auto"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* 2D Conceptual Clustering Scatter Map */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2DDD4] pb-4">
          <div>
            <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#B65F48]" /> 2D Semantic Space Projection (PCA Neighborhoods)
            </h3>
            <p className="text-xs text-[#687078]">
              Passages mapped onto two principal conceptual axes. Click any node to inspect its exact manuscript passage.
            </p>
          </div>

          {/* Cluster Legend */}
          <div className="flex flex-wrap items-center gap-2 text-[10px]">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Bioprocess/CHO</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> CAR-T/Immuno</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> 3D Bioprinting</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-500" /> Stem Cells</span>
          </div>
        </div>

        {/* Interactive SVG Plot */}
        <div className="relative w-full h-64 sm:h-80 bg-[#F9F7F2] rounded-2xl border border-[#E2DDD4] overflow-hidden flex items-center justify-center p-4">
          {/* Axis lines */}
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-[#D2CBC0]" />
          <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-[#D2CBC0]" />

          <svg className="w-full h-full" viewBox="-1 -1 2 2" preserveAspectRatio="none">
            {allPassages.map((p, idx) => {
              const isSelected = selectedPassage?.id === p.id;
              let dotColor = '#10B981'; // emerald
              if (p.clusterLabel.includes('Immunotherapy')) dotColor = '#3B82F6'; // blue
              if (p.clusterLabel.includes('Biomaterials')) dotColor = '#F59E0B'; // amber
              if (p.clusterLabel.includes('Stem Cell')) dotColor = '#8B5CF6'; // purple

              return (
                <g key={p.id}>
                  <circle
                    cx={p.pcaX}
                    cy={p.pcaY}
                    r={isSelected ? 0.05 : 0.025}
                    fill={dotColor}
                    stroke={isSelected ? '#263F50' : '#FFFFFF'}
                    strokeWidth={isSelected ? 0.015 : 0.005}
                    className="cursor-pointer transition hover:opacity-80"
                    onClick={() => setSelectedPassage(p)}
                  >
                    <title>{`${p.paperTitle}\nSection: ${p.section}\nCluster: ${p.clusterLabel}`}</title>
                  </circle>
                </g>
              );
            })}
          </svg>

          {/* Coordinate corner badges */}
          <span className="absolute top-2 left-3 text-[10px] text-[#889098] font-mono">Top-Left: Mammalian Bioprocessing</span>
          <span className="absolute top-2 right-3 text-[10px] text-[#889098] font-mono">Top-Right: Cell Therapy & CAR-T</span>
          <span className="absolute bottom-2 left-3 text-[10px] text-[#889098] font-mono">Bottom-Left: 3D Tissue Biofabrication</span>
          <span className="absolute bottom-2 right-3 text-[10px] text-[#889098] font-mono">Bottom-Right: Stem Cell Differentiation</span>
        </div>
      </div>

      {/* Main Results Layout: Ranked Passages and Selected Passage Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Ranked Search Results */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="font-bold text-[#687078] uppercase tracking-wider">
              Ranked Retrieved Passages ({results.length})
            </span>
            <span className="text-[#687078] text-[11px]">Ranked by Cosine Similarity</span>
          </div>

          <div className="space-y-3">
            {results.map((res, index) => {
              const isSelected = selectedPassage?.id === res.passage.id;
              return (
                <div
                  key={res.passage.id}
                  onClick={() => setSelectedPassage(res.passage)}
                  className={`p-4 rounded-2xl border transition cursor-pointer text-left ${
                    isSelected
                      ? 'bg-[#FFFFFF] border-[#B65F48] shadow-sm ring-1 ring-[#B65F48]'
                      : 'bg-[#FFFFFF] border-[#E2DDD4] hover:border-[#CCD5DD] hover:bg-[#FDFCFB]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-semibold text-[#B65F48]">
                      {res.passage.section}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4]">
                      Cosine: {res.similarityScore.toFixed(3)}
                    </span>
                  </div>

                  <h4 className="font-editorial text-sm font-bold text-[#263F50] mb-1">
                    {res.passage.paperTitle} ({res.passage.year})
                  </h4>

                  <p className="text-xs text-[#55606A] line-clamp-3 leading-relaxed">
                    "{res.passage.text}"
                  </p>

                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#889098]">
                    <span>Cluster: <span className="font-medium text-[#263F50]">{res.passage.clusterLabel}</span></span>
                    <span className="text-[#B65F48] font-semibold flex items-center gap-0.5">
                      Inspect Passage <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}

            {results.length === 0 && !isSearching && (
              <div className="p-8 bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl text-center text-xs text-[#687078]">
                No passages met the similarity threshold for this query. Try broader keywords or adjust filters.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Selected Passage Inspector */}
        <div className="lg:col-span-6">
          {selectedPassage ? (
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-5 sticky top-6">
              <div className="border-b border-[#E2DDD4] pb-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4]">
                    Section: {selectedPassage.section}
                  </span>
                  <span className="text-xs font-semibold text-[#B65F48]">
                    {selectedPassage.journal} ({selectedPassage.year})
                  </span>
                </div>

                <h3 className="font-editorial text-xl font-bold text-[#263F50]">
                  {selectedPassage.paperTitle}
                </h3>
                <p className="text-xs text-[#687078] mt-1">
                  Authors: {selectedPassage.authors.join(', ')}
                </p>
              </div>

              {/* Verbatim Passage Box */}
              <div className="p-4 bg-[#F9F7F2] rounded-2xl border border-[#E2DDD4] space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block">
                  Anchored Manuscript Text
                </span>
                <p className="text-xs sm:text-sm text-[#263F50] leading-relaxed whitespace-pre-line font-serif">
                  "{selectedPassage.text}"
                </p>
              </div>

              {/* Key Biological Annotations */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-[#FFFFFF] rounded-xl border border-[#E2DDD4]">
                  <span className="text-[10px] font-bold uppercase text-[#687078] block mb-1">Detected Genes</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedPassage.genes.map(g => (
                      <span key={g} className="px-1.5 py-0.5 bg-[#F5F0E8] text-[#263F50] rounded text-[10px] font-mono">
                        {g}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3 bg-[#FFFFFF] rounded-xl border border-[#E2DDD4]">
                  <span className="text-[10px] font-bold uppercase text-[#687078] block mb-1">Model System</span>
                  <span className="text-xs text-[#263F50] font-medium block">
                    {selectedPassage.organisms.join(', ')}
                  </span>
                </div>
              </div>

              {/* Navigation to Full Paper */}
              <div className="pt-2 flex items-center justify-between">
                <span className="text-[11px] text-[#687078]">
                  Stable ID: <span className="font-mono">{selectedPassage.id}</span>
                </span>

                <button
                  onClick={() => {
                    const matchedPaper = papers.find(p => p.id === selectedPassage.paperId);
                    if (matchedPaper && onSelectPaper) {
                      onSelectPaper(matchedPaper);
                    }
                    if (onNavigate) {
                      onNavigate('paper-analysis');
                    }
                  }}
                  className="px-4 py-2 bg-[#263F50] hover:bg-[#1E3240] text-white rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" /> View Paper Workbench
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-12 text-center text-xs text-[#687078]">
              Select a passage on the left or click a dot in the 2D conceptual map to inspect.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
