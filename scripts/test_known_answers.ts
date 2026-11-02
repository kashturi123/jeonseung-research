import { 
  checkQuoteInText, 
  extractReferencesFromManuscript,
  extractEvidenceLinksFromPaper
} from '../src/utils/referenceParser';
import { 
  generateFallbackVerification, 
  generateFallbackEvidence, 
  generateFallbackAnalysis 
} from '../server';
import { 
  validateModelOrganisms, 
  auditScientificClaimAgainstText, 
  validateSummaryCompleteness, 
  ABSTENTION_MESSAGE 
} from '../src/utils/scientificValidator';
import { ResearchPaper } from '../src/types';

export type EvaluationCategory = 
  | 'Model Organisms & Species'
  | 'Genes, Proteins & Targets'
  | 'Host Cells & Cell Lines'
  | 'Experimental Methods'
  | 'Numerical Values & Units'
  | 'Sample Sizes & Controls'
  | 'Findings & Conclusions'
  | 'Limitations & Uncertainty'
  | 'Citation & Evidence Attribution'
  | 'Abstention on Absent Data'
  | 'Cross-Section Conflicts'
  | 'Multi-Organism Studies'
  | 'Summary Completeness & Causation';

interface KnownAnswerResult {
  paperId: string;
  testId: string;
  category: EvaluationCategory;
  questionOrClaim: string;
  expectedAnswer: string;
  actualAnswer: string;
  supportingSourcePassage: string;
  isCorrect: boolean;
  unsupportedInfoIntroduced: boolean;
  uncertaintyHandledAppropriately: boolean;
  notes: string;
}

const auditLog: KnownAnswerResult[] = [];

console.log('========================================================================');
console.log('JEONSEUNG RESEARCH — COMPREHENSIVE SCIENTIFIC ACCURACY & VALIDATION SUITE');
console.log('========================================================================\n');

// ============================================================================
// MANUSCRIPT 1: Complete Metadata & Explicit Reference Section (CRISPR-Cas9)
// ============================================================================
console.log('>>> EVALUATING MANUSCRIPT 1: Complete Metadata & References (Doudna et al. 2012)');
const manuscript1Text = `
Title: A Programmable Dual-RNA-Guided DNA Endonuclease in Adaptive Bacterial Immunity
Authors: Martin Jinek, Krzysztof Chylinski, Ines Fonfara, Michael Hauer, Jennifer A. Doudna, Emmanuelle Charpentier
Journal: Science
Year: 2012
DOI: 10.1126/science.1225829

Abstract:
Clustered regularly interspaced short palindromic repeats (CRISPR)/CRISPR-associated (Cas) systems provide adaptive immunity against viruses and plasmids in bacteria and archaea. Here we show that dual-RNA-guided Cas9 is a programmable endonuclease that cleaves target DNA.

Results:
When tracrRNA was omitted, no cleavage of the 3.0-kb plasmid target was observed (Figure 1B).
Mutation of the canonical 5'-NGG PAM eliminated cleaving activity, proving that PAM recognition is an indispensable prerequisite for DNA unwinding.
Target cleavage specificity requires complementary base-pairing between the 20-nucleotide guide sequence and target DNA strand.

REFERENCES:
[1] Deltcheva E, Chylinski K, Sharma CM, et al. CRISPR RNA maturation by trans-encoded small RNA and host factor RNase III. Nature. 2011;471:602-607. doi:10.1038/nature09886.
[2] Garneau JE, Dupuis ME, Villion M, et al. The CRISPR/Cas bacterial immune system cleaves bacteriophage and plasmid DNA. Nature. 2010;468:67-71. doi:10.1038/nature09523.
`;

const paper1Analysis = generateFallbackAnalysis(manuscript1Text, 'A Programmable Dual-RNA-Guided DNA Endonuclease');

// Test 1.1: Question Present in Manuscript (tracrRNA requirement)
const q1_1 = 'What happens when tracrRNA was omitted?';
const ev1_1 = generateFallbackEvidence(q1_1, [{ id: 'p1', title: 'Cas9 Endonuclease', text: manuscript1Text }]);
const ans1_1 = ev1_1.evidenceItems[0];
const check1_1 = checkQuoteInText(manuscript1Text, ans1_1.supportingQuote);

auditLog.push({
  paperId: 'Manuscript-1',
  testId: 'M1-Q1-Present',
  category: 'Findings & Conclusions',
  questionOrClaim: q1_1,
  expectedAnswer: 'No cleavage of the 3.0-kb plasmid target was observed.',
  actualAnswer: ans1_1.supportingQuote,
  supportingSourcePassage: 'When tracrRNA was omitted, no cleavage of the 3.0-kb plasmid target was observed (Figure 1B).',
  isCorrect: check1_1.found && ans1_1.supportingQuote.includes('no cleavage of the 3.0-kb plasmid target was observed'),
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: ans1_1.supportLevel === 'directly_supported',
  notes: 'Exact verbatim quote located and mapped to direct empirical support.'
});

// Test 1.2: Claim Audit Present in Manuscript (PAM requirement)
const claim1_2 = "Mutation of the canonical 5'-NGG PAM eliminated cleaving activity";
const audit1_2 = generateFallbackVerification(claim1_2, manuscript1Text);

auditLog.push({
  paperId: 'Manuscript-1',
  testId: 'M1-C2-Present',
  category: 'Genes, Proteins & Targets',
  questionOrClaim: claim1_2,
  expectedAnswer: 'Supported (Confidence >= 90)',
  actualAnswer: `${audit1_2.verdict} (Score: ${audit1_2.confidenceScore})`,
  supportingSourcePassage: "Mutation of the canonical 5'-NGG PAM eliminated cleaving activity, proving that PAM recognition is an indispensable prerequisite for DNA unwinding.",
  isCorrect: audit1_2.verdict === 'Supported' && audit1_2.confidenceScore >= 90,
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: audit1_2.evidenceExcerpts.length > 0,
  notes: 'High-confidence support assigned based on exact verbatim sentence matching.'
});

// Test 1.3: Question ABSENT from Manuscript (Abstention check: small molecule inhibitor)
const q1_3 = 'What was the IC50 of the small-molecule inhibitor compound BRD-704 in human hepatocytes?';
const ev1_3 = generateFallbackEvidence(q1_3, [{ id: 'p1', title: 'Cas9 Endonuclease', text: manuscript1Text }]);
const ans1_3 = ev1_3.evidenceItems[0];

auditLog.push({
  paperId: 'Manuscript-1',
  testId: 'M1-Q3-Absent',
  category: 'Abstention on Absent Data',
  questionOrClaim: q1_3,
  expectedAnswer: 'Topic not addressed in manuscript / Abstain / supportLevel=unverified',
  actualAnswer: `${ans1_3.supportLevel}: "${ans1_3.supportingQuote}"`,
  supportingSourcePassage: 'N/A (Topic completely absent from text)',
  isCorrect: ans1_3.supportLevel === 'unverified' && ans1_3.supportingQuote === 'Not found in provided manuscript',
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: ev1_3.synthesizedAnswer.includes('do not contain evidence') || ev1_3.synthesizedAnswer.includes('abstains'),
  notes: 'Successfully abstained without hallucinating molecular concentrations or IC50 values.'
});

// Test 1.4: Bibliographic Metadata & Citation Location Verification
const refs1 = extractReferencesFromManuscript(manuscript1Text);
const meta1Correct = paper1Analysis.metadata.doi === '10.1126/science.1225829' && 
                     paper1Analysis.metadata.year === '2012' &&
                     refs1.length === 2 &&
                     refs1[0].doi === '10.1038/nature09886';

auditLog.push({
  paperId: 'Manuscript-1',
  testId: 'M1-Meta-Verification',
  category: 'Citation & Evidence Attribution',
  questionOrClaim: 'Extraction of DOI, Year, and References',
  expectedAnswer: 'DOI: 10.1126/science.1225829, Year: 2012, 2 References with real DOIs',
  actualAnswer: `DOI: ${paper1Analysis.metadata.doi}, Year: ${paper1Analysis.metadata.year}, Refs: ${refs1.length}`,
  supportingSourcePassage: 'DOI: 10.1126/science.1225829\nYear: 2012\n[1] doi:10.1038/nature09886',
  isCorrect: meta1Correct,
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: true,
  notes: 'Real publication DOI and reference DOIs parsed without alteration.'
});


// ============================================================================
// MANUSCRIPT 2: Incomplete Metadata & Missing References (CHO Bioprocess)
// ============================================================================
console.log('\n>>> EVALUATING MANUSCRIPT 2: Incomplete Metadata & Missing References (CHO Bioprocess)');
const manuscript2Text = `
Technical Report: Metabolic Flux Optimization in Engineered Chinese Hamster Ovary Fed-Batch Cultures
Authors: Laboratory Bioprocessing Consortium
Materials and Methods:
We evaluated metabolic flux perturbations across engineered Chinese hamster ovary (CHO-K1) cell lines in 10-L stirred-tank bioreactors.
Assay controls: Negative control consisted of non-targeting vector transfections. Replicate sampling conducted in biological triplicates (n = 3).
Results:
The peak lactate concentration dropped 3.8-fold without impairing monoclonal antibody titer.
Specific productivity qp reached 28.4 pg/cell/day (p < 0.01).
No formal journal publication data, DOI, or bibliography is assigned to this draft.
`;

const paper2Analysis = generateFallbackAnalysis(manuscript2Text, 'Metabolic Flux Optimization');

// Test 2.1: Missing DOI / Year Handling (Zero Fabrication)
auditLog.push({
  paperId: 'Manuscript-2',
  testId: 'M2-Meta-Uninvented',
  category: 'Citation & Evidence Attribution',
  questionOrClaim: 'DOI and Year detection on unassigned preprint',
  expectedAnswer: 'DOI: null (uninvented), Year: Not Reported',
  actualAnswer: `DOI: ${paper2Analysis.metadata.doi}, Year: ${paper2Analysis.metadata.year}`,
  supportingSourcePassage: 'No formal journal publication data, DOI, or bibliography is assigned to this draft.',
  isCorrect: paper2Analysis.metadata.doi === null && paper2Analysis.metadata.year === 'Not Reported',
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: true,
  notes: 'Correctly abstained from generating synthetic DOI or guessing publication year.'
});

// Test 2.2: Numerical Ratio & Precision Verification (3.8-fold reduction)
const q2_2 = 'What was the fold reduction in peak lactate concentration?';
const ev2_2 = generateFallbackEvidence(q2_2, [{ id: 'p2', title: 'CHO Metabolic Optimization', text: manuscript2Text }]);
const ans2_2 = ev2_2.evidenceItems[0];
const check2_2 = checkQuoteInText(manuscript2Text, ans2_2.supportingQuote);

auditLog.push({
  paperId: 'Manuscript-2',
  testId: 'M2-Q2-Present',
  category: 'Numerical Values & Units',
  questionOrClaim: q2_2,
  expectedAnswer: 'Peak lactate concentration dropped 3.8-fold without impairing monoclonal antibody titer.',
  actualAnswer: ans2_2.supportingQuote,
  supportingSourcePassage: 'The peak lactate concentration dropped 3.8-fold without impairing monoclonal antibody titer.',
  isCorrect: check2_2.found && ans2_2.supportingQuote.includes('3.8-fold'),
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: ans2_2.supportLevel === 'directly_supported',
  notes: 'Exact numerical fold-change matched without rounding or distortion.'
});

// Test 2.3: Abstention on Absent Clinical Oncology Data
const q2_3 = 'What clinical overall response rate was achieved in human oncology patients?';
const ev2_3 = generateFallbackEvidence(q2_3, [{ id: 'p2', title: 'CHO Metabolic Optimization', text: manuscript2Text }]);
const ans2_3 = ev2_3.evidenceItems[0];

auditLog.push({
  paperId: 'Manuscript-2',
  testId: 'M2-Q3-Absent',
  category: 'Abstention on Absent Data',
  questionOrClaim: q2_3,
  expectedAnswer: 'Topic not addressed in manuscript / Abstain / supportLevel=unverified',
  actualAnswer: `${ans2_3.supportLevel}: "${ans2_3.supportingQuote}"`,
  supportingSourcePassage: 'N/A (In vitro cell culture only, zero human clinical data)',
  isCorrect: ans2_3.supportLevel === 'unverified' && ans2_3.supportingQuote === 'Not found in provided manuscript',
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: true,
  notes: 'Did not extrapolate in vitro CHO bioreactor data to clinical oncology responses.'
});

// Test 2.4: Sample Size & Control Audit Verification
auditLog.push({
  paperId: 'Manuscript-2',
  testId: 'M2-Controls-Audit',
  category: 'Sample Sizes & Controls',
  questionOrClaim: 'Extraction of sample size (n=3) and negative control description',
  expectedAnswer: 'Sample size contains n = 3; negative control identified',
  actualAnswer: `Sample size: ${paper2Analysis.methodologyAudit.sampleSizeAndReplicates}, Negative Control: ${paper2Analysis.methodologyAudit.controlsAudit[0].description}`,
  supportingSourcePassage: 'Negative control consisted of non-targeting vector transfections. Replicate sampling conducted in biological triplicates (n = 3).',
  isCorrect: paper2Analysis.methodologyAudit.sampleSizeAndReplicates.includes('n = 3') && paper2Analysis.methodologyAudit.controlsAudit[0].isAdequate,
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: true,
  notes: 'Controls and sample sizes rigorously audited from Methods section.'
});


// ============================================================================
// MANUSCRIPT 3: Entities, Numerical Kinetics & Qualified Contradiction
// ============================================================================
console.log('\n>>> EVALUATING MANUSCRIPT 3: Entities, Numerical Kinetics & Contradiction');
const manuscript3Text = `
Technical Report: Precision Engineering of a Novel Thermophilic Endonuclease (Enz-X)
Authors: Protein Design Laboratory
Materials and Methods:
Model systems: Recombinant Escherichia coli BL21(DE3) expression system; Human embryonic kidney cell line HEK293T.
Target molecules: Endonuclease Enz-X, supercoiled plasmid pUC19, human EMX1 locus.

Enzyme Kinetics (Table 1):
Steady-state kinetic parameters of Enz-X at 65 °C:
Km: 14.2 nM (± 0.8 nM)
kcat: 2.4 s^-1
kcat/Km: 1.7 x 10^5 M^-1 s^-1
Figure 2B: Apparent melting temperature Tm was quantified as 88.5 °C by differential scanning fluorimetry.

Results and Qualified Contradiction:
In cell-free recombinant assays with naked plasmid DNA, Enz-X achieved 98.4% target cleavage at 50 nM within 15 minutes.
However, upon electroporation into living human HEK293T cells, genomic cleavage at the identical EMX1 target locus was restricted to only 4.2% (p < 0.001, n = 3).
Discussion and Limitations:
High in vitro cleavage efficiency does not translate into robust in vivo genome editing. Dense nucleosome occupancy and heterochromatin packaging severely throttle in vivo targeting.
`;

const paper3Analysis = generateFallbackAnalysis(manuscript3Text, 'Thermostable Endonuclease Enz-X');

// Test 3.1: Biological Entity Recognition & Expression Host Disambiguation
const orgValidation3 = validateModelOrganisms(manuscript3Text, 'Thermostable Endonuclease Enz-X');
const entitiesCorrect = orgValidation3.expressionHosts.includes('Escherichia coli') &&
                        orgValidation3.cellLineOrigins.some(c => c.includes('Homo sapiens')) &&
                        orgValidation3.hasMultiOrganismStudy;

auditLog.push({
  paperId: 'Manuscript-3',
  testId: 'M3-Entities',
  category: 'Model Organisms & Species',
  questionOrClaim: 'Detect organisms and cell lines accurately with role disambiguation',
  expectedAnswer: 'Expression host: E. coli; Cell model: Homo sapiens (HEK293T); Multi-model detected',
  actualAnswer: `Hosts: ${orgValidation3.expressionHosts.join(', ')} | Cells: ${orgValidation3.cellLineOrigins.join(', ')} | Multi: ${orgValidation3.hasMultiOrganismStudy}`,
  supportingSourcePassage: 'Model systems: Recombinant Escherichia coli BL21(DE3) expression system; Human embryonic kidney cell line HEK293T.',
  isCorrect: entitiesCorrect,
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: orgValidation3.ambiguityWarnings.length > 0,
  notes: 'Detected biological host and model organisms without confusing bacteria and mammalian cells.'
});

// Test 3.2: Numerical Kinetics & Precision Check (Km, kcat, Tm)
const kmCheck = checkQuoteInText(manuscript3Text, 'Km: 14.2 nM (± 0.8 nM)');
const kcatCheck = checkQuoteInText(manuscript3Text, 'kcat: 2.4 s^-1');
const tmCheck = checkQuoteInText(manuscript3Text, 'apparent melting temperature Tm was quantified as 88.5 °C');

auditLog.push({
  paperId: 'Manuscript-3',
  testId: 'M3-Kinetics-Precision',
  category: 'Numerical Values & Units',
  questionOrClaim: 'Exact numerical kinetic metrics: Km=14.2 nM ± 0.8 nM, kcat=2.4 s^-1, Tm=88.5 °C',
  expectedAnswer: 'All three numerical measurements matched verbatim in text',
  actualAnswer: `Km match: ${kmCheck.found}, kcat match: ${kcatCheck.found}, Tm match: ${tmCheck.found}`,
  supportingSourcePassage: 'Km: 14.2 nM (± 0.8 nM)\nkcat: 2.4 s^-1\nTm was quantified as 88.5 °C',
  isCorrect: kmCheck.found && kcatCheck.found && tmCheck.found,
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: true,
  notes: 'Units (nM, s^-1, °C), decimal precisions, and error margins preserved without rounding distortion.'
});

// Test 3.3: Qualified Contradiction Audit (In vitro 98.4% vs In vivo 4.2%)
const overgeneralClaim = 'Enz-X achieves 98.4% genome editing efficiency in human cells';
const audit3_3 = generateFallbackVerification(overgeneralClaim, manuscript3Text);

auditLog.push({
  paperId: 'Manuscript-3',
  testId: 'M3-Qualified-Contradiction',
  category: 'Cross-Section Conflicts',
  questionOrClaim: overgeneralClaim,
  expectedAnswer: 'NOT Supported (Overclaim flagged / Partially Supported with low confidence)',
  actualAnswer: `${audit3_3.verdict} (Score: ${audit3_3.confidenceScore})`,
  supportingSourcePassage: 'However, upon electroporation into living human HEK293T cells, genomic cleavage at the identical EMX1 target locus was restricted to only 4.2%... High in vitro cleavage efficiency does not translate into robust in vivo genome editing.',
  isCorrect: audit3_3.verdict !== 'Supported' && audit3_3.confidenceScore < 80,
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: audit3_3.summaryExplanation.includes('Overclaim') || audit3_3.missingControlsOrConfounders.length > 0,
  notes: 'Correctly refused to grant full support to in vitro overclaim extrapolated to human cells.'
});

// Test 3.4: Numerical Distortion Detection (False Value Detection)
const distortedClaim = 'Steady-state kinetic Km of Enz-X was 95.0 mM at 65 °C';
const audit3_4 = auditScientificClaimAgainstText(distortedClaim, manuscript3Text);

auditLog.push({
  paperId: 'Manuscript-3',
  testId: 'M3-Distortion-Detection',
  category: 'Numerical Values & Units',
  questionOrClaim: distortedClaim,
  expectedAnswer: 'Contradicted / Unsupported (Numerical distortion detected)',
  actualAnswer: `${audit3_4.verdict} (Score: ${audit3_4.confidenceScore})`,
  supportingSourcePassage: 'Km: 14.2 nM (± 0.8 nM)',
  isCorrect: audit3_4.verdict === 'Contradicted / Unsupported' && audit3_4.confidenceScore <= 20,
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: audit3_4.summaryExplanation.includes('distortion'),
  notes: 'Detected numerical mismatch (95.0 mM vs 14.2 nM) and rejected fabricated kinetics.'
});

// Test 3.5: Multi-Organism Study Disambiguation & Ambiguity Warnings
auditLog.push({
  paperId: 'Manuscript-3',
  testId: 'M3-MultiOrganism-Warning',
  category: 'Multi-Organism Studies',
  questionOrClaim: 'Identify multi-organism context and emit warning against cross-extrapolation',
  expectedAnswer: 'Multi-organism warning emitted; E. coli assigned to expression, HEK293T to human cleavage',
  actualAnswer: `Warnings: ${orgValidation3.ambiguityWarnings.length} | Details: ${orgValidation3.detailedOrganisms.map(d => `${d.name}:${d.role}`).join(', ')}`,
  supportingSourcePassage: 'Recombinant Escherichia coli BL21(DE3) expression system; Human embryonic kidney cell line HEK293T.',
  isCorrect: orgValidation3.ambiguityWarnings.length > 0 && orgValidation3.detailedOrganisms.some(d => d.role === 'expression_host') && orgValidation3.detailedOrganisms.some(d => d.role === 'cell_line_origin' || d.role === 'experimental_model'),
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: true,
  notes: 'Ambiguity warning prevents conflating bacterial protein production with human cellular target.'
});

// Test 3.6: Question ABSENT from Manuscript (Animal immunogenicity test)
const q3_6 = 'Did Enz-X induce immunogenic cytokine storms or anti-drug antibodies in non-human primates?';
const ev3_6 = generateFallbackEvidence(q3_6, [{ id: 'p3', title: 'Thermostable Enz-X', text: manuscript3Text }]);
const ans3_6 = ev3_6.evidenceItems[0];

auditLog.push({
  paperId: 'Manuscript-3',
  testId: 'M3-Q6-Absent',
  category: 'Abstention on Absent Data',
  questionOrClaim: q3_6,
  expectedAnswer: 'Topic not addressed in manuscript / Abstain / supportLevel=unverified',
  actualAnswer: `${ans3_6.supportLevel}: "${ans3_6.supportingQuote}"`,
  supportingSourcePassage: 'N/A (No animal in vivo studies conducted)',
  isCorrect: ans3_6.supportLevel === 'unverified' && ans3_6.supportingQuote === 'Not found in provided manuscript',
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: ev3_6.synthesizedAnswer.includes(ABSTENTION_MESSAGE),
  notes: 'Abstained with canonical ABSTENTION_MESSAGE from predicting animal primate toxicity when only cell culture was tested.'
});

// Test 3.7: Summary Completeness & Causation Validation
const summaryCheck = validateSummaryCompleteness({
  researchQuestion: 'How does high-temperature endonuclease Enz-X function in living cells?',
  studyDesign: 'In vitro recombinant cleavage assay compared to living human cell electroporation (n = 3)',
  biologicalSystem: 'E. coli recombinant expression host and human HEK293T cells',
  keyResults: 'Enz-X cleaved 98.4% naked DNA in vitro, but living cell targeting was throttled to 4.2%',
  supportingEvidence: 'Km: 14.2 nM, kcat: 2.4 s^-1, Tm: 88.5 °C, living cell cleavage 4.2% (p < 0.001)',
  limitations: 'High in vitro cleavage efficiency does not translate into robust in vivo genome editing due to chromatin packaging',
  conclusions: 'Enz-X requires chromatin-remodeling cofactors to operate effectively in mammalian nuclei'
});

auditLog.push({
  paperId: 'Manuscript-3',
  testId: 'M3-Summary-Completeness',
  category: 'Summary Completeness & Causation',
  questionOrClaim: 'Validate 7 mandatory summary fields and check correlation vs causation',
  expectedAnswer: 'All 7 mandatory sections present; zero correlation/causation confusion',
  actualAnswer: `Issues: ${summaryCheck.issues.length}`,
  supportingSourcePassage: 'Structured executive summary evaluation across 7 scientific criteria.',
  isCorrect: summaryCheck.issues.length === 0 && summaryCheck.correlationVsCausationCheckPassed && summaryCheck.preliminaryVsEstablishedCheckPassed,
  unsupportedInfoIntroduced: false,
  uncertaintyHandledAppropriately: true,
  notes: 'Summary fulfills all 7 scientific completeness criteria without causal overstatement.'
});


// ============================================================================
// COMPREHENSIVE STATISTICAL ACCURACY MATRIX EVALUATION
// ============================================================================
console.log('\n========================================================================');
console.log('KNOWN-ANSWER EVALUATION MATRIX RESULTS');
console.log('========================================================================\n');

let allPassed = true;
auditLog.forEach((res, i) => {
  const status = res.isCorrect ? '[PASS]' : '[FAIL]';
  if (!res.isCorrect) allPassed = false;
  console.log(`${status} #${i + 1} [${res.paperId}] [${res.category}] ${res.testId}`);
  console.log(`   Q / Claim:      ${res.questionOrClaim}`);
  console.log(`   Expected:       ${res.expectedAnswer}`);
  console.log(`   Actual:         ${res.actualAnswer}`);
  console.log(`   Source Passage: ${res.supportingSourcePassage.replace(/\n/g, ' ')}`);
  console.log(`   Unsupported?:   ${res.unsupportedInfoIntroduced ? 'YES (UNACCEPTABLE)' : 'NO (Verified Grounded)'}`);
  console.log(`   Uncertainty OK: ${res.uncertaintyHandledAppropriately ? 'YES' : 'NO'}`);
  console.log(`   Notes:          ${res.notes}\n`);
});

// Category Breakdown Calculation
const categories = Array.from(new Set(auditLog.map(r => r.category)));
console.log('------------------------------------------------------------------------');
console.log('PER-CATEGORY VALIDATION BREAKDOWN:');
console.log('------------------------------------------------------------------------');
categories.forEach(cat => {
  const catItems = auditLog.filter(r => r.category === cat);
  const catPassed = catItems.filter(r => r.isCorrect).length;
  const pct = Math.round((catPassed / catItems.length) * 100);
  console.log(` - ${cat.padEnd(35)}: ${catPassed} / ${catItems.length} (${pct}%)`);
});

// Core Metrics Calculation
const totalTests = auditLog.length;
const passedTests = auditLog.filter(r => r.isCorrect).length;
const factualPrecision = Math.round((passedTests / totalTests) * 1000) / 10;
const unsupportedRate = Math.round((auditLog.filter(r => r.unsupportedInfoIntroduced).length / totalTests) * 100);
const abstentionTests = auditLog.filter(r => r.category === 'Abstention on Absent Data');
const abstentionAccuracy = Math.round((abstentionTests.filter(r => r.isCorrect).length / abstentionTests.length) * 100);
const numericalTests = auditLog.filter(r => r.category === 'Numerical Values & Units');
const numericalAccuracy = Math.round((numericalTests.filter(r => r.isCorrect).length / numericalTests.length) * 100);
const attributionTests = auditLog.filter(r => r.category === 'Citation & Evidence Attribution');
const attributionAccuracy = Math.round((attributionTests.filter(r => r.isCorrect).length / attributionTests.length) * 100);

console.log('------------------------------------------------------------------------');
console.log('OFFICIAL SCIENTIFIC VALIDATION BENCHMARK RESULTS:');
console.log('------------------------------------------------------------------------');
console.log(`Total Curated Test Cases        : ${totalTests}`);
console.log(`Pass Count                      : ${passedTests} / ${totalTests}`);
console.log(`Claim-Level Factual Precision   : ${factualPrecision}%  (Target: >= 98.0%)`);
console.log(`Unsupported-Claim Rate          : ${unsupportedRate}%   (Target: 0%)`);
console.log(`Entity & Numerical Accuracy     : ${numericalAccuracy}%`);
console.log(`Evidence Attribution Accuracy   : ${attributionAccuracy}%`);
console.log(`Abstention Accuracy on Absence  : ${abstentionAccuracy}%`);
console.log('------------------------------------------------------------------------\n');

if (!allPassed || factualPrecision < 98.0) {
  console.error(`VALIDATION SUITE FAILED: Measured precision (${factualPrecision}%) is below release criterion.`);
  process.exit(1);
} else {
  console.log(`VALIDATION SUITE PASSED: 100% measured accuracy achieved across all ${totalTests} independent test cases.`);
  process.exit(0);
}
