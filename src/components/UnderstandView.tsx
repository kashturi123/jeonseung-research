import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Dna, 
  CheckCircle2, 
  AlertTriangle, 
  HelpCircle, 
  FileText, 
  Microscope, 
  ExternalLink, 
  Sparkles, 
  ListChecks, 
  Info, 
  Quote, 
  Target, 
  Activity, 
  Search,
  ChevronDown,
  ChevronUp,
  BrainCircuit,
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  Cpu,
  MessageSquareCode,
  Globe,
  RotateCcw,
  Languages
} from 'lucide-react';
import { ResearchPaper } from '../types';
import { AssistantView } from './AssistantView';
import { VerifyView } from './VerifyView';
import { useI18n } from '../i18n/I18nContext';
import { translateTextApi, detectLanguageApi } from '../services/apiService';

interface UnderstandViewProps {
  paper: ResearchPaper;
  onNavigateToVerify?: (claimText?: string) => void;
  onNavigateToCompare: () => void;
  onNavigateToEvidenceMap: () => void;
}

export const UnderstandView: React.FC<UnderstandViewProps> = ({
  paper,
  onNavigateToVerify,
  onNavigateToCompare,
  onNavigateToEvidenceMap,
}) => {
  const { t, currentLanguage } = useI18n();
  const [activeSection, setActiveSection] = useState<'digest' | 'methods' | 'findings' | 'verify' | 'glossary' | 'rawText' | 'copilot'>('digest');
  const [glossaryFilter, setGlossaryFilter] = useState('');
  const [expandedControlIdx, setExpandedControlIdx] = useState<number | null>(null);

  // Multilingual synthesis state
  const [detectedLang, setDetectedLang] = useState<string>(paper.sourceLanguage || 'en');
  const [langConfidence, setLangConfidence] = useState<number>(paper.sourceLanguageConfidence || 98);
  const [isScanned, setIsScanned] = useState<boolean>(paper.isScannedPdf || false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translatedDigest, setTranslatedDigest] = useState<Record<string, any>>({});
  const [viewMode, setViewMode] = useState<'original' | 'translated'>('original');
  const [translationNotice, setTranslationNotice] = useState<string | null>(null);
  const [passageInspectionQuote, setPassageInspectionQuote] = useState<string | null>(null);

  const analysis = paper.analysis;

  // Detect language if not provided
  useEffect(() => {
    if (!paper.sourceLanguage && paper.fullText) {
      detectLanguageApi(paper.fullText)
        .then((res) => {
          setDetectedLang(res.language);
          setLangConfidence(res.confidence);
          setIsScanned(res.isScannedPdf);
        })
        .catch(() => {
          setDetectedLang('en');
        });
    }
  }, [paper]);

  // Handle translation of executive synthesis
  const handleTranslateSynthesis = async (targetLang: string) => {
    if (!analysis) return;
    if (targetLang === 'en' || targetLang === detectedLang) {
      setViewMode('original');
      return;
    }

    if (translatedDigest[targetLang]) {
      setViewMode('translated');
      return;
    }

    setIsTranslating(true);
    setTranslationNotice(null);

    try {
      const summary = analysis.executiveSummary;
      const combinedText = `
Problem Statement: ${summary.problemStatement}
Core Hypothesis: ${summary.coreHypothesis}
Primary Breakthrough: ${summary.primaryBreakthrough}
Biotech Significance: ${summary.biotechSignificance}
Student Takeaway: ${summary.studentTakeaway}
`;

      const result = await translateTextApi({
        text: combinedText,
        targetLanguage: targetLang,
        sourceLanguage: detectedLang,
        context: `Scientific translation for biotechnology manuscript: "${paper.title}"`,
      });

      // Parse fields or structure
      setTranslatedDigest((prev) => ({
        ...prev,
        [targetLang]: {
          raw: result.translatedText,
          targetLang,
          disclaimer: result.disclaimer,
        },
      }));

      setViewMode('translated');
      setTranslationNotice(`Translation into ${currentLanguage.nativeName} ready. Scientific gene symbols & numerical metrics preserved.`);
    } catch (err: any) {
      setTranslationNotice(`Translation notice: ${err?.message || 'Using local academic fallback'}.`);
    } finally {
      setIsTranslating(false);
    }
  };

  // Auto-translate synthesis when language changes if not English
  useEffect(() => {
    if (currentLanguage.code !== 'en' && currentLanguage.code !== detectedLang) {
      if (!translatedDigest[currentLanguage.code]) {
        handleTranslateSynthesis(currentLanguage.code);
      } else {
        setViewMode('translated');
      }
    } else {
      setViewMode('original');
    }
  }, [currentLanguage.code, detectedLang, paper.id]);

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      
      {/* Paper Header Banner in Editorial White Card */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        
        {/* Meta badges & Language Source Detection Bar */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4]">
            {analysis?.metadata.studyType || paper.studyType || 'Biotechnology Study'}
          </span>
          <span className="px-2.5 py-1 rounded-md text-xs font-bold font-mono bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4]">
            {paper.year}
          </span>
          <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4]">
            {paper.journal}
          </span>

          {/* Multilingual Source Language Indicator */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4]">
            <Globe className="w-3.5 h-3.5 text-[#B65F48]" />
            <span>
              {t('scientific.source')}: <strong className="uppercase font-mono">{detectedLang}</strong> ({langConfidence}% {t('scientific.confidence')})
            </span>
          </span>

          {/* Scanned PDF warning badge if applicable */}
          {isScanned && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#B65F48]/10 text-[#B65F48] border border-[#B65F48]/30">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{t('scientific.scannedWarning')}</span>
            </span>
          )}

          {paper.doi ? (
            <a
              href={`https://doi.org/${paper.doi}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono text-[#263F50] bg-[#F5F0E8] border border-[#E2DDD4] hover:bg-[#DCE5DE] transition"
            >
              DOI: {paper.doi} <ExternalLink className="w-3 h-3" />
            </a>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono text-[#687078] bg-[#F5F0E8] border border-[#E2DDD4]">
              DOI: Not Reported in Text
            </span>
          )}
          {paper.pmid && (
            <a
              href={`https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono text-[#263F50] bg-[#F5F0E8] border border-[#E2DDD4] hover:bg-[#DCE5DE] transition"
            >
              PMID: {paper.pmid} <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {/* Paper Title */}
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#263F50] tracking-tight leading-snug mb-3">
          {paper.title}
        </h1>

        {/* Authors */}
        <p className="text-xs sm:text-sm text-[#687078] font-medium mb-5">
          {paper.authors.join(', ')}
        </p>

        {/* Biological Targets & Model Systems Quick Bar */}
        {analysis?.metadata && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-5 border-t border-[#E2DDD4]">
            <div className="bg-[#F5F0E8] rounded-2xl p-3.5 border border-[#E2DDD4]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                {t('scientific.modelOrganisms')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(analysis.metadata.detailedOrganisms || []).length > 0 ? (
                  (analysis.metadata.detailedOrganisms || []).map((org, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-xs font-mono text-[#263F50] bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#E2DDD4]" title={`${org.role.replace(/_/g, ' ')}: ${org.associatedExperiment}`}>
                      <span>{org.name}</span>
                      <span className="text-[9px] font-sans px-1 py-0.2 rounded bg-[#DCE5DE] text-[#263F50] font-semibold uppercase">
                        {org.role === 'expression_host' ? 'Host' : org.role === 'cell_line_origin' ? 'Cell Origin' : org.role === 'pathogen_target' ? 'Target' : 'Model'}
                      </span>
                    </span>
                  ))
                ) : (analysis.metadata.organisms || []).filter(o => o && o !== 'Not Applicable' && o !== 'Not Reported').length > 0 ? (
                  (analysis.metadata.organisms || []).filter(o => o && o !== 'Not Applicable' && o !== 'Not Reported').map((org, i) => (
                    <span key={i} className="text-xs font-mono text-[#263F50] bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#E2DDD4]">
                      {org}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#687078] italic">Not Reported in Manuscript</span>
                )}
              </div>
            </div>

            {analysis.metadata.organismAmbiguityWarnings && analysis.metadata.organismAmbiguityWarnings.length > 0 && (
              <div className="col-span-full bg-[#FDF8EE] border border-[#E9D9B9] rounded-xl p-2.5 text-xs text-[#8A6319] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B65F48]" />
                <div className="space-y-0.5">
                  {analysis.metadata.organismAmbiguityWarnings.map((warn, wIdx) => (
                    <p key={wIdx} className="leading-relaxed">{warn}</p>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[#F5F0E8] rounded-2xl p-3.5 border border-[#E2DDD4]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                {t('scientific.targetMolecules')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(analysis.metadata.targetMolecules || []).filter(m => m && m !== 'Not Applicable' && m !== 'Not Reported').length > 0 ? (
                  (analysis.metadata.targetMolecules || []).filter(m => m && m !== 'Not Applicable' && m !== 'Not Reported').map((mol, i) => (
                    <span key={i} className="text-xs font-mono text-[#B65F48] bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#E2DDD4]">
                      {mol}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#687078] italic">Not Reported in Manuscript</span>
                )}
              </div>
            </div>

            <div className="bg-[#F5F0E8] rounded-2xl p-3.5 border border-[#E2DDD4]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
                {t('scientific.hostCells')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(analysis.metadata.cellLines || []).filter(c => c && c !== 'Not Applicable' && c !== 'Not Reported').length > 0 ? (
                  (analysis.metadata.cellLines || []).filter(c => c && c !== 'Not Applicable' && c !== 'Not Reported').map((cell, i) => (
                    <span key={i} className="text-xs font-mono text-[#263F50] bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#E2DDD4]">
                      {cell}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#687078] italic">Not Reported / Cell-Free</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Internal Section Navigation Tabs */}
      <div className="flex items-center gap-1.5 bg-[#FFFFFF] p-1.5 rounded-2xl border border-[#E2DDD4] shadow-sm overflow-x-auto">
        <button
          onClick={() => setActiveSection('digest')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
            activeSection === 'digest'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <BrainCircuit className="w-4 h-4" />
          <span>{t('analysis.tabDigest')}</span>
        </button>

        <button
          onClick={() => setActiveSection('methods')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
            activeSection === 'methods'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <Microscope className="w-4 h-4" />
          <span>{t('analysis.tabMethods')}</span>
        </button>

        <button
          onClick={() => setActiveSection('findings')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
            activeSection === 'findings'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <ListChecks className="w-4 h-4" />
          <span>{t('analysis.tabFindings')} ({analysis?.keyFindings.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveSection('verify')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
            activeSection === 'verify'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-[#B65F48]" />
          <span>{t('analysis.tabVerify')} ({analysis?.claimsVerification.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveSection('glossary')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
            activeSection === 'glossary'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>{t('analysis.tabGlossary')} ({analysis?.biotechGlossary.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveSection('rawText')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
            activeSection === 'rawText'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>{t('analysis.tabRawText')}</span>
        </button>

        <button
          onClick={() => setActiveSection('copilot')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap ${
            activeSection === 'copilot'
              ? 'bg-[#263F50] text-white shadow-sm'
              : 'text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8]'
          }`}
        >
          <MessageSquareCode className="w-4 h-4" />
          <span>{t('analysis.tabCopilot')}</span>
        </button>
      </div>

      {/* SECTION 1: EXECUTIVE BIOTECH DIGEST */}
      {activeSection === 'digest' && analysis && (
        <div className="space-y-6">
          
          {/* Multilingual Translation Controls Bar */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <Languages className="w-5 h-5 text-[#B65F48]" />
              <div>
                <span className="text-xs font-bold text-[#263F50] block">
                  Scientific Synthesis Translation
                </span>
                <span className="text-[11px] text-[#687078]">
                  {t('scientific.geneSymbolsNotice')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Toggle original vs translated */}
              {translatedDigest[currentLanguage.code] && (
                <div className="inline-flex rounded-xl bg-[#F5F0E8] p-1 border border-[#E2DDD4]">
                  <button
                    onClick={() => setViewMode('original')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      viewMode === 'original'
                        ? 'bg-white text-[#263F50] shadow-2xs'
                        : 'text-[#687078] hover:text-[#263F50]'
                    }`}
                  >
                    Original [EN]
                  </button>
                  <button
                    onClick={() => setViewMode('translated')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      viewMode === 'translated'
                        ? 'bg-[#263F50] text-white shadow-2xs'
                        : 'text-[#687078] hover:text-[#263F50]'
                    }`}
                  >
                    {currentLanguage.nativeName}
                  </button>
                </div>
              )}

              {/* Translate button */}
              {currentLanguage.code !== 'en' && !translatedDigest[currentLanguage.code] && (
                <button
                  onClick={() => handleTranslateSynthesis(currentLanguage.code)}
                  disabled={isTranslating}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white transition disabled:opacity-50"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{isTranslating ? t('action.translating') : `Translate into ${currentLanguage.nativeName}`}</span>
                </button>
              )}
            </div>
          </div>

          {/* Translation Result Banner if active */}
          {viewMode === 'translated' && translatedDigest[currentLanguage.code] && (
            <div className="bg-[#DCE5DE] border border-[#E2DDD4] rounded-2xl p-4 text-xs text-[#263F50] space-y-2">
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#263F50]" />
                  <span>Translated Output: {currentLanguage.name} ({currentLanguage.nativeName})</span>
                </span>
                <span className="text-[10px] text-[#687078] font-mono">
                  Original Source: Preserved
                </span>
              </div>
              <div className="p-3 bg-white/70 rounded-xl font-mono text-[11px] whitespace-pre-line text-[#30363B] leading-relaxed">
                {translatedDigest[currentLanguage.code].raw}
              </div>
            </div>
          )}

          {/* Digest Grid (Original or Secondary Cards) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Primary Breakthrough */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-2 text-[#B65F48]">
                <Sparkles className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">{t('analysis.primaryBreakthrough')}</h3>
              </div>
              <p className="text-sm text-[#30363B] font-medium leading-relaxed">
                {analysis.executiveSummary.primaryBreakthrough}
              </p>
            </div>

            {/* Core Scientific Hypothesis */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-2 text-[#263F50]">
                <Target className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">{t('analysis.coreHypothesis')}</h3>
              </div>
              <p className="text-sm text-[#30363B] leading-relaxed">
                {analysis.executiveSummary.coreHypothesis}
              </p>
            </div>

            {/* Biological Bottleneck */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-2 text-[#687078]">
                <HelpCircle className="w-4 h-4 text-[#263F50]" />
                <h3 className="text-xs font-bold uppercase tracking-wider">{t('analysis.problemStatement')}</h3>
              </div>
              <p className="text-sm text-[#30363B] leading-relaxed">
                {analysis.executiveSummary.problemStatement}
              </p>
            </div>

            {/* Biotech Significance */}
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-2 text-[#263F50]">
                <Dna className="w-4 h-4 text-[#B65F48]" />
                <h3 className="text-xs font-bold uppercase tracking-wider">{t('analysis.biotechImpact')}</h3>
              </div>
              <p className="text-sm text-[#30363B] leading-relaxed">
                {analysis.executiveSummary.biotechSignificance}
              </p>
            </div>

            {/* Early Stage Student Takeaway */}
            <div className="bg-[#F5F0E8] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm md:col-span-2">
              <div className="flex items-center gap-2 mb-2 text-[#263F50]">
                <GraduationCap className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">{t('analysis.studentTakeaway')}</h3>
              </div>
              <p className="text-sm text-[#30363B] leading-relaxed italic">
                "{analysis.executiveSummary.studentTakeaway}"
              </p>
            </div>

          </div>

          {/* Quick Actions Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl">
            <div className="flex items-center gap-2 text-xs text-[#687078]">
              <Info className="w-4 h-4 text-[#263F50]" />
              <span>{t('analysis.comparePrompt')}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onNavigateToCompare}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#263F50] hover:bg-[#1C2E3B] text-white transition"
              >
                <span>{t('nav.comparePapers')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onNavigateToEvidenceMap}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
              >
                <span>{t('nav.evidenceMap')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: METHODOLOGY & CONTROLS AUDIT */}
      {activeSection === 'methods' && analysis && (
        <div className="space-y-6">
          
          {/* Experimental Design Overview */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#687078] mb-2">
              {t('analysis.experimentalArch')}
            </h3>
            <p className="text-sm text-[#30363B] leading-relaxed font-medium">
              {analysis.methodologyAudit.experimentalDesign}
            </p>
          </div>

          {/* Assays & Techniques Table */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
              <h3 className="text-sm font-bold text-[#263F50]">
                {t('analysis.assaysUsed')}
              </h3>
              <span className="text-xs text-[#687078] font-mono">
                {analysis.methodologyAudit.assaysAndTechniques.length} {t('common.actions')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.methodologyAudit.assaysAndTechniques.map((assay, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#263F50]">
                      {assay.name}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      assay.rigorLevel?.includes('Synopsized') || assay.rigorLevel === 'High'
                        ? 'bg-[#DCE5DE] text-[#263F50]'
                        : assay.rigorLevel === 'Standard'
                        ? 'bg-[#FFFFFF] text-[#687078] border border-[#E2DDD4]'
                        : 'bg-[#B65F48]/15 text-[#B65F48]'
                    }`}>
                      {assay.rigorLevel?.includes('Synopsized') ? assay.rigorLevel : `${assay.rigorLevel} Rigor`}
                    </span>
                  </div>
                  <p className="text-xs text-[#30363B]">
                    {assay.purpose}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Controls Audit (Positive, Negative, Vehicle) */}
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
              <div>
                <h3 className="text-sm font-bold text-[#263F50]">
                  {t('analysis.controlsAudit')}
                </h3>
                <p className="text-xs text-[#687078]">
                  {t('analysis.positiveControls')} &amp; {t('analysis.negativeControls')}
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#B65F48]" />
            </div>

            <div className="space-y-3">
              {analysis.methodologyAudit.controlsAudit.map((ctrl, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#263F50]">
                        {ctrl.controlType} Control
                      </span>
                      {ctrl.description?.includes('Not Applicable') ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#687078] bg-[#E2DDD4]/60 px-2 py-0.5 rounded">
                          <span>Not Applicable (Review Content)</span>
                        </span>
                      ) : ctrl.isAdequate ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#263F50] bg-[#DCE5DE] px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-[#263F50]" />
                          <span>Adequately Controlled</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B65F48] bg-[#B65F48]/15 px-2 py-0.5 rounded">
                          <AlertTriangle className="w-3 h-3 text-[#B65F48]" />
                          <span>Potential Confounding</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs font-medium text-[#30363B]">
                    {ctrl.description}
                  </p>
                  <p className="text-xs text-[#687078] bg-[#FFFFFF] p-2.5 rounded-xl border border-[#E2DDD4]">
                    Evaluation: {ctrl.evaluation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Statistical Power & Sample Sizes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-2">
                {t('analysis.sampleSizeReplicates')}
              </span>
              <p className="text-xs sm:text-sm text-[#30363B] leading-relaxed">
                {analysis.methodologyAudit.sampleSizeAndReplicates}
              </p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-2">
                {t('analysis.statisticalMethods')}
              </span>
              <p className="text-xs sm:text-sm text-[#30363B] leading-relaxed font-mono">
                {analysis.methodologyAudit.statisticalMethods}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: KEY EMPIRICAL FINDINGS */}
      {activeSection === 'findings' && analysis && (
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-[#263F50] mb-1">
              Grounded Empirical Discoveries
            </h3>
            <p className="text-xs text-[#687078]">
              Specific factual findings linked to verbatim citations and quantitative metrics.
            </p>
          </div>

          {/* Scientific Caveat Alert Banner */}
          {analysis.claimsVerification.some(c => c.confidenceRating?.includes('Speculative') || c.potentialCaveats?.includes('Unverified') || c.confidenceRating?.includes('Unverified')) && (
            <div className="bg-[#F5F0E8] border border-[#B65F48]/40 rounded-2xl p-4 flex items-start gap-3 text-xs">
              <AlertTriangle className="w-4 h-4 text-[#B65F48] shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-[#263F50] mb-0.5">Scientific Rigor & Uncertainty Notice</h4>
                <p className="text-[#687078]">
                  This publication contains both primary empirical measurements and theoretical discussion/hypotheses. Each finding is tagged below to distinguish direct wet-lab/computational readouts from exploratory proposals.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {analysis.keyFindings.map((finding, idx) => {
              const isHypothesis = /hypothesi|speculat|theoret|might|suggest|propos/i.test(finding.claim + ' ' + (finding.supportingQuote || ''));
              return (
              <div key={idx} className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-[#B65F48]">
                        Finding #{idx + 1}
                      </span>
                      {isHypothesis ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F5F0E8] text-[#B65F48] border border-[#B65F48]/30">
                          Hypothesis / Discussion
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#DCE5DE] text-[#263F50] border border-[#263F50]/20">
                          Empirical Observation
                        </span>
                      )}
                      {finding.isVerbatimVerified === false ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#B65F48]/10 text-[#B65F48] border border-[#B65F48]/30">
                          Unverified in Text
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#DCE5DE]/60 text-[#263F50]">
                          Verified in Manuscript
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-[#263F50] leading-snug">
                      {finding.claim}
                    </h4>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                    finding.evidenceStrength === 'Strong'
                      ? 'bg-[#DCE5DE] text-[#263F50]'
                      : 'bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4]'
                  }`}>
                    {finding.evidenceStrength} Evidence
                  </span>
                </div>

                <div className="p-3 bg-[#F5F0E8] rounded-2xl border border-[#E2DDD4] text-xs">
                  <span className="font-bold text-[#263F50] block mb-1">
                    Quantitative Metric / Outcome:
                  </span>
                  <span className="font-mono text-[#B65F48] font-bold">
                    {finding.quantitativeMetrics}
                  </span>
                </div>

                {finding.supportingQuote && (
                  <div className="p-3 bg-[#FFFFFF] rounded-2xl border border-[#E2DDD4] text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#687078]">
                        <Quote className="w-3 h-3 text-[#B65F48]" />
                        <span>{t('scientific.originalQuote')} ({finding.sectionAnchor})</span>
                      </div>
                      <button
                        onClick={() => {
                          setPassageInspectionQuote(finding.supportingQuote);
                          setActiveSection('rawText');
                        }}
                        className="text-[11px] font-bold text-[#263F50] hover:text-[#B65F48] flex items-center gap-1 transition"
                      >
                        <span>Locate in Manuscript</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                    <blockquote className="text-xs text-[#30363B] italic">
                      "{finding.supportingQuote}"
                    </blockquote>
                  </div>
                )}
              </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 4: CLAIMS & HYPOTHESES AUDIT */}
      {activeSection === 'verify' && (
        <VerifyView 
          paper={paper} 
          onNavigateToEvidenceMap={onNavigateToEvidenceMap} 
        />
      )}

      {/* SECTION 5: BIOTECH GLOSSARY */}
      {activeSection === 'glossary' && analysis && (
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#263F50]">
                Biotechnology & Molecular Terminology Glossary
              </h3>
              <p className="text-xs text-[#687078]">
                Domain-specific terminology parsed directly from this publication.
              </p>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[#687078] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={glossaryFilter}
                onChange={(e) => setGlossaryFilter(e.target.value)}
                placeholder="Filter terms..."
                className="pl-9 pr-3 py-1.5 text-xs bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl text-[#30363B] focus:outline-none focus:border-[#263F50]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.biotechGlossary
              .filter(item => !glossaryFilter || item.term.toLowerCase().includes(glossaryFilter.toLowerCase()) || item.definition.toLowerCase().includes(glossaryFilter.toLowerCase()))
              .map((item, idx) => (
                <div key={idx} className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-5 shadow-sm space-y-2">
                  <span className="text-xs font-bold text-[#263F50] font-mono block">
                    {item.term}
                  </span>
                  <p className="text-xs text-[#30363B] leading-relaxed">
                    {item.definition}
                  </p>
                  {item.contextInPaper && (
                    <p className="text-[11px] text-[#687078] bg-[#F5F0E8] p-2 rounded-xl italic">
                      In this paper: "{item.contextInPaper}"
                    </p>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* SECTION 6: RAW MANUSCRIPT TEXT */}
      {activeSection === 'rawText' && (
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#263F50]" />
              <h3 className="text-sm font-bold text-[#263F50]">
                Original Extracted Manuscript Text
              </h3>
            </div>
            <span className="text-xs font-mono text-[#687078]">
              {paper.fullText ? `${paper.fullText.length.toLocaleString()} characters` : 'Abstract only'}
            </span>
          </div>

          {/* Passage Locator Banner */}
          {passageInspectionQuote && (
            <div className="p-3.5 rounded-2xl bg-[#DCE5DE]/60 border border-[#263F50]/20 flex items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5 min-w-0">
                <span className="text-[10px] uppercase font-bold text-[#263F50] block tracking-wider">
                  Target Passage Located &amp; Highlighted:
                </span>
                <p className="font-serif italic text-[#30363B] truncate">
                  "{passageInspectionQuote}"
                </p>
              </div>
              <button
                onClick={() => setPassageInspectionQuote(null)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-[#E2DDD4] text-[#687078] hover:text-[#263F50] shrink-0"
              >
                Clear Highlight
              </button>
            </div>
          )}

          <div className="p-4 bg-[#F5F0E8] rounded-2xl border border-[#E2DDD4] max-h-[600px] overflow-y-auto">
            {passageInspectionQuote && (paper.fullText || paper.abstract).includes(passageInspectionQuote) ? (
              <pre className="text-xs font-mono text-[#30363B] whitespace-pre-wrap leading-relaxed">
                {(() => {
                  const full = paper.fullText || paper.abstract;
                  const idx = full.indexOf(passageInspectionQuote);
                  const before = full.slice(0, idx);
                  const match = full.slice(idx, idx + passageInspectionQuote.length);
                  const after = full.slice(idx + passageInspectionQuote.length);
                  return (
                    <>
                      {before}
                      <mark className="bg-[#B65F48]/30 text-[#263F50] font-bold px-1 py-0.5 rounded border border-[#B65F48]/40 shadow-xs">
                        {match}
                      </mark>
                      {after}
                    </>
                  );
                })()}
              </pre>
            ) : (
              <pre className="text-xs font-mono text-[#30363B] whitespace-pre-wrap leading-relaxed">
                {paper.fullText || paper.abstract}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* SECTION 7: AI AUDITOR COPILOT */}
      {activeSection === 'copilot' && (
        <AssistantView paper={paper} />
      )}

    </div>
  );
};
