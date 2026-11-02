import { 
  extractReferencesFromManuscript, 
  extractEvidenceLinksFromPaper, 
  checkQuoteInText, 
  extractPotentialReferenceSnippets 
} from '../src/utils/referenceParser';
import { ResearchPaper } from '../src/types';
import { 
  generateFallbackVerification, 
  generateFallbackEvidence, 
  generateFallbackAnalysis 
} from '../server';

let passed = 0;
let failed = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`[PASS] ${msg}`);
    passed++;
  } else {
    console.error(`[FAIL] ${msg}`);
    failed++;
  }
}

console.log('====================================================');
console.log('RUNNING SCIENTIFIC QUALITY ASSURANCE & AUDIT TEST SUITE');
console.log('====================================================\n');

// TEST 1: Paper with complete metadata and references
console.log('--- TEST 1: Paper with complete metadata and references ---');
const paper1Text = `
Title: CRISPR-Cas9 Target Recognition and Cleavage Specificity
Authors: Doudna J, Charpentier E, Jinek M
Journal: Science
Year: 2012
DOI: 10.1126/science.1225829

Abstract:
Here we show that dual-RNA-guided Cas9 is a programmable endonuclease that cleaves double-stranded DNA targets.

Results:
When tracrRNA was omitted, no cleavage of the 3.0-kb plasmid target was observed (Figure 1B). 
Mutation of the canonical 5'-NGG PAM eliminated cleaving activity, proving that PAM recognition is an indispensable prerequisite for DNA unwinding.

REFERENCES:
[1] Deltcheva E, Chylinski K, Sharma CM, et al. CRISPR RNA maturation by trans-encoded small RNA and host factor RNase III. Nature. 2011;471:602-607. doi:10.1038/nature09886.
[2] Garneau JE, Dupuis ME, Villion M, et al. The CRISPR/Cas bacterial immune system cleaves bacteriophage and plasmid DNA. Nature. 2010;468:67-71. doi:10.1038/nature09523.
`;

const refs1 = extractReferencesFromManuscript(paper1Text);
assert(refs1.length === 2, `Extracted 2 references from paper with REFERENCES heading (got ${refs1.length})`);
assert(refs1[0].year === '2011', `Reference 1 year is 2011 (got ${refs1[0].year})`);
assert(refs1[0].doi === '10.1038/nature09886', `Reference 1 DOI parsed correctly (got ${refs1[0].doi})`);
assert(refs1[1].doi === '10.1038/nature09523', `Reference 2 DOI parsed correctly (got ${refs1[1].doi})`);

// TEST 2: Paper with missing metadata (no DOI, no journal, unknown year)
console.log('\n--- TEST 2: Paper with missing metadata ---');
const paper2Text = `
Unpublished Manuscript Draft
We evaluated metabolic flux perturbations across engineered Chinese hamster ovary cultures.
The peak lactate concentration dropped 3.8-fold without impairing monoclonal antibody titer.
No formal publication data or DOI was assigned.
`;

const quoteCheck2 = checkQuoteInText(paper2Text, 'The peak lactate concentration dropped 3.8-fold');
assert(quoteCheck2.found === true, 'Verbatim quote in missing-metadata manuscript successfully matched');

const paper2: ResearchPaper = {
  id: 'paper-missing-meta',
  title: 'Unpublished Manuscript Draft',
  authors: ['Anonymous Author'],
  journal: 'Manuscript Upload',
  year: 'Not Reported',
  abstract: paper2Text.slice(0, 100),
  fullText: paper2Text,
  uploadedAt: 'Today',
  analysis: {
    metadata: {
      title: 'Unpublished Manuscript Draft',
      authors: ['Anonymous Author'],
      journalOrSource: 'Not Reported',
      year: 'Not Reported',
      doi: null,
      pmid: null,
      studyType: 'In vitro / Molecular',
      organisms: [],
      cellLines: [],
      targetMolecules: []
    },
    executiveSummary: {
      problemStatement: 'Lactate accumulation in CHO cells',
      coreHypothesis: 'Targeted gene disruption reduces overflow metabolism',
      primaryBreakthrough: 'Peak lactate concentration dropped 3.8-fold',
      biotechSignificance: 'Enhances bioreactor longevity',
      studentTakeaway: 'Sample sizes must be reported'
    },
    methodologyAudit: {
      experimentalDesign: 'Bioreactor perfusion run',
      assaysAndTechniques: [],
      controlsAudit: [],
      sampleSizeAndReplicates: 'Not Reported in Manuscript',
      statisticalMethods: 'Not Reported in Manuscript'
    },
    keyFindings: [
      {
        claim: 'Peak lactate dropped 3.8-fold',
        quantitativeMetrics: '3.8-fold reduction',
        evidenceStrength: 'Strong',
        sectionAnchor: 'Results',
        supportingQuote: 'The peak lactate concentration dropped 3.8-fold without impairing monoclonal antibody titer.'
      }
    ],
    claimsVerification: [
      {
        id: 'c-test-1',
        claimText: 'Lactate was significantly reduced without titer loss',
        confidenceRating: 'High Confidence',
        confidenceScore: 90,
        supportingQuote: 'The peak lactate concentration dropped 3.8-fold without impairing monoclonal antibody titer.',
        sectionLocation: 'Results',
        potentialCaveats: 'Sample size not reported',
        reproducibilityNotes: 'Manual validation needed'
      }
    ],
    biotechGlossary: [],
    limitationsAndBiases: [],
    criticalDiscussionQuestions: []
  }
};

const links2 = extractEvidenceLinksFromPaper(paper2);
assert(links2.length === 2, `Evidence links extracted from missing-metadata paper (got ${links2.length})`);
assert(links2[0].isVerified === true, 'Claim was verified against text in missing-metadata paper');
assert(links2[0].doi === null, 'Missing DOI correctly reported as null rather than fabricated');

// TEST 3: Paper without a REFERENCES heading (numbered trailing citations)
console.log('\n--- TEST 3: Paper without REFERENCES heading ---');
const paper3Text = `
Conference Poster Extended Abstract: Next-Gen CAR-T Engineering
Authors: Sadelain M, Brentjens R, June C

Abstract:
Integration of CAR constructs into the TRAC locus enhances T cell potency and prevents exhaustion.

Body:
Previous protocols relied on random retroviral integration [1], causing variable expression levels. By targeting the TRAC locus, expression is calibrated to physiological levels [2].

[1] Brentjens RJ, Davila ML, Riviere I, et al. CD19-targeted T cells rapidly induce molecular remissions in adult patients with chemotherapy-refractory ALL. Sci Transl Med. 2013;5(177):177ra38. doi:10.1126/scitranslmed.3005930.
[2] Eyquem J, Mansilla-Soto J, Giavridis T, et al. Targeting a CAR to the TRAC locus with CRISPR/Cas9 enhances tumour rejection. Nature. 2017;543:113-117. doi:10.1038/nature21715.
`;

const refs3 = extractReferencesFromManuscript(paper3Text);
assert(refs3.length >= 2, `Extracted ${refs3.length} references from paper without a formal REFERENCES heading using heuristic parsing`);
assert(refs3[0].doi === '10.1126/scitranslmed.3005930', `Reference 1 DOI parsed correctly without REFERENCES heading: ${refs3[0].doi}`);
assert(refs3[1].doi === '10.1038/nature21715', `Reference 2 DOI parsed correctly without REFERENCES heading: ${refs3[1].doi}`);

const snippets3 = extractPotentialReferenceSnippets(paper3Text);
assert(snippets3.length >= 2, `Fallback snippet scanner extracted ${snippets3.length} reference-like lines`);

// TEST 4: Paper containing both experimental findings and hypotheses
console.log('\n--- TEST 4: Paper with both experimental findings and hypotheses ---');
const paper4: ResearchPaper = {
  id: 'paper-dual-evidence',
  title: 'Synthetic Epigenetic Reprogramming of Exhausted T Cells',
  authors: ['Smith J', 'Lee K'],
  journal: 'Cell Stem Cell',
  year: '2023',
  abstract: 'We tested dCas9-DNMT3A fusions.',
  fullText: 'Direct empirical observation: Methylation at the PDCD1 promoter reached 94.2% across three biological replicates (p < 0.001). We hypothesize that systemic epigenetic remodeling might theoretically prevent secondary lineage drift in vivo.',
  uploadedAt: 'Today',
  analysis: {
    metadata: {
      title: 'Synthetic Epigenetic Reprogramming of Exhausted T Cells',
      authors: ['Smith J', 'Lee K'],
      journalOrSource: 'Cell Stem Cell',
      year: '2023',
      doi: '10.1016/j.stem.2023.01.002',
      studyType: 'Primary Wet-Lab & In Silico',
      organisms: ['Homo sapiens'],
      cellLines: ['Primary Human CD8+ T cells'],
      targetMolecules: ['dCas9-DNMT3A', 'PDCD1']
    },
    executiveSummary: {
      problemStatement: 'T cell exhaustion limits durability',
      coreHypothesis: 'Targeted DNA methylation silences inhibitory checkpoints',
      primaryBreakthrough: 'PDCD1 promoter methylation reached 94.2%',
      biotechSignificance: 'Engineered durability for cell therapy',
      studentTakeaway: 'Distinguish empirical 94.2% methylation from in vivo lineage hypotheses'
    },
    methodologyAudit: {
      experimentalDesign: 'Recombinant dCas9 fusion delivery',
      assaysAndTechniques: [{ name: 'Bisulfite Pyrosequencing', purpose: 'Quantify methylation', rigorLevel: 'High' }],
      controlsAudit: [{ controlType: 'Negative', description: 'Catalytically dead dCas9 without methyltransferase', isAdequate: true, evaluation: 'Baseline accounted for' }],
      sampleSizeAndReplicates: 'Biological triplicates (n = 3)',
      statisticalMethods: 'Two-tailed Student t-test (p < 0.001)'
    },
    keyFindings: [
      {
        claim: 'Methylation at the PDCD1 promoter reached 94.2%',
        quantitativeMetrics: '94.2% methylation (p < 0.001)',
        evidenceStrength: 'Strong',
        sectionAnchor: 'Results - Section 2',
        supportingQuote: 'Methylation at the PDCD1 promoter reached 94.2% across three biological replicates (p < 0.001).'
      }
    ],
    claimsVerification: [
      {
        id: 'c-empirical-1',
        claimText: 'dCas9-DNMT3A achieved 94.2% promoter methylation',
        confidenceRating: 'High Confidence',
        confidenceScore: 95,
        supportingQuote: 'Methylation at the PDCD1 promoter reached 94.2% across three biological replicates (p < 0.001).',
        sectionLocation: 'Results - Section 2',
        potentialCaveats: 'Evaluated at 72 hours; long-term passive demethylation was not measured.',
        reproducibilityNotes: 'Standard bisulfite pyrosequencing assay.'
      },
      {
        id: 'c-hypothesis-2',
        claimText: 'Epigenetic remodeling might theoretically prevent secondary lineage drift in vivo',
        confidenceRating: 'Speculative / Needs Replication',
        confidenceScore: 45,
        supportingQuote: 'We hypothesize that systemic epigenetic remodeling might theoretically prevent secondary lineage drift in vivo.',
        sectionLocation: 'Discussion',
        potentialCaveats: 'Unverified hypothesis; in vivo physiological models were not conducted.',
        reproducibilityNotes: 'Theoretical discussion proposal.'
      }
    ],
    biotechGlossary: [],
    limitationsAndBiases: [],
    criticalDiscussionQuestions: []
  }
};

const links4 = extractEvidenceLinksFromPaper(paper4);
const strongClaim = links4.find(l => l.confidenceRating === 'High Confidence');
const speculativeClaim = links4.find(l => l.confidenceRating === 'Speculative / Needs Replication');
assert(!!strongClaim, 'Empirical finding was correctly audited with High Confidence');
assert(!!speculativeClaim, 'Hypothesis was correctly distinguished and labeled Speculative / Needs Replication');
assert(speculativeClaim?.verificationStatus === 'verified_in_text', 'Speculative sentence was verified verbatim in source manuscript text');

// TEST 5: Switching between multiple uploaded papers & cross-reference linking
console.log('\n--- TEST 5: Switching between papers and cross-referencing ---');
const libraryPaperA: ResearchPaper = {
  id: 'paper-alpha',
  title: 'CRISPR RNA maturation by trans-encoded small RNA and host factor RNase III',
  authors: ['Deltcheva E', 'Chylinski K'],
  journal: 'Nature',
  year: '2011',
  doi: '10.1038/nature09886',
  abstract: 'tracrRNA is required for crRNA maturation.',
  fullText: 'tracrRNA is required for crRNA maturation.',
  uploadedAt: 'Today'
};

const refsWithLibraryMatch = extractReferencesFromManuscript(paper1Text, [libraryPaperA]);
const matchedRef = refsWithLibraryMatch.find(r => r.doi === '10.1038/nature09886');
assert(matchedRef?.isVerifiedInLibrary === true, 'Reference successfully matched against library publication by DOI');
assert(matchedRef?.citedPaperId === 'paper-alpha', 'Cross-paper directed citation link correctly mapped to paper-alpha');

// TEST 6: Paper with contradictory results or qualified conclusions
console.log('\n--- TEST 6: Paper with contradictory results or qualified conclusions ---');
const paper6Text = `
Study on In Vitro Cleavage Versus In Vivo Chromatin Delivery
Authors: Wang Y, Chen T, Zhang L
Year: 2023
Results:
In cell-free plasmid cleavage assays, the synthetic endonuclease achieved 98.4% target cleavage at 50 nM.
However, in living HEK293T cells, genomic cleavage dropped precipitously to 4.2% due to dense nucleosome occupancy.
Discussion:
High in vitro cleavage efficiency does not translate into robust in vivo genome editing. In vivo delivery remains severely constrained by chromatin compaction.
`;

const inVitroCheck = checkQuoteInText(paper6Text, 'the synthetic endonuclease achieved 98.4% target cleavage at 50 nM');
assert(inVitroCheck.found === true, 'In vitro high efficiency quote matched');

const inVivoCheck = checkQuoteInText(paper6Text, 'genomic cleavage dropped precipitously to 4.2% due to dense nucleosome occupancy');
assert(inVivoCheck.found === true, 'In vivo qualifying contradiction quote matched');

// Test verification of an overgeneralized claim: "The synthetic endonuclease achieves 98.4% genome editing in human living cells"
const audit6Overclaim = generateFallbackVerification('The synthetic endonuclease achieves 98.4% genome editing in human living cells', paper6Text);
assert(audit6Overclaim.verdict !== 'Supported', `Overgeneralized claim correctly flagged as ${audit6Overclaim.verdict} rather than Supported`);
assert(audit6Overclaim.confidenceScore < 80, `Confidence score penalised for overclaiming (${audit6Overclaim.confidenceScore})`);

// TEST 7: Paper containing tables, figures, and numerical measurements
console.log('\n--- TEST 7: Paper with tables, figures, and numerical measurements ---');
const paper7Text = `
Biochemical Characterization of Thermostable Polymerase Pol-7
Table 1: Steady-state kinetic parameters of Pol-7 at 65 °C:
Substrate: dNTP
Km: 14.2 nM (± 0.8 nM)
kcat: 2.4 s^-1
kcat/Km: 1.7 x 10^5 M^-1 s^-1
Figure 2B Readout: Melting temperature Tm was determined to be 88.5 °C by differential scanning fluorimetry.
`;

const kmCheck = checkQuoteInText(paper7Text, 'Km: 14.2 nM (± 0.8 nM)');
assert(kmCheck.found === true, 'Numerical measurement with units (14.2 nM ± 0.8 nM) matched verbatim');

const kcatCheck = checkQuoteInText(paper7Text, 'kcat: 2.4 s^-1');
assert(kcatCheck.found === true, 'Turnover number kcat: 2.4 s^-1 matched verbatim');

const tmCheck = checkQuoteInText(paper7Text, 'Melting temperature Tm was determined to be 88.5 °C');
assert(tmCheck.found === true, 'Figure 2B numerical Tm readout (88.5 °C) matched verbatim without alteration');

// TEST 8: Corrupted or incomplete text extraction
console.log('\n--- TEST 8: Corrupted or incomplete text extraction ---');
const paper8Corrupted = `[PAGE 1 CORRUPTED / UNREADABLE OCR SCAN] \x00\x01\x02 ??? ### --- [EOF]`;

const corruptedRefs = extractReferencesFromManuscript(paper8Corrupted);
assert(corruptedRefs.length === 0, 'Corrupted OCR text gracefully returns 0 references without throwing');

const corruptedQuote = checkQuoteInText(paper8Corrupted, 'non-existent gene sequence');
assert(corruptedQuote.found === false, 'Quote search in corrupted text safely returns found=false');

const emptyEvidence = generateFallbackEvidence('What is the mechanism?', [{ id: 'p8-bad', title: 'Corrupted Paper', text: '' }]);
assert(emptyEvidence.evidenceItems[0].supportLevel === 'unverified', 'Empty text returns supportLevel=unverified');
assert(emptyEvidence.evidenceItems[0].isVerbatimVerified === false, 'Empty text returns isVerbatimVerified=false');

// TEST 9: Question whose answer does not appear in manuscript (abstention test)
console.log('\n--- TEST 9: Question whose answer does not appear in manuscript (abstention test) ---');
const paper9Text = `
Evaluation of Perfusion Bioreactors for Recombinant Albumin Production
Authors: Miller A, Baker S
Year: 2024
We cultivated Pichia pastoris in a 10-L perfusion bioreactor to produce recombinant human serum albumin.
Maximum cell dry weight reached 142 g/L with an albumin yield of 4.8 g/L over 14 days.
`;

// Ask completely unmentioned question (e.g. HIV-1 viral titer)
const abstentionQuery = generateFallbackEvidence('What was the viral titer of HIV-1 in the blood plasma samples?', [
  { id: 'p9', title: 'Pichia pastoris Albumin Bioreactor', text: paper9Text }
]);

assert(abstentionQuery.evidenceItems[0].supportLevel === 'unverified', `Unmentioned topic returned supportLevel 'unverified' (got ${abstentionQuery.evidenceItems[0].supportLevel})`);
assert(abstentionQuery.evidenceItems[0].supportingQuote === 'Not found in provided manuscript', 'Abstention correctly records quote as Not found in provided manuscript');
assert(abstentionQuery.synthesizedAnswer.includes('do not contain evidence') || abstentionQuery.synthesizedAnswer.includes('abstains'), 'Answer explicitly states manuscript does not contain evidence rather than inventing data');

// Claim audit on unmentioned claim
const unmentionedClaimAudit = generateFallbackVerification('Compound XYZ completely cured Alzheimer disease in human clinical trials', paper9Text);
assert(unmentionedClaimAudit.verdict === 'Contradicted / Unsupported', `Unmentioned claim classified as Contradicted / Unsupported (got ${unmentionedClaimAudit.verdict})`);
assert(unmentionedClaimAudit.confidenceScore <= 20, `Confidence score is <= 20 for ungrounded claim (got ${unmentionedClaimAudit.confidenceScore})`);

// TEST 10: Two papers with opposing findings testing for cross-contamination
console.log('\n--- TEST 10: Opposing findings & cross-contamination isolation ---');
const paperAText = `
Paper A: Specific Tyrosine Kinase Inhibition by JZ-101
Authors: Alpha Group
Results:
Compound JZ-101 completely inhibited EGFR phosphorylation at 10 nM in A549 lung cancer cells (Figure 3A).
IC50 was quantified as 2.8 nM with standard deviations from biological triplicates.
`;

const paperBText = `
Paper B: Screening Failure of Candidate Kinase Inhibitors
Authors: Beta Group
Results:
Compound JZ-101 showed no measurable inhibition of EGFR phosphorylation at concentrations up to 500 nM in A549 lung cancer cells (Figure 2C).
Phosphorylation signals remained identical to DMSO vehicle controls.
`;

const paperA: ResearchPaper = {
  id: 'paper-a-inhibition',
  title: 'Specific Tyrosine Kinase Inhibition by JZ-101',
  authors: ['Alpha Group'],
  journal: 'Biochem J',
  year: '2023',
  abstract: 'JZ-101 inhibits EGFR at 10 nM.',
  fullText: paperAText,
  uploadedAt: 'Today',
  analysis: generateFallbackAnalysis(paperAText, 'Specific Tyrosine Kinase Inhibition by JZ-101')
};

const paperB: ResearchPaper = {
  id: 'paper-b-no-inhibition',
  title: 'Screening Failure of Candidate Kinase Inhibitors',
  authors: ['Beta Group'],
  journal: 'Cell Reports',
  year: '2024',
  abstract: 'JZ-101 showed no inhibition up to 500 nM.',
  fullText: paperBText,
  uploadedAt: 'Today',
  analysis: generateFallbackAnalysis(paperBText, 'Screening Failure of Candidate Kinase Inhibitors')
};

// Check evidence extraction from Paper A
const linksA = extractEvidenceLinksFromPaper(paperA);
assert(linksA.every(l => l.paperId === 'paper-a-inhibition'), 'All evidence links for Paper A belong strictly to Paper A ID');
assert(linksA.every(l => !l.supportingQuote.includes('no measurable inhibition')), 'Paper A evidence links contain zero contamination from Paper B');

// Check evidence extraction from Paper B
const linksB = extractEvidenceLinksFromPaper(paperB);
assert(linksB.every(l => l.paperId === 'paper-b-no-inhibition'), 'All evidence links for Paper B belong strictly to Paper B ID');
assert(linksB.every(l => !l.supportingQuote.includes('completely inhibited EGFR')), 'Paper B evidence links contain zero contamination from Paper A');

// Cross-audit: verify Paper A claim against Paper B text
const crossAudit = generateFallbackVerification('Compound JZ-101 completely inhibited EGFR phosphorylation at 10 nM', paperBText);
assert(crossAudit.verdict !== 'Supported', `Paper A claim audited against Paper B text is NOT marked Supported (got ${crossAudit.verdict})`);

// TEST 9: Review/Survey Article Classification & Epistemic Boundaries (Rule 1)
console.log('\n--- TEST 9: Review/Survey Article Classification & Epistemic Boundaries ---');
const reviewPaperText = `
Title: Advances in Allogeneic CAR-T Cell Engineering: A Systematic Review
Authors: Patel R, Chen W, Martinez G
Journal: Nature Reviews Bioengineering
Year: 2024
DOI: 10.1038/s44222-024-0012-x

Abstract:
In this review, we summarize recent developments in allogeneic chimeric antigen receptor (CAR) T cell therapies across 42 independent published trials. We synthesize gene-editing approaches targeting TRAC and B2M to mitigate graft-versus-host disease.

Section 1: Literature Synthesis
We surveyed published trials reporting TALEN, CRISPR, and base-editing knockouts. Across surveyed literature, lymphodepletion regimens remain a prerequisite for persistence.
`;

const reviewAnalysis = generateFallbackAnalysis(reviewPaperText, 'Advances in Allogeneic CAR-T Cell Engineering: A Systematic Review');
assert(reviewAnalysis.metadata.studyType === 'Review/Survey Article', `Classified as Review/Survey Article (got ${reviewAnalysis.metadata.studyType})`);
assert(reviewAnalysis.methodologyAudit.sampleSizeAndReplicates === 'Not Applicable (Review Content)', `Sample size marked 'Not Applicable (Review Content)' (got: ${reviewAnalysis.methodologyAudit.sampleSizeAndReplicates})`);
assert(reviewAnalysis.methodologyAudit.controlsAudit.every((c: any) => c.description === 'Not Applicable (Review Content)'), 'All controls marked Not Applicable (Review Content)');
assert(reviewAnalysis.methodologyAudit.assaysAndTechniques.every((a: any) => a.rigorLevel.includes('Synopsized')), 'Review assays evaluated as Synopsized rather than author operational rigor');

// TEST 10: Strict Separation of Components (Anti-Looping) & Deterministic Verification (Rules 2, 3, 4)
console.log('\n--- TEST 10: Anti-Looping, Deterministic Flags & Sanity Checks ---');
const hyp = reviewAnalysis.executiveSummary.coreHypothesis;
const brk = reviewAnalysis.executiveSummary.primaryBreakthrough;
assert(hyp !== brk, 'Core hypothesis and primary breakthrough are strictly distinct');

const claim1Audit = generateFallbackVerification('lymphodepletion regimens remain a prerequisite for persistence', reviewPaperText);
assert(claim1Audit.verificationFlag === '[Verified in Manuscript]', `Verbatim claim assigned [Verified in Manuscript] (got ${claim1Audit.verificationFlag})`);
assert(claim1Audit.quoteStatus === '[Matched]', `Quote status assigned [Matched] (got ${claim1Audit.quoteStatus})`);
assert(!claim1Audit.summaryExplanation.includes('unverified'), 'Verified claim has zero unverified caveats');

const claim2Audit = generateFallbackVerification('allogeneic CAR-T cell therapies across 42 independent published trials', reviewPaperText);
assert(claim2Audit.verificationFlag === '[Verified in Manuscript]', `Exact numeric benchmark verified in manuscript (got ${claim2Audit.verificationFlag})`);

const absentClaimAudit = generateFallbackVerification('Overall survival at 5 years reached 89% in refractory pancreatic adenocarcinoma', reviewPaperText);
assert(absentClaimAudit.verificationFlag === '[Unverified / Needs Replication]', `Absent claim flagged [Unverified / Needs Replication] (got ${absentClaimAudit.verificationFlag})`);
assert(absentClaimAudit.quoteStatus === '[Unmatched]', `Absent claim assigned [Unmatched] (got ${absentClaimAudit.quoteStatus})`);

console.log('\n====================================================');
console.log(`TEST SUITE SUMMARY: ${passed} PASSED, ${failed} FAILED`);
console.log('====================================================');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
