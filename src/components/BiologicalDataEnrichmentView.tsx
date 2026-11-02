import React, { useState, useEffect } from 'react';
import { 
  Dna, 
  Search, 
  Database, 
  ExternalLink, 
  AlertTriangle, 
  CheckCircle2, 
  HelpCircle, 
  ShieldCheck, 
  Layers, 
  ArrowRight, 
  Sparkles, 
  Box, 
  FileText,
  Clock,
  RefreshCw
} from 'lucide-react';
import { ResearchPaper, EnrichedBiologicalEntity } from '../types';
import { enrichBiologicalEntity, VERIFIED_BENCHMARK_ENTITIES } from '../services/enrichmentService';

interface BiologicalDataEnrichmentViewProps {
  papers: ResearchPaper[];
  onSelectPaper?: (paper: ResearchPaper) => void;
  onNavigate?: (section: any) => void;
}

export const BiologicalDataEnrichmentView: React.FC<BiologicalDataEnrichmentViewProps> = ({
  papers,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('FUT8');
  const [selectedEntity, setSelectedEntity] = useState<EnrichedBiologicalEntity | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [history, setHistory] = useState<string[]>(['FUT8', 'LDHA', 'TRAC', 'CD19', 'TNNT2', 'Cas9', 'WNT3A']);

  // Extract all biological entities mentioned in the user's active papers
  const paperEntities = React.useMemo(() => {
    const list: Array<{ name: string; paperTitle: string; paperId: string }> = [];
    papers.forEach(p => {
      const molecules = p.analysis?.metadata?.targetMolecules || [];
      molecules.forEach(m => {
        if (!list.some(item => item.name.toLowerCase() === m.toLowerCase())) {
          list.push({ name: m, paperTitle: p.title, paperId: p.id });
        }
      });
    });
    return list;
  }, [papers]);

  const handlePerformEnrichment = async (queryTerm: string) => {
    if (!queryTerm.trim()) return;
    setIsLoading(true);

    try {
      // Find matching paper context if any
      const matched = paperEntities.find(p => p.name.toLowerCase() === queryTerm.toLowerCase());
      const res = await enrichBiologicalEntity(queryTerm, matched?.paperTitle, matched?.paperId);
      setSelectedEntity(res);

      if (!history.includes(queryTerm.toUpperCase())) {
        setHistory(prev => [queryTerm.toUpperCase(), ...prev.slice(0, 8)]);
      }
    } catch (err) {
      console.error('Enrichment failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handlePerformEnrichment('FUT8');
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#1B3A4B] to-[#263F50] text-white p-6 sm:p-8 rounded-3xl shadow-sm border border-[#2E546C]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-emerald-300 border border-white/20 mb-3">
              <Database className="w-3.5 h-3.5" />
              Live NCBI • UniProt • RCSB PDB Integration
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
              Biological Data Enrichment Engine
            </h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Resolve gene symbols, macromolecular complexes, and cellular pathways to stable identifiers from international repositories. We strictly report verifiable accessions, flag cross-species orthology ambiguities, and uphold a zero-fabrication standard.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handlePerformEnrichment(searchQuery)}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl bg-[#B65F48] hover:bg-[#A3523C] text-white font-semibold text-xs shadow-sm transition flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Query Authoritative DBs
            </button>
          </div>
        </div>
      </div>

      {/* Search and Entity Selection Bar */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] p-4 rounded-2xl shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[#889098] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handlePerformEnrichment(searchQuery); }}
              placeholder="Query gene symbol (e.g. FUT8, LDHA, TRAC, CD19, TNNT2, EGFR, Cas9)..."
              className="w-full pl-9 pr-4 py-2.5 bg-[#F9F7F2] border border-[#E2DDD4] rounded-xl text-xs text-[#263F50] placeholder-[#889098] focus:outline-hidden focus:ring-1 focus:ring-[#B65F48]"
            />
          </div>

          <button
            onClick={() => handlePerformEnrichment(searchQuery)}
            disabled={isLoading || !searchQuery.trim()}
            className="w-full sm:w-auto px-5 py-2.5 bg-[#263F50] hover:bg-[#1E3240] text-white rounded-xl text-xs font-semibold transition shrink-0 flex items-center justify-center gap-2"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search Databases</span>
          </button>
        </div>

        {/* Quick-Pick Entity Chips extracted from Papers */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E2DDD4]">
          <span className="text-[11px] font-bold text-[#687078] uppercase tracking-wider mr-1">
            Detected from Library:
          </span>
          {history.map(item => (
            <button
              key={item}
              onClick={() => {
                setSearchQuery(item);
                handlePerformEnrichment(item);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition ${
                searchQuery.toUpperCase() === item
                  ? 'bg-[#B65F48] text-white'
                  : 'bg-[#F5F0E8] text-[#263F50] hover:bg-[#EAE4D9]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Main Results Container */}
      {isLoading ? (
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-12 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#B65F48] animate-spin mx-auto" />
          <h3 className="font-editorial text-lg font-bold text-[#263F50]">
            Querying NCBI Gene, UniProtKB & RCSB PDB...
          </h3>
          <p className="text-xs text-[#687078]">
            Validating accession numbers, downloading 3D macromolecular references, and auditing taxonomy.
          </p>
        </div>
      ) : selectedEntity ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Authoritative Enriched Dossier */}
          <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 sm:p-7 shadow-sm space-y-6">
            {/* Title and Identification */}
            <div className="border-b border-[#E2DDD4] pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {selectedEntity.retrievalStatus === 'verified' ? 'Verified in International Registries' : 'Unresolved Query'}
                </span>

                <span className="text-xs text-[#687078] flex items-center gap-1 font-mono">
                  <Clock className="w-3.5 h-3.5" /> Retrieved: {selectedEntity.retrievalDate}
                </span>
              </div>

              <h2 className="font-editorial text-3xl font-bold text-[#263F50] flex items-center gap-3">
                <span>{selectedEntity.officialSymbol}</span>
                <span className="text-sm font-sans font-normal text-[#687078]">
                  ({selectedEntity.officialName})
                </span>
              </h2>

              <p className="text-xs text-[#263F50] font-medium mt-1">
                Organism: <span className="italic text-[#B65F48]">{selectedEntity.organismScientific}</span>
                {selectedEntity.taxId && <span className="text-[#687078] font-mono ml-1.5">(TaxID: {selectedEntity.taxId})</span>}
              </p>
            </div>

            {/* Cross-Species Orthology Mismatch Warning */}
            {selectedEntity.mismatchWarning && (
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex items-start gap-3 text-xs text-amber-900 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">Taxonomic & Orthology Caution:</span>
                  {selectedEntity.mismatchWarning}
                </div>
              </div>
            )}

            {/* Stable Registry Identifiers */}
            <div>
              <h4 className="text-xs font-bold text-[#263F50] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#B65F48]" /> Verified External Database Identifiers
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                {/* NCBI Gene */}
                <div className="p-3 bg-[#F9F7F2] rounded-xl border border-[#E2DDD4]">
                  <span className="text-[10px] font-bold text-[#687078] block">NCBI Gene ID</span>
                  {selectedEntity.ncbiGeneId ? (
                    <a
                      href={`https://www.ncbi.nlm.nih.gov/gene/${selectedEntity.ncbiGeneId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-bold text-[#B65F48] hover:underline flex items-center gap-1 mt-0.5"
                    >
                      {selectedEntity.ncbiGeneId} <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ) : (
                    <span className="text-[#889098] italic text-[11px]">Not mapped</span>
                  )}
                </div>

                {/* UniProtKB */}
                <div className="p-3 bg-[#F9F7F2] rounded-xl border border-[#E2DDD4]">
                  <span className="text-[10px] font-bold text-[#687078] block">UniProtKB Accession</span>
                  {selectedEntity.uniprotAccession ? (
                    <a
                      href={`https://www.uniprot.org/uniprotkb/${selectedEntity.uniprotAccession}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-bold text-[#B65F48] hover:underline flex items-center gap-1 mt-0.5"
                    >
                      {selectedEntity.uniprotAccession} <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ) : (
                    <span className="text-[#889098] italic text-[11px]">Unresolved</span>
                  )}
                </div>

                {/* Protein Mass */}
                <div className="p-3 bg-[#F9F7F2] rounded-xl border border-[#E2DDD4]">
                  <span className="text-[10px] font-bold text-[#687078] block">Molecular Mass</span>
                  <span className="font-mono font-bold text-[#263F50] mt-0.5 block">
                    {selectedEntity.molecularMass || 'N/A'}
                  </span>
                </div>

                {/* Sequence Length */}
                <div className="p-3 bg-[#F9F7F2] rounded-xl border border-[#E2DDD4]">
                  <span className="text-[10px] font-bold text-[#687078] block">Amino Acids</span>
                  <span className="font-mono font-bold text-[#263F50] mt-0.5 block">
                    {selectedEntity.sequenceLength ? `${selectedEntity.sequenceLength} aa` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {/* Functional Annotation & Subcellular Localization */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-[#263F50] uppercase tracking-wider">
                Functional Annotation & Physiological Role
              </h4>
              <p className="text-xs text-[#263F50] leading-relaxed bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4]">
                {selectedEntity.functionSummary}
              </p>

              {selectedEntity.subcellularLocation && selectedEntity.subcellularLocation.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[11px] font-bold text-[#687078] uppercase mr-1">
                    Subcellular Localization:
                  </span>
                  {selectedEntity.subcellularLocation.map(loc => (
                    <span key={loc} className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#E2DDD4] text-[#263F50] font-medium text-[11px]">
                      {loc}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* RCSB PDB Macromolecular 3D Structures */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-bold text-[#263F50] uppercase tracking-wider flex items-center gap-1.5">
                  <Box className="w-3.5 h-3.5 text-[#B65F48]" /> Macromolecular 3D Structures (RCSB PDB)
                </h4>
                {selectedEntity.alphafoldAvailable && (
                  <a
                    href={selectedEntity.uniprotAccession ? `https://alphafold.ebi.ac.uk/entry/${selectedEntity.uniprotAccession}` : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-[#B65F48] font-semibold hover:underline flex items-center gap-1"
                  >
                    AlphaFold 3D Structure Available <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}
              </div>

              {selectedEntity.pdbStructures && selectedEntity.pdbStructures.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {selectedEntity.pdbStructures.map(pdb => (
                    <div
                      key={pdb.pdbId}
                      className="p-3.5 bg-[#FFFFFF] rounded-xl border border-[#E2DDD4] flex items-start justify-between gap-2 shadow-2xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-[#B65F48]">
                            PDB: {pdb.pdbId}
                          </span>
                          {pdb.resolution && (
                            <span className="px-1.5 py-0.5 rounded-sm bg-[#F5F0E8] text-[#263F50] text-[10px] font-mono">
                              {pdb.resolution}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#263F50] mt-1 font-medium">
                          {pdb.title}
                        </p>
                        <span className="text-[10px] text-[#687078] block mt-0.5">
                          Method: {pdb.method}
                        </span>
                      </div>

                      <a
                        href={`https://www.rcsb.org/structure/${pdb.pdbId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg bg-[#F5F0E8] hover:bg-[#EAE4D9] text-[#263F50] transition shrink-0"
                        title="View at RCSB PDB"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-[#F9F7F2] rounded-xl border border-[#E2DDD4] text-xs text-[#687078]">
                  No experimental X-ray/Cryo-EM structures cataloged in RCSB PDB for this specific accession.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: In-Manuscript Context vs External Provenance */}
          <div className="lg:col-span-4 space-y-4">
            {/* Manuscript Stated Context */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-5 shadow-2xs space-y-3">
              <span className="text-[11px] font-bold text-[#687078] uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#B65F48]" /> Context in Uploaded Literature
              </span>

              <p className="text-xs text-[#263F50] leading-relaxed italic bg-[#F9F7F2] p-3 rounded-xl border border-[#E2DDD4]">
                "{selectedEntity.paperStatedContext}"
              </p>

              <div className="text-[11px] text-[#687078] border-t border-[#E2DDD4] pt-2">
                <span className="font-semibold text-[#263F50]">Audit Verification: </span>
                {selectedEntity.verificationAudit.status === 'verified_against_source' ? (
                  <span className="text-emerald-700 font-medium">Verified in Primary Paper Text</span>
                ) : (
                  <span className="text-amber-700 font-medium">External Reference Query</span>
                )}
              </div>
            </div>

            {/* Authoritative Data Provenance & Timestamp */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
              <span className="text-[11px] font-bold text-[#687078] uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Data Source Attribution
              </span>

              <div className="space-y-2">
                {selectedEntity.sourceDatabases.map((db, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-[#263F50] font-medium">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>{db}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E2DDD4] text-[11px] text-[#687078] leading-relaxed">
                Source data retrieved directly from upstream REST endpoints. In compliance with platform reproducibility standards, missing values are reported as unavailable.
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
