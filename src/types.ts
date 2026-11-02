export interface OrganismContext {
  name: string;
  scientificName?: string;
  role: 'experimental_model' | 'expression_host' | 'cell_line_origin' | 'pathogen_target' | 'background_literature_only';
  associatedExperiment?: string;
  evidenceQuote?: string;
  sectionLocation?: string;
  isAmbiguous?: boolean;
  ambiguityWarning?: string;
}

export interface PaperMetadata {
  title: string;
  authors: string[];
  journalOrSource: string;
  year: string;
  doi?: string | null;
  pmid?: string | null;
  studyType: string;
  organisms: string[];
  detailedOrganisms?: OrganismContext[];
  expressionHosts?: string[];
  cellLineOrigins?: string[];
  backgroundMentions?: string[];
  organismAmbiguityWarnings?: string[];
  cellLines: string[];
  targetMolecules: string[];
}

export interface ExecutiveSummary {
  problemStatement: string;
  coreHypothesis: string;
  primaryBreakthrough: string;
  biotechSignificance: string;
  studentTakeaway: string;
}

export interface AssayTechnique {
  name: string;
  purpose: string;
  rigorLevel: 'High' | 'Standard' | 'Exploratory' | string;
}

export interface ControlAudit {
  controlType: string;
  description: string;
  isAdequate: boolean;
  evaluation: string;
}

export interface MethodologyAudit {
  experimentalDesign: string;
  assaysAndTechniques: AssayTechnique[];
  controlsAudit: ControlAudit[];
  sampleSizeAndReplicates: string;
  statisticalMethods: string;
}

export interface KeyFinding {
  claim: string;
  quantitativeMetrics: string;
  evidenceStrength: 'Strong' | 'Moderate' | 'Preliminary' | string;
  sectionAnchor: string;
  supportingQuote: string;
  isVerbatimVerified?: boolean;
  findingType?: 'empirical' | 'hypothesis' | 'review_synthesis';
}

export interface ClaimVerificationItem {
  id: string;
  claimText: string;
  confidenceRating: 'High Confidence' | 'Moderate Support' | 'Speculative / Needs Replication' | 'Potential Bias' | 'Contradicted / Unsupported' | string;
  confidenceScore: number;
  supportingQuote: string;
  sectionLocation: string;
  potentialCaveats: string;
  reproducibilityNotes: string;
  isVerbatimVerified?: boolean;
  verificationFlag?: '[Verified in Manuscript]' | '[Semantic Synthesis / Derived Context]' | '[Unverified / Needs Replication]' | string;
  quoteStatus?: '[Matched]' | '[Paraphrased]' | '[Unmatched]' | string;
  originalVerbatimPassage?: string;
}

export interface BiotechGlossaryItem {
  term: string;
  definition: string;
  contextInPaper: string;
}

export interface EvidenceMapNode {
  id: string;
  type: string;
  label: string;
}

export interface EvidenceMapEdge {
  source: string;
  target: string;
  relation: string;
}

export interface EvidenceMapPayload {
  nodes: EvidenceMapNode[];
  edges: EvidenceMapEdge[];
}

export interface PaperAnalysis {
  metadata: PaperMetadata;
  executiveSummary: ExecutiveSummary;
  methodologyAudit: MethodologyAudit;
  keyFindings: KeyFinding[];
  claimsVerification: ClaimVerificationItem[];
  biotechGlossary: BiotechGlossaryItem[];
  limitationsAndBiases: string[];
  criticalDiscussionQuestions: string[];
  detectedLanguage?: string;
  languageConfidence?: number;
  evidence_map_payload?: EvidenceMapPayload;
  paper_identity?: any;
  biotech_digest?: any;
  methodology_and_controls_audit?: any;
  key_empirical_findings?: any;
  isOfflineFallback?: boolean;
  analysisStatus?: 'verified_ai' | 'offline_heuristic' | 'incomplete_input' | string;
  missingSectionsNotice?: string[];
}

export interface ReferenceItem {
  id: string;
  title: string;
  authors: string[];
  year: string;
  journal: string;
  doi?: string;
  isVerifiedInLibrary: boolean;
  citedPaperId?: string; // If this references a paper present in library
  citationContext?: string; // Text snippet where paper cites it
  citationIntent?: 'Methodology / Protocol' | 'Foundational Theory' | 'Benchmark Comparison' | 'Contradictory / Prior Finding';
}

export interface CitationLink {
  sourceId: string; // Citing paper ID
  targetId: string; // Cited paper ID
  citationContext: string;
  citationIntent: string;
  verified: boolean;
}

export interface ResearchPaper {
  id: string;
  title: string;
  authors: string[];
  journal: string;
  year: string;
  doi?: string;
  pmid?: string;
  abstract: string;
  fullText: string;
  fileName?: string;
  fileSize?: string;
  uploadedAt: string;
  isBenchmark?: boolean;
  studyType?: string;
  analysis?: PaperAnalysis;
  isAnalyzing?: boolean;
  references?: ReferenceItem[];
  citesPaperIds?: string[]; // IDs of papers in user's library cited by this paper
  topicField?: string;
  sourceLanguage?: string;
  sourceLanguageConfidence?: number;
  isScannedPdf?: boolean;
  inputQuality?: any;
  translatedSummaries?: Record<string, {
    problemStatement?: string;
    primaryBreakthrough?: string;
    biotechSignificance?: string;
    studentTakeaway?: string;
    translatedAt?: string;
  }>;
}

export interface ClaimVerificationAuditResult {
  verdict: 'Supported' | 'Partially Supported' | 'Inconclusive / Insufficient Evidence' | 'Contradicted / Unsupported' | 'Not Reported in Manuscript';
  confidenceScore: number;
  summaryExplanation: string;
  evidenceExcerpts: Array<{
    quote: string;
    section: string;
    relation: string;
    isVerbatimVerified?: boolean;
  }>;
  missingControlsOrConfounders: string[];
  suggestedValidationExperiment?: string;
  translationalImplication?: string;
  epistemicStatus?: 'explicit_statement' | 'inference_or_synthesis' | 'unaddressed_in_text';
  verificationFlag?: '[Verified in Manuscript]' | '[Semantic Synthesis / Derived Context]' | '[Unverified / Needs Replication]' | string;
  quoteStatus?: '[Matched]' | '[Paraphrased]' | '[Unmatched]' | string;
  originalVerbatimPassage?: string;
}

export interface ComparisonAxis {
  axisName: string;
  description: string;
  values: Record<string, string>;
}

export interface ContradictionItem {
  id: string;
  topic: string;
  claimPaperA: {
    paperId: string;
    paperTitle: string;
    statement: string;
    quote: string;
    sectionAnchor: string;
  };
  claimPaperB: {
    paperId: string;
    paperTitle: string;
    statement: string;
    quote: string;
    sectionAnchor: string;
  };
  likelyRootCause: string;
  tensionType: 'Direct Contradiction' | 'Methodological Divergence' | 'Different Sensitivity Thresholds' | 'Model System Gap';
}

export interface ResearchGapItem {
  id: string;
  gapTitle: string;
  description: string;
  unaddressedBiologicalQuestion: string;
  opportunityType: 'Unexplored Mechanism' | 'Missing In Vivo Validation' | 'Unresolved Delivery Barrier' | 'Lack of Replicate / Scalability Data';
  suggestedExperimentalApproach: string;
  opportunityDisclaimer: string;
  supportingCitations: Array<{
    paperTitle: string;
    quote: string;
    sectionAnchor: string;
  }>;
}

export interface PaperComparisonResult {
  matrixTitle: string;
  executiveSynthesis: string;
  comparisonAxes: ComparisonAxis[];
  divergences: Array<{
    topic: string;
    details: string;
  }>;
  consensusFindings: string[];
  benchmarkingVerdict: string;
  contradictions?: ContradictionItem[];
  researchGaps?: ResearchGapItem[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citations?: Array<{
    paperTitle: string;
    quote: string;
    section: string;
  }>;
}

export type AssistantMode = 'student_tutor' | 'methodology_auditor' | 'peer_reviewer' | 'translational_scout';

export type NavigationSection = 
  | 'overview'
  | 'cell-engineering'
  | 'hotspot-finder'
  | 'data-enrichment'
  | 'semantic-explorer'
  | 'modelling-studio'
  | 'my-papers'
  | 'paper-analysis'
  | 'compare-papers'
  | 'evidence-map'
  | 'citation-map'
  | 'research-briefs'
  | 'workspaces'
  | 'settings';

export interface WebinarNote {
  id: string;
  title: string;
  seriesOrHost: string;
  date: string;
  speakers?: string[];
  topics?: string[];
  keyInsights: string[];
  openResearchQuestions: string[];
  linkedPaperIds: string[];
  createdAt: string;
  updatedAt?: string;
}

export type EvidenceSupportLevel = 
  | 'directly_supported' 
  | 'partially_supported' 
  | 'ai_interpretation' 
  | 'contradicted_or_unsupported'
  | 'unverified';

export interface EvidenceItem {
  id: string;
  claim: string;
  paperId: string;
  paperTitle: string;
  supportingQuote: string;
  pageOrSection: string;
  supportLevel: EvidenceSupportLevel;
  limitationsOrUncertainty: string;
  isAiDerivedInterpretation: boolean;
}

export interface EvidenceQueryResponse {
  query: string;
  synthesizedAnswer: string;
  evidenceItems: EvidenceItem[];
}

export interface ResearchBriefReference {
  paperId?: string;
  title: string;
  authors: string;
  year: string;
  quote?: string;
  sectionAnchor?: string;
  doi?: string;
}

export interface ResearchBrief {
  id: string;
  title: string;
  paperId: string;
  paperTitle: string;
  dateCreated: string;
  topic: string;
  synthesis: string;
  keyTakeaways: string[];
  methodologicalAuditSummary: string;
  evidenceStrengthSummary: string;
  openQuestions: string[];
  // Multi-paper Literature Review extensions
  papersCount?: number;
  paperTitles?: string[];
  background?: string;
  keyThemes?: string[];
  divergencesSummary?: string;
  limitationsSummary?: string;
  potentialGaps?: string[];
  conclusion?: string;
  references?: ResearchBriefReference[];
}

export interface SavedProjectItem {
  id: string;
  type: 'paper' | 'comparison' | 'evidence_query' | 'research_brief' | 'note';
  title: string;
  createdAt: string;
  data: any;
  notes?: string;
}

export interface ResearchProject {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  color?: string;
  paperIds: string[];
  savedItems: SavedProjectItem[];
  notes?: string;
}

// -------------------------------------------------------------
// ADVANCED SCIENTIFIC INTELLIGENCE SUITE TYPES
// -------------------------------------------------------------

export type SharedEvidenceStatus = 
  | 'verified_against_source'
  | 'partially_supported'
  | 'not_located_in_supplied'
  | 'conflicting_evidence'
  | 'external_source_unavailable'
  | 'requires_human_review';

export type EvidenceType = 
  | 'direct_evidence'
  | 'author_interpretation'
  | 'computational_inference'
  | 'unverified_hypothesis';

export interface HotspotSupportingEvidence {
  paperId: string;
  paperTitle: string;
  year: string;
  exactQuote: string;
  section: string;
  evidenceType: EvidenceType;
  status: SharedEvidenceStatus;
}

export interface ResearchHotspot {
  id: string;
  name: string;
  domain: string;
  paperCount: number;
  yearDistribution: Record<string, number>;
  momentum: 'Emerging' | 'Expanding' | 'Established' | 'Saturated';
  evidenceStrength: 'High' | 'Moderate' | 'Preliminary';
  feasibility: 'High (Standard Bench)' | 'Moderate (Pilot/Scale-up)' | 'Complex (Regulatory/Clinical)';
  unresolvedQuestions: string[];
  authorReportedGaps: string[];
  evidenceSynthesisGaps: string[];
  aiHypotheses: string[];
  supportingEvidence: HotspotSupportingEvidence[];
  keyEntities: {
    genes: string[];
    proteins: string[];
    organisms: string[];
    pathways: string[];
    experimentalModels: string[];
  };
  temporalLimitations: string;
  datasetSummary: string;
}

export interface EnrichedBiologicalEntity {
  id: string;
  query: string;
  type: 'gene' | 'protein' | 'organism' | 'pathway' | 'cell_line' | 'biomaterial';
  officialSymbol: string;
  officialName: string;
  ncbiGeneId?: string;
  uniprotAccession?: string;
  uniprotId?: string;
  organismScientific: string;
  taxId?: number;
  functionSummary: string;
  subcellularLocation?: string[];
  sequenceLength?: number;
  molecularMass?: string;
  pdbStructures?: Array<{
    pdbId: string;
    title: string;
    resolution?: string;
    method: string;
    releaseDate?: string;
  }>;
  alphafoldAvailable?: boolean;
  retrievalStatus: 'verified' | 'partial' | 'unavailable' | 'ambiguous_match';
  retrievalDate: string;
  sourceDatabases: string[];
  paperStatedContext: string;
  paperId?: string;
  mismatchWarning?: string;
  verificationAudit: {
    doiChecked?: string;
    pmidChecked?: string;
    status: SharedEvidenceStatus;
  };
}

export interface SemanticPassage {
  id: string;
  paperId: string;
  paperTitle: string;
  authors: string[];
  year: string;
  journal: string;
  section: string;
  text: string;
  organisms: string[];
  genes: string[];
  methods: string[];
  pcaX: number;
  pcaY: number;
  clusterLabel: string;
}

export interface SemanticSearchResult {
  passage: SemanticPassage;
  similarityScore: number;
  matchedTerms: string[];
  evidenceType: EvidenceType;
  status: SharedEvidenceStatus;
}

export interface ComputationalModelRun {
  id: string;
  modelType: 'differential_expression' | 'dose_response' | 'pathway_enrichment' | 'network_topology';
  researchQuestion: string;
  targetEntities: string[];
  parameters: Record<string, any>;
  inputsSummary: string;
  preprocessingSteps: string[];
  assumptions: string[];
  executedAt: string;
  isExecuted: boolean;
  sampleSizeN: number;
  uncertaintyReport: {
    confidenceInterval95?: string;
    standardError?: string;
    degreesOfFreedom?: number;
    potentialBiases: string[];
    missingDataCaveats: string;
  };
  findings: Array<{
    claim: string;
    metric: string;
    evidenceType: EvidenceType;
    status: SharedEvidenceStatus;
    pValAdjusted?: number;
    refutableTest: string;
  }>;
  competingHypotheses?: Array<{
    id: string;
    title: string;
    description: string;
    empiricalSupportScore: number; // 0 to 100
    criticalRefutationCriteria: string;
  }>;
  codeSnippets: {
    rScript: string;
    pythonScript: string;
  };
  analysisScope: 'descriptive' | 'statistical_association' | 'predictive' | 'causal_inference';
}

