import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Quote, 
  FlaskConical, 
  Target, 
  Search,
  ExternalLink,
  ChevronRight,
  Info
} from 'lucide-react';
import { ResearchPaper, ClaimVerificationAuditResult } from '../types';
import { verifyClaimApi } from '../services/apiService';
import { useI18n } from '../i18n/I18nContext';

interface VerifyViewProps {
  paper: ResearchPaper;
  initialClaimToAudit?: string;
  onNavigateToEvidenceMap?: () => void;
}

export const VerifyView: React.FC<VerifyViewProps> = ({
  paper,
  initialClaimToAudit = '',
  onNavigateToEvidenceMap,
}) => {
  const { t, currentLanguage } = useI18n();
  const [claimInput, setClaimInput] = useState(initialClaimToAudit);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<ClaimVerificationAuditResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activePaperIdRef = React.useRef(paper.id);

  // Clear previous paper's audit state when switching publications
  React.useEffect(() => {
    activePaperIdRef.current = paper.id;
    setAuditResult(null);
    setClaimInput(initialClaimToAudit || '');
    setError(null);
    setIsAuditing(false);
  }, [paper.id, initialClaimToAudit]);

  const claimsVerificationList = paper.analysis?.claimsVerification || [];

  const handleAuditClaim = async (claimToTest?: string) => {
    const textToAudit = claimToTest || claimInput;
    if (!textToAudit.trim()) {
      setError(t('verify.inputPlaceholder'));
      return;
    }

    const auditingPaperId = paper.id;
    setIsAuditing(true);
    setError(null);
    if (claimToTest) setClaimInput(claimToTest);

    try {
      const result = await verifyClaimApi({
        claim: textToAudit,
        paperContext: paper.fullText || paper.abstract,
        language: currentLanguage.code,
      });
      // Guard against race condition: Only set state if still viewing the same paper
      if (activePaperIdRef.current === auditingPaperId) {
        setAuditResult(result);
      }
    } catch (err: any) {
      if (activePaperIdRef.current === auditingPaperId) {
        setError(err?.message || 'Failed to verify claim with scientific engine');
      }
    } finally {
      if (activePaperIdRef.current === auditingPaperId) {
        setIsAuditing(false);
      }
    }
  };

  const getVerdictStyle = (verdict: string) => {
    switch (verdict) {
      case 'Supported':
        return {
          bg: 'bg-[#DCE5DE] border-[#263F50]/30 text-[#263F50]',
          badge: 'bg-[#263F50] text-[#FFFFFF] font-bold',
          icon: <CheckCircle2 className="w-5 h-5 text-[#263F50]" />
        };
      case 'Partially Supported':
        return {
          bg: 'bg-[#F5F0E8] border-[#B65F48]/40 text-[#263F50]',
          badge: 'bg-[#B65F48] text-[#FFFFFF] font-bold',
          icon: <AlertTriangle className="w-5 h-5 text-[#B65F48]" />
        };
      case 'Contradicted / Unsupported':
        return {
          bg: 'bg-[#F5F0E8] border-[#B65F48] text-[#B65F48]',
          badge: 'bg-[#B65F48] text-white font-bold',
          icon: <XCircle className="w-5 h-5 text-[#B65F48]" />
        };
      default:
        return {
          bg: 'bg-[#F5F0E8] border-[#E2DDD4] text-[#687078]',
          badge: 'bg-[#687078] text-white font-bold',
          icon: <HelpCircle className="w-5 h-5 text-[#687078]" />
        };
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="w-5 h-5 text-[#B65F48]" />
          <h2 className="font-editorial text-xl font-bold text-[#263F50]">
            {t('verify.bannerTitle')}
          </h2>
        </div>
        <p className="text-xs text-[#687078] mb-4">
          {t('verify.bannerSubtitle')}
        </p>

        {/* Custom Claim Input Form */}
        <div className="bg-[#F5F0E8] rounded-2xl p-3 border border-[#E2DDD4] focus-within:border-[#B65F48] transition">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#687078] mb-1.5">
            {t('scientific.originalQuote')} <span className="text-[#263F50] font-bold">"{paper.title.slice(0, 50)}..."</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={claimInput}
              onChange={(e) => setClaimInput(e.target.value)}
              placeholder={t('verify.inputPlaceholder')}
              className="flex-1 bg-transparent text-xs sm:text-sm text-[#30363B] placeholder-[#687078] focus:outline-none font-medium px-1"
              onKeyDown={(e) => e.key === 'Enter' && handleAuditClaim()}
            />
            <button
              onClick={() => handleAuditClaim()}
              disabled={isAuditing || !claimInput.trim()}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white transition shadow-sm disabled:opacity-50 active:scale-95 shrink-0"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isAuditing ? 'animate-spin' : ''}`} />
              <span>{isAuditing ? t('verify.auditing') : t('verify.auditButton')}</span>
            </button>
          </div>
        </div>

        {/* Suggested Quick Claims */}
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          <span className="text-[11px] text-[#687078] font-bold">{t('common.actions')}:</span>
          {claimsVerificationList.slice(0, 3).map((c, i) => (
            <button
              key={i}
              onClick={() => handleAuditClaim(c.claimText)}
              className="text-[11px] text-[#30363B] hover:text-[#B65F48] bg-[#F5F0E8] hover:bg-[#DCE5DE]/50 px-2.5 py-1 rounded-lg border border-[#E2DDD4] truncate max-w-[280px] transition text-left"
              title={c.claimText}
            >
              "{c.claimText.slice(0, 36)}..."
            </button>
          ))}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="bg-[#FFFFFF] border border-[#B65F48] rounded-2xl p-4 text-xs text-[#B65F48] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Audit Result Display */}
      {auditResult && (
        <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2DDD4]">
            <div className="flex items-center gap-3">
              {getVerdictStyle(auditResult.verdict).icon}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block">
                  {t('verify.verdict')}
                </span>
                <span className="text-sm font-bold text-[#263F50]">
                  {auditResult.verdict}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {auditResult.verificationFlag && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                  auditResult.verificationFlag.includes('Verified') 
                    ? 'bg-[#263F50] text-[#FFFFFF]' 
                    : (auditResult.verificationFlag.includes('Semantic') ? 'bg-[#DCE5DE] text-[#263F50]' : 'bg-[#B65F48] text-white')
                }`}>
                  {auditResult.verificationFlag}
                </span>
              )}
              {auditResult.quoteStatus && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E2DDD4] text-[#30363B] font-mono">
                  {auditResult.quoteStatus}
                </span>
              )}
              <span className="text-xs text-[#687078]">{t('verify.confidence')}:</span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#DCE5DE] text-[#263F50]">
                {auditResult.confidenceScore} / 100
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#687078] mb-1">
              {t('verify.verdict')}
            </h3>
            <p className="text-xs sm:text-sm text-[#30363B] leading-relaxed">
              {auditResult.summaryExplanation}
            </p>
          </div>

          {/* Original Verbatim Passage */}
          {auditResult.originalVerbatimPassage && auditResult.originalVerbatimPassage !== 'Not found in provided manuscript' && (
            <div className="bg-[#F5F0E8] p-3.5 rounded-xl border border-[#263F50]/20 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#263F50] block">
                ORIGINAL VERBATIM PASSAGE
              </span>
              <p className="text-xs text-[#30363B] font-serif italic">
                "{auditResult.originalVerbatimPassage}"
              </p>
            </div>
          )}

          {/* Excerpts */}
          {auditResult.evidenceExcerpts && auditResult.evidenceExcerpts.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#687078] mb-2 flex items-center gap-1.5">
                <Quote className="w-3.5 h-3.5 text-[#263F50]" />
                <span>{t('verify.excerpts')}</span>
              </h3>
              <div className="space-y-2">
                {auditResult.evidenceExcerpts.map((excerpt, idx) => (
                  <div key={idx} className="bg-[#F5F0E8] p-3 rounded-xl border border-[#E2DDD4] text-xs space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#B65F48]">
                      <span>{t('scientific.section')}: {excerpt.section}</span>
                      <span className="text-[#687078]">{excerpt.relation}</span>
                    </div>
                    <p className="font-serif italic text-[#30363B]">
                      "{excerpt.quote}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing Controls & Validation Suggestion */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            <div className="bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4] text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#B65F48] block mb-1">
                {t('verify.missingControls')}
              </span>
              <ul className="list-disc list-inside space-y-1 text-[#30363B]">
                {auditResult.missingControlsOrConfounders.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="bg-[#DCE5DE]/40 p-4 rounded-2xl border border-[#E2DDD4] text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#263F50] block mb-1">
                {t('verify.validationExperiment')}
              </span>
              <p className="text-[#30363B] leading-relaxed">
                {auditResult.suggestedValidationExperiment}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Pre-audited Claims in Active Paper */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <h3 className="font-editorial text-lg font-bold text-[#263F50] mb-3">
          {t('analysis.claimsAuditTitle')} ({claimsVerificationList.length})
        </h3>
        <div className="space-y-3">
          {claimsVerificationList.map((item, idx) => (
            <div
              key={item.id || idx}
              className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] space-y-2"
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#DCE5DE] text-[#263F50]">
                  Claim #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.verificationFlag && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                      item.verificationFlag.includes('Verified') 
                        ? 'bg-[#263F50] text-[#FFFFFF]' 
                        : (item.verificationFlag.includes('Semantic') ? 'bg-[#DCE5DE] text-[#263F50]' : 'bg-[#B65F48] text-white')
                    }`}>
                      {item.verificationFlag}
                    </span>
                  )}
                  {item.quoteStatus && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E2DDD4] text-[#30363B] font-mono">
                      {item.quoteStatus}
                    </span>
                  )}
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#263F50] text-white">
                    {item.confidenceRating} ({item.confidenceScore}%)
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#263F50]">
                {item.claimText}
              </p>
              <div className="bg-[#FFFFFF] p-2.5 rounded-xl border border-[#E2DDD4] space-y-1">
                <span className="text-[9px] font-bold uppercase tracking-wider text-[#687078] block">
                  ORIGINAL VERBATIM PASSAGE
                </span>
                <p className="text-xs text-[#30363B] font-serif italic">
                  "{item.originalVerbatimPassage || item.supportingQuote}"
                </p>
              </div>
              {item.potentialCaveats && (
                <p className="text-[11px] text-[#687078]">
                  <strong className="text-[#B65F48]">Auditor Caveat:</strong> {item.potentialCaveats}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
