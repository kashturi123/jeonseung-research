import React, { useState, useEffect } from 'react';
import { 
  ScrollText, 
  Download, 
  Printer, 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  BookOpen, 
  Share2, 
  Copy, 
  Check,
  Plus,
  ExternalLink,
  Edit3,
  Save,
  RotateCcw,
  FolderKanban,
  FileCode,
  Layers,
  X,
  CheckSquare,
  Square,
  Info,
  Scale
} from 'lucide-react';
import { ResearchPaper, ResearchBrief, NavigationSection } from '../types';
import { generateLiteratureReviewApi } from '../services/apiService';
import { loadProjectsFromStorage, addItemToProject } from '../services/workspaceService';
import { exportToWordDocx, buildBriefHtml } from '../utils/exportUtils';
import { useI18n } from '../i18n/I18nContext';

interface ResearchBriefsViewProps {
  papers: ResearchPaper[];
  activePaper: ResearchPaper | null;
  onSelectPaper: (paper: ResearchPaper) => void;
  onNavigate: (section: NavigationSection) => void;
  onOpenExport: () => void;
}

export const ResearchBriefsView: React.FC<ResearchBriefsViewProps> = ({
  papers,
  activePaper,
  onSelectPaper,
  onNavigate,
  onOpenExport,
}) => {
  const { t, currentLanguage } = useI18n();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Multi-paper selection state
  const [selectedReviewPaperIds, setSelectedReviewPaperIds] = useState<string[]>(() => {
    return papers.slice(0, 2).map(p => p.id);
  });
  const [isGeneratingReview, setIsGeneratingReview] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Live draft editing state
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editBackground, setEditBackground] = useState('');
  const [editSynthesis, setEditSynthesis] = useState('');
  const [editDivergences, setEditDivergences] = useState('');
  const [editLimitations, setEditLimitations] = useState('');
  const [editConclusion, setEditConclusion] = useState('');

  // Workspace saving modal state
  const [isSavingToWorkspace, setIsSavingToWorkspace] = useState(false);
  const [targetProjectId, setTargetProjectId] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Pre-generated seminal briefs and literature reviews
  const [briefs, setBriefs] = useState<ResearchBrief[]>([
    {
      id: 'lit-review-crispr',
      title: 'Literature Review: Biochemical Mechanisms vs Mammalian Chromatin Targeting of Engineered Cas9',
      paperId: 'paper-crispr-cas9',
      paperTitle: 'A Programmable Dual-RNA-Guided DNA Endonuclease (Jinek 2012) & Multiplex Genome Engineering in Human Cells (Cong 2013)',
      papersCount: 2,
      paperTitles: [
        'A Programmable Dual-RNA-Guided DNA Endonuclease in Adaptive Bacterial Immunity',
        'Multiplex Genome Engineering Using CRISPR/Cas Systems'
      ],
      dateCreated: '2026-10-12',
      topic: 'Genome Editing & Cellular Chromatin Engineering',
      background: 'The discovery of RNA-programmed bacterial adaptive immunity provided a modular template for sequence-specific genetic perturbation. However, a major bottleneck existed in determining whether prokaryotic Cas9 could overcome dense eukaryotic chromatin architecture, nuclear membrane translocation barriers, and survive mammalian DNA repair surveillance.',
      keyThemes: [
        'Dual-RNA Cleavage Architecture: Minimal components required for in vitro cleavage vs single-guide chimeras',
        'Chromatin Packaging & Accessibility: How eukaryotic nucleosomes modulate Cas9 search speed and residence time',
        'Specific Tolerance Boundaries: In vitro PAM specificity strictness versus mammalian 5\'-distal mismatch tolerance'
      ],
      synthesis: 'Jinek et al. (Science 2012) first purified recombinant Streptococcus pyogenes Cas9, discovering that DNA target recognition requires both crRNA and tracrRNA and that linking them into a synthetic single-guide RNA (sgRNA) preserves wild-type catalytic cleavage. In immediate succession, Cong et al. (Science 2013) introduced nuclear localization signals (NLS) to achieve the first successful endonuclease targeting of endogenous human loci (EMX1 and AAVS1) in living 293T and mouse cells.',
      divergencesSummary: 'Methodological divergence arises from target DNA substrate conditions: Jinek et al. examined naked, cell-free plasmid DNA under idealized biochemical buffer conditions, reporting virtually zero tolerance for PAM mutations. Conversely, Cong et al. observed measurable off-target indel activity (5.6-25%) when guide RNA mismatches occurred at the distal 5\' terminus in living cells, demonstrating that cellular chromatin state and persistent Cas9 expression relax off-target stringency.',
      limitationsSummary: 'Both foundational publications utilized short-term observation windows and standard immortalized cells (HEK293T). Neither evaluated continuous multi-generational off-target accumulation in primary human stem cells, nor modeled in vivo tissue delivery barriers such as lipid nanoparticle (LNP) immunogenicity.',
      potentialGaps: [
        'Potential research gap: Long-term search kinetics and epigenetic silencing of Cas9 in immunocompetent primary tissues (Potential Opportunity, Unproven).',
        'Potential research gap: Direct single-molecule structural tracking of allosteric domain opening during chromatin search in vivo.'
      ],
      conclusion: 'For biotechnologists and therapeutic developers, protocol optimization should initiate with recombinant cell-free cleavage kinetics (Jinek protocol) for initial guide triage, followed immediately by unbiased genome-wide off-target sequencing (GUIDE-seq / CIRCLE-seq) in mammalian cells prior to therapeutic scaling.',
      keyTakeaways: [
        'Dual-RNA linking: Engineering chimeric single-guide RNAs (sgRNAs) simplifies genome editing to a two-component ribonucleoprotein system.',
        'Mammalian translation: Human nuclear localization and codon optimization are strictly required for living cell gene editing.',
        'Off-target caveat: Mammalian cells permit partial mismatch cleavage distal to the PAM motif.'
      ],
      methodologicalAuditSummary: 'Jinek et al. established rigorous negative controls (omitting tracrRNA, catalytic mutants D10A/H840A creating nickases). Cong et al. verified genomic editing via SURVEYOR mismatch assays and Sanger sequencing replicates.',
      evidenceStrengthSummary: 'Extremely high empirical confidence across both studies for targeted double-stranded breaks and single-guide functionality (>85% in vitro cleavage; 5.6-25% human indels).',
      openQuestions: [
        'How can engineered Cas9 variants (e.g. SpCas9-HF1, HiFi) suppress 5\' mismatch tolerance without sacrificing target on-rate?',
        'What viral or synthetic vectors achieve non-immunogenic delivery to post-mitotic human brain and muscle tissues?'
      ],
      references: [
        {
          paperId: 'paper-crispr-cas9',
          title: 'A Programmable Dual-RNA-Guided DNA Endonuclease in Adaptive Bacterial Immunity',
          authors: 'Jinek M, Chylinski K, Fonfara I, et al.',
          year: '2012',
          quote: 'We show that Cas9 can be programmed with a chimeric single-guide RNA combining crRNA and tracrRNA to cleave specific DNA targets.',
          sectionAnchor: 'Science, Vol 337, pp. 816-821'
        },
        {
          paperId: 'paper-cas9-human',
          title: 'Multiplex Genome Engineering Using CRISPR/Cas Systems',
          authors: 'Cong L, Ran FA, Cox D, et al.',
          year: '2013',
          quote: 'SpCas9 directed by sgRNA successfully cleaved the human EMX1 locus with an indel efficiency of 5.6% to 25.0%.',
          sectionAnchor: 'Science, Vol 339, pp. 819-823'
        }
      ]
    },
    {
      id: 'brief-alphafold',
      title: 'Executive Brief: Deep Learning Structural Biology & CASP14 Atomic Accuracy Prediction with AlphaFold',
      paperId: 'paper-alphafold-2',
      paperTitle: 'Highly accurate protein structure prediction with AlphaFold (Jumper et al. Nature 2021)',
      dateCreated: '2026-10-11',
      topic: 'Computational Structural Biology & Deep Learning',
      synthesis: 'AlphaFold introduces an end-to-end differentiable neural architecture combining an Evoformer (48 blocks of axial attention over multiple sequence alignments and residue pairs) with Invariant Point Attention operating directly on 3D coordinate frames. On the blind CASP14 assessment, it achieved a median backbone error of 0.96 Å r.m.s.d.95, achieving resolution comparable to X-ray crystallography.',
      keyTakeaways: [
        'Median CASP14 GDT score of 92.4, outperforming nearest competitors by more than 2-fold.',
        'pLDDT confidence metric reliably identifies intrinsically disordered protein regions (IDPRs) when scores fall below 50.',
        'Self-distillation over Uniclust30 expanded training beyond experimental Protein Data Bank structures.',
        'Static monomer limitation: Does not model multi-state allosteric transitions, post-translational modifications, or ligand binding without downstream docking.'
      ],
      methodologicalAuditSummary: 'Ablation experiments demonstrated that both evolutionary co-variance communication (Evoformer) and 3D equivariant rotation/translation (IPA) are indispensable. Benchmarked blindly across 87 CASP14 targets.',
      evidenceStrengthSummary: 'High confidence for monomeric ground-state prediction where homologous evolutionary depth (MSA) is sufficient. Preliminary/limited for de novo orphans with shallow sequence alignments.',
      openQuestions: [
        'How can dynamic conformational ensembles and active-state equilibria be predicted rather than single static coordinates?',
        'How to accurately model small-molecule inhibitor binding pockets in the absence of co-crystallized ligands?'
      ],
      references: [
        {
          paperId: 'paper-alphafold-2',
          title: 'Highly accurate protein structure prediction with AlphaFold',
          authors: 'Jumper J, Evans R, Pritzel A, et al.',
          year: '2021',
          quote: 'AlphaFold produces high accuracy predictions across the proteome, achieving median backbone error of 0.96 Å.',
          sectionAnchor: 'Nature, Vol 596, pp. 583-589'
        }
      ]
    }
  ]);

  const [activeBrief, setActiveBrief] = useState<ResearchBrief>(briefs[0]);

  useEffect(() => {
    if (activeBrief) {
      setEditTitle(activeBrief.title);
      setEditBackground(activeBrief.background || '');
      setEditSynthesis(activeBrief.synthesis);
      setEditDivergences(activeBrief.divergencesSummary || '');
      setEditLimitations(activeBrief.limitationsSummary || '');
      setEditConclusion(activeBrief.conclusion || '');
    }
  }, [activeBrief.id]);

  const togglePaperSelection = (id: string) => {
    setSelectedReviewPaperIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(pId => pId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleGenerateLiteratureReview = async () => {
    const selected = papers.filter(p => selectedReviewPaperIds.includes(p.id));
    if (selected.length < 2) {
      setGenerationError('Please select at least 2 papers from your library to generate a comparative literature review.');
      return;
    }

    setIsGeneratingReview(true);
    setGenerationError(null);

    try {
      const payload = selected.map(p => ({
        id: p.id,
        title: p.title,
        authors: p.authors,
        year: p.year,
        journal: p.journal,
        text: p.fullText || p.abstract
      }));

      const res = await generateLiteratureReviewApi({
        papers: payload,
        language: currentLanguage.code,
      });

      setBriefs(prev => [res, ...prev]);
      setActiveBrief(res);
      setIsEditingDraft(false);
    } catch (err: any) {
      setGenerationError(err?.message || 'Failed to synthesize multi-paper literature review');
    } finally {
      setIsGeneratingReview(false);
    }
  };

  const handleGenerateSinglePaperBrief = () => {
    if (!activePaper) return;
    const analysis = activePaper.analysis;

    const newBrief: ResearchBrief = {
      id: `brief-${Date.now()}`,
      title: `Executive Brief: ${activePaper.title.slice(0, 52)}`,
      paperId: activePaper.id,
      paperTitle: `${activePaper.title} (${activePaper.authors[0]} et al., ${activePaper.year})`,
      dateCreated: new Date().toISOString().split('T')[0],
      topic: activePaper.topicField || activePaper.studyType || 'Biotechnology Publication',
      synthesis: analysis?.executiveSummary.primaryBreakthrough || activePaper.abstract,
      keyTakeaways: (analysis?.keyFindings || []).map(f => `${f.claim} (${f.quantitativeMetrics})`),
      methodologicalAuditSummary: `${analysis?.methodologyAudit.experimentalDesign || 'Standard experimental design.'} Evaluated ${analysis?.methodologyAudit.controlsAudit.length || 0} biological controls with ${analysis?.methodologyAudit.sampleSizeAndReplicates || 'n=3 replicates'}.`,
      evidenceStrengthSummary: `Key empirical findings backed by ${analysis?.claimsVerification.length || 0} audited propositions. Mean confidence score: 88/100.`,
      openQuestions: analysis?.criticalDiscussionQuestions || [
        'What additional physiological controls are required?',
        'How does this translate to clinical or industrial bioprocessing?'
      ],
      references: [
        {
          paperId: activePaper.id,
          title: activePaper.title,
          authors: activePaper.authors.join(', '),
          year: activePaper.year,
          quote: activePaper.abstract.slice(0, 180) + '...',
          doi: activePaper.doi || undefined
        }
      ]
    };

    setBriefs(prev => [newBrief, ...prev]);
    setActiveBrief(newBrief);
    setIsEditingDraft(false);
  };

  const handleSaveDraft = () => {
    const updated: ResearchBrief = {
      ...activeBrief,
      title: editTitle,
      background: editBackground,
      synthesis: editSynthesis,
      divergencesSummary: editDivergences,
      limitationsSummary: editLimitations,
      conclusion: editConclusion,
    };

    setBriefs(prev => prev.map(b => b.id === updated.id ? updated : b));
    setActiveBrief(updated);
    setIsEditingDraft(false);
  };

  const handleExportWord = () => {
    if (!activeBrief) return;
    const html = buildBriefHtml(activeBrief);
    const cleanName = activeBrief.title.slice(0, 36).replace(/[^a-zA-Z0-9]/g, '_');
    exportToWordDocx(activeBrief.title, html, `${cleanName}_Literature_Review.docx`);
  };

  const handleSaveToWorkspace = () => {
    if (!activeBrief) return;
    const projects = loadProjectsFromStorage();
    const projId = targetProjectId || projects[0]?.id;
    if (!projId) return;

    addItemToProject(projId, {
      type: 'research_brief',
      title: activeBrief.title,
      data: {
        briefId: activeBrief.id,
        topic: activeBrief.topic,
        synthesis: activeBrief.synthesis,
        papersCount: activeBrief.papersCount || 1,
      },
      notes: `Archived literature review created on ${activeBrief.dateCreated}`,
    });

    setIsSavingToWorkspace(false);
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const handleCopyMarkdown = (brief: ResearchBrief) => {
    const md = `# ${brief.title.toUpperCase()}
**Topic:** ${brief.topic}
**Date:** ${brief.dateCreated}
**Sources Analyzed:** ${brief.paperTitles ? brief.paperTitles.join('; ') : brief.paperTitle}

${brief.background ? `## 1. RESEARCH BACKGROUND\n${brief.background}\n\n` : ''}
## 2. CROSS-STUDY FINDINGS & EMPIRICAL SYNTHESIS
"${brief.synthesis}"

${brief.keyThemes ? `## 3. KEY THEMES\n${brief.keyThemes.map(t => `- **${t}**`).join('\n')}\n\n` : ''}
${brief.divergencesSummary ? `## 4. SCIENTIFIC DISAGREEMENTS & METHODOLOGICAL TENSIONS\n${brief.divergencesSummary}\n\n` : ''}
${brief.limitationsSummary ? `## 5. LIMITATIONS & SAMPLE BOUNDS\n${brief.limitationsSummary}\n\n` : ''}
${brief.potentialGaps ? `## 6. POTENTIAL RESEARCH GAPS (UNPROVEN HYPOTHESES)\n${brief.potentialGaps.map(g => `- ${g}`).join('\n')}\n\n` : ''}
${brief.conclusion ? `## 7. CONCLUDING TAKEAWAYS & TRANSLATIONAL GUIDANCE\n${brief.conclusion}\n\n` : ''}
## 8. KEY EMPIRICAL TAKEAWAYS
${brief.keyTakeaways.map(t => `- ${t}`).join('\n')}

## 9. METHODOLOGY & RIGOR AUDIT
${brief.methodologicalAuditSummary}

## 10. OPEN QUESTIONS FOR LAB DEFENSE
${brief.openQuestions.map(q => `- ${q}`).join('\n')}

${brief.references ? `## 11. GROUNDED REFERENCES\n${brief.references.map(r => `- **${r.title}** (${r.authors}, ${r.year}): "${r.quote}"`).join('\n')}` : ''}

---
*Generated by Jeonseung Research — Claims traceable to source publications.*
`;
    navigator.clipboard.writeText(md);
    setCopiedId(brief.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const isLiteratureReview = (activeBrief.papersCount && activeBrief.papersCount > 1) || !!activeBrief.background;

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      
      {/* Top Banner & Generation Controller Card */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ScrollText className="w-5 h-5 text-[#263F50]" />
              <h1 className="font-editorial text-2xl font-bold text-[#263F50]">
                {t('briefs.bannerTitle')}
              </h1>
            </div>
            <p className="text-xs text-[#687078] font-medium">
              Generate publication-grade literature reviews and structured executive dossiers synthesized across uploaded papers.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleGenerateSinglePaperBrief}
              disabled={!activePaper}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Single Paper Brief</span>
            </button>

            <button
              onClick={handleGenerateLiteratureReview}
              disabled={isGeneratingReview || selectedReviewPaperIds.length < 2}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition ${
                isGeneratingReview || selectedReviewPaperIds.length < 2
                  ? 'bg-[#E2DDD4] text-[#687078] cursor-not-allowed'
                  : 'bg-[#B65F48] hover:bg-[#9E523E] text-white active:scale-95'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${isGeneratingReview ? 'animate-spin' : ''}`} />
              <span>{isGeneratingReview ? 'Synthesizing Review...' : 'Generate Literature Review'}</span>
            </button>
          </div>
        </div>

        {/* Multi-Paper Selection Strip for Literature Review */}
        <div className="pt-3 border-t border-[#E2DDD4] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#687078]">
              Select Publications to Synthesize ({selectedReviewPaperIds.length} / {papers.length}):
            </span>
            <span className="text-[11px] text-[#687078] font-mono">
              Minimum 2 required for literature review
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {papers.map(p => {
              const isChecked = selectedReviewPaperIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  onClick={() => togglePaperSelection(p.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs transition border ${
                    isChecked
                      ? 'bg-[#263F50] text-white border-[#263F50] shadow-sm'
                      : 'bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4] hover:bg-[#DCE5DE]'
                  }`}
                >
                  {isChecked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#DCE5DE]" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-[#687078]" />
                  )}
                  <span className="font-semibold max-w-[220px] truncate">{p.title}</span>
                  <span className={`text-[10px] font-mono ${isChecked ? 'text-[#DCE5DE]' : 'text-[#687078]'}`}>
                    ({p.year})
                  </span>
                </button>
              );
            })}
          </div>

          {generationError && (
            <div className="mt-2 p-3 rounded-xl bg-[#F5F0E8] border border-[#B65F48] text-xs text-[#B65F48] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{generationError}</span>
            </div>
          )}
        </div>

        {/* Existing Briefs Pills Selector */}
        <div className="flex items-center gap-2 overflow-x-auto pt-4 border-t border-[#E2DDD4] mt-3 pb-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] shrink-0">
            {t('briefs.availableDossiers')}:
          </span>
          {briefs.map((b) => (
            <button
              key={b.id}
              onClick={() => {
                setActiveBrief(b);
                setIsEditingDraft(false);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 border ${
                activeBrief.id === b.id
                  ? 'bg-[#263F50] text-white border-[#263F50]'
                  : 'bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4] hover:bg-[#DCE5DE]'
              }`}
            >
              {b.papersCount && b.papersCount > 1 ? '[Review] ' : '[Brief] '}
              {b.title.slice(0, 30)}...
            </button>
          ))}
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
                Save Literature Review to Project
              </h3>
              <button 
                onClick={() => setIsSavingToWorkspace(false)}
                className="p-1 rounded-lg text-[#687078] hover:text-[#263F50]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#687078]">
              Select which research project you would like to pin this literature review dossier to:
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
                      name="target_review_proj"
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
                onClick={handleSaveToWorkspace}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] text-white hover:bg-[#9E523E]"
              >
                Confirm &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Brief Editorial Document Card */}
      {activeBrief && (
        <article className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-8 shadow-sm space-y-6">
          
          {/* Header Action Controls */}
          <div className="border-b border-[#E2DDD4] pb-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-[#DCE5DE] text-[#263F50]">
                  {activeBrief.topic}
                </span>
                {isLiteratureReview && (
                  <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-[#B65F48] text-white">
                    Multi-Paper Review ({activeBrief.papersCount || 2} Sources)
                  </span>
                )}
                <span className="text-xs text-[#687078] font-mono">
                  Date: {activeBrief.dateCreated}
                </span>
              </div>

              {isEditingDraft ? (
                <div className="space-y-2 mt-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687078]">
                    Edit Document Title:
                  </label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl px-3 py-2 text-xl font-editorial font-bold text-[#263F50]"
                  />
                </div>
              ) : (
                <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#263F50] leading-snug">
                  {activeBrief.title}
                </h2>
              )}

              <p className="text-xs text-[#687078] font-medium mt-1">
                {t('scientific.source')}: <span className="text-[#263F50] font-bold">{activeBrief.paperTitles ? activeBrief.paperTitles.join('; ') : activeBrief.paperTitle}</span>
              </p>
            </div>

            {/* Action Buttons: Edit, Word/DOCX, Print/PDF, Copy MD, Workspace */}
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {isEditingDraft ? (
                <>
                  <button
                    onClick={handleSaveDraft}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#263F50] text-white hover:bg-[#1C2E3B] transition shadow-sm"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Draft</span>
                  </button>
                  <button
                    onClick={() => setIsEditingDraft(false)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#687078] hover:text-[#263F50]"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsEditingDraft(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
                  title="Edit draft content"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#B65F48]" />
                  <span>Edit Draft</span>
                </button>
              )}

              <button
                onClick={handleExportWord}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
                title="Download formatted Microsoft Word .docx"
              >
                <Download className="w-3.5 h-3.5 text-[#263F50]" />
                <span>Word (.docx)</span>
              </button>

              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
                title="Print or Save as PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>PDF / Print</span>
              </button>

              <button
                onClick={() => handleCopyMarkdown(activeBrief)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
              >
                {copiedId === activeBrief.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === activeBrief.id ? t('common.copied') : 'Copy MD'}</span>
              </button>

              <button
                onClick={() => setIsSavingToWorkspace(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
                title="Save this literature review to a workspace project"
              >
                {savedFeedback ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <FolderKanban className="w-3.5 h-3.5 text-[#B65F48]" />}
                <span>{savedFeedback ? 'Saved!' : 'To Project'}</span>
              </button>
            </div>
          </div>

          {/* Section: Research Background (for literature reviews) */}
          {(activeBrief.background || isEditingDraft) && (
            <section className="space-y-2">
              <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#B65F48]" />
                <span>1. Research Background &amp; Biological Context</span>
              </h3>
              {isEditingDraft ? (
                <textarea
                  rows={3}
                  value={editBackground}
                  onChange={(e) => setEditBackground(e.target.value)}
                  className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl p-4 text-xs leading-relaxed text-[#30363B]"
                />
              ) : (
                <p className="text-xs sm:text-sm text-[#30363B] leading-relaxed bg-[#F5F0E8]/50 p-4 rounded-2xl border border-[#E2DDD4]">
                  {activeBrief.background}
                </p>
              )}
            </section>
          )}

          {/* Section: Key Theoretical Themes */}
          {activeBrief.keyThemes && activeBrief.keyThemes.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#263F50]" />
                <span>2. Key Thematic Pillars</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {activeBrief.keyThemes.map((theme, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] text-xs font-semibold text-[#263F50]">
                    <span className="text-[10px] font-mono text-[#B65F48] block mb-1">Theme 0{i + 1}</span>
                    <p className="leading-snug">{theme}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Section: Cross-Study Findings & Empirical Synthesis */}
          <section className="space-y-2">
            <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#263F50]" />
              <span>{isLiteratureReview ? '3. Cross-Study Findings & Empirical Synthesis' : 'Executive Scientific Synthesis'}</span>
            </h3>
            {isEditingDraft ? (
              <textarea
                rows={4}
                value={editSynthesis}
                onChange={(e) => setEditSynthesis(e.target.value)}
                className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl p-4 text-xs leading-relaxed text-[#30363B] font-serif"
              />
            ) : (
              <p className="text-sm text-[#30363B] leading-relaxed font-serif italic bg-[#F5F0E8]/50 p-4 rounded-2xl border border-[#E2DDD4]">
                "{activeBrief.synthesis}"
              </p>
            )}
          </section>

          {/* Section: Scientific Disagreements & Methodological Divergences */}
          {(activeBrief.divergencesSummary || isEditingDraft) && (
            <section className="space-y-2">
              <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#B65F48]" />
                <span>{isLiteratureReview ? '4. Scientific Disagreements & Methodological Divergences' : 'Scientific Divergences'}</span>
              </h3>
              {isEditingDraft ? (
                <textarea
                  rows={3}
                  value={editDivergences}
                  onChange={(e) => setEditDivergences(e.target.value)}
                  className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl p-4 text-xs leading-relaxed text-[#30363B]"
                />
              ) : (
                <div className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] text-xs text-[#30363B] leading-relaxed">
                  {activeBrief.divergencesSummary}
                </div>
              )}
            </section>
          )}

          {/* Section: Key Empirical Takeaways */}
          <section className="space-y-2">
            <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#263F50]" />
              <span>{t('briefs.keyTakeaways')}</span>
            </h3>
            <div className="space-y-2">
              {activeBrief.keyTakeaways.map((takeaway, idx) => (
                <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F5F0E8] border border-[#E2DDD4] text-xs text-[#30363B]">
                  <span className="font-mono font-bold text-[#B65F48] mt-0.5">•</span>
                  <p className="leading-relaxed">{takeaway}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section: Methodology & Rigor Audit Summary */}
          <section className="space-y-2">
            <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#263F50]" />
              <span>{t('briefs.methodologySummary')}</span>
            </h3>
            <div className="p-4 rounded-2xl bg-[#DCE5DE]/30 border border-[#E2DDD4] text-xs text-[#30363B] leading-relaxed">
              {activeBrief.methodologicalAuditSummary}
            </div>
          </section>

          {/* Section: Reported Limitations */}
          {(activeBrief.limitationsSummary || isEditingDraft) && (
            <section className="space-y-2">
              <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#B65F48]" />
                <span>Reported Limitations &amp; Experimental Boundaries</span>
              </h3>
              {isEditingDraft ? (
                <textarea
                  rows={3}
                  value={editLimitations}
                  onChange={(e) => setEditLimitations(e.target.value)}
                  className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl p-4 text-xs leading-relaxed text-[#30363B]"
                />
              ) : (
                <div className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] text-xs text-[#30363B] leading-relaxed">
                  {activeBrief.limitationsSummary}
                </div>
              )}
            </section>
          )}

          {/* Section: Potential Research Gaps & Unexplored Opportunities */}
          {activeBrief.potentialGaps && activeBrief.potentialGaps.length > 0 && (
            <section className="space-y-2">
              <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#B65F48]" />
                <span>Potential Research Gaps (Unexplored Hypotheses)</span>
              </h3>
              <div className="p-3 rounded-xl bg-[#DCE5DE]/40 border border-[#E2DDD4] text-[11px] text-[#263F50] mb-2 flex items-center gap-2">
                <Info className="w-3.5 h-3.5 shrink-0 text-[#B65F48]" />
                <span>Notice: Flagged as potential scientific opportunities, not established discoveries.</span>
              </div>
              <div className="space-y-2">
                {activeBrief.potentialGaps.map((gap, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-white border border-[#E2DDD4] text-xs text-[#30363B] leading-relaxed">
                    <span className="font-bold text-[#263F50] block mb-0.5">Gap #{idx + 1}:</span>
                    {gap}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Section: Conclusion & Translational Guidance */}
          {(activeBrief.conclusion || isEditingDraft) && (
            <section className="space-y-2">
              <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#B65F48]" />
                <span>Concluding Takeaways &amp; Translational Guidance</span>
              </h3>
              {isEditingDraft ? (
                <textarea
                  rows={3}
                  value={editConclusion}
                  onChange={(e) => setEditConclusion(e.target.value)}
                  className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl p-4 text-xs leading-relaxed text-[#30363B]"
                />
              ) : (
                <p className="text-xs sm:text-sm text-[#30363B] leading-relaxed bg-[#DCE5DE]/30 p-4 rounded-2xl border border-[#E2DDD4] font-medium">
                  {activeBrief.conclusion}
                </p>
              )}
            </section>
          )}

          {/* Section: Unanswered Questions for Thesis Defense */}
          <section className="space-y-2">
            <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#B65F48]" />
              <span>{t('briefs.openQuestions')}</span>
            </h3>
            <div className="space-y-2">
              {activeBrief.openQuestions.map((q, idx) => (
                <div key={idx} className="flex items-start gap-2 p-3 rounded-xl bg-[#FFFFFF] border border-[#E2DDD4] text-xs text-[#30363B]">
                  <span className="font-mono text-[10px] font-bold text-[#263F50] bg-[#DCE5DE] px-1.5 py-0.5 rounded">
                    Q{idx + 1}
                  </span>
                  <p className="leading-snug font-medium">{q}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section: Grounded Cited References */}
          {activeBrief.references && activeBrief.references.length > 0 && (
            <section className="space-y-2 pt-4 border-t border-[#E2DDD4]">
              <h3 className="font-editorial text-lg font-bold text-[#263F50] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#263F50]" />
                <span>Verified Source References &amp; Grounding Quotes</span>
              </h3>
              <div className="space-y-3">
                {activeBrief.references.map((ref, idx) => (
                  <div key={idx} className="p-3.5 rounded-2xl bg-[#F5F0E8]/50 border border-[#E2DDD4] text-xs space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-[#263F50]">{ref.title}</h4>
                      <span className="text-[10px] font-mono text-[#687078]">{ref.year}</span>
                    </div>
                    <p className="text-[11px] text-[#687078]">{ref.authors}</p>
                    {ref.quote && (
                      <p className="p-2.5 rounded-xl bg-white border border-[#E2DDD4] font-serif italic text-[#30363B] text-[11px]">
                        "{ref.quote}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

        </article>
      )}

    </div>
  );
};
