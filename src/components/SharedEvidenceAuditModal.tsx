import React from 'react';
import { 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  HelpCircle, 
  ExternalLink, 
  FileText, 
  Quote, 
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import { SharedEvidenceStatus, EvidenceType } from '../types';

interface SharedEvidenceAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  claim: string;
  sourcePaperTitle: string;
  sourcePaperYear?: string;
  sourceSection?: string;
  supportingQuote?: string;
  status: SharedEvidenceStatus;
  evidenceType: EvidenceType;
  uncertaintyNotes?: string;
  doi?: string;
}

export const SharedEvidenceAuditModal: React.FC<SharedEvidenceAuditModalProps> = ({
  isOpen,
  onClose,
  claim,
  sourcePaperTitle,
  sourcePaperYear,
  sourceSection,
  supportingQuote,
  status,
  evidenceType,
  uncertaintyNotes,
  doi
}) => {
  if (!isOpen) return null;

  const getStatusBadge = () => {
    switch (status) {
      case 'verified_against_source':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Verified Against Source
          </span>
        );
      case 'partially_supported':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Partially Supported
          </span>
        );
      case 'conflicting_evidence':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            Conflicting Evidence
          </span>
        );
      case 'external_source_unavailable':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
            External Source Unavailable
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
            Requires Human Review
          </span>
        );
    }
  };

  const getEvidenceTypeLabel = () => {
    switch (evidenceType) {
      case 'direct_evidence':
        return { label: 'Direct Empirical Finding', desc: 'Quantitative measurement or direct observation from peer-reviewed experimental assays.' };
      case 'author_interpretation':
        return { label: 'Author Interpretation / Discussion', desc: 'Discussion synthesis or proposed conceptual model presented by study authors.' };
      case 'computational_inference':
        return { label: 'Computational Inference', desc: 'Algorithmically derived association, clustering, or statistical modeling projection.' };
      case 'unverified_hypothesis':
        return { label: 'Unverified Scientific Hypothesis', desc: 'Plausible theoretical proposition requiring future experimental wet-lab falsification.' };
    }
  };

  const evTypeInfo = getEvidenceTypeLabel();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
      <div 
        className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-2xl max-w-2xl w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2DDD4]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#B65F48]" />
            <h3 className="font-editorial text-lg font-bold text-[#263F50]">
              Scientific Evidence & Provenance Audit
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Status and Type Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {getStatusBadge()}
            <span className="px-2.5 py-1 rounded-full bg-[#F5F0E8] text-[#263F50] font-semibold border border-[#E2DDD4]">
              {evTypeInfo.label}
            </span>
          </div>

          {/* Primary Claim */}
          <div className="p-3.5 bg-[#F9F7F2] rounded-xl border border-[#E2DDD4]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#687078] block mb-1">
              Evaluated Scientific Claim
            </span>
            <p className="text-sm font-medium text-[#263F50] leading-relaxed">
              "{claim}"
            </p>
          </div>

          {/* Source Document */}
          <div className="p-3.5 bg-[#FFFFFF] rounded-xl border border-[#E2DDD4]">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#687078] mb-1">
              <span className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#B65F48]" />
                Primary Source Publication
              </span>
              {doi && (
                <a
                  href={`https://doi.org/${doi}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#B65F48] hover:underline flex items-center gap-1"
                >
                  DOI: {doi} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <p className="font-semibold text-[#263F50]">
              {sourcePaperTitle} {sourcePaperYear ? `(${sourcePaperYear})` : ''}
            </p>
            {sourceSection && (
              <span className="text-[11px] text-[#687078] block mt-0.5">
                Section: <span className="text-[#263F50] font-medium">{sourceSection}</span>
              </span>
            )}
          </div>

          {/* Exact Verbatim Quote */}
          {supportingQuote && (
            <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1 mb-1">
                <Quote className="w-3 h-3" /> Verbatim Source Passage (Anchored)
              </span>
              <p className="italic text-[#263F50] leading-relaxed">
                "{supportingQuote}"
              </p>
            </div>
          )}

          {/* Uncertainty / Scientific Note */}
          <div className="p-3 bg-[#F5F0E8] rounded-xl text-[11px] text-[#55606A] leading-relaxed border border-[#E2DDD4]">
            <span className="font-semibold text-[#263F50] block mb-0.5">Scientific Rigor & Reproducibility Standard:</span>
            {uncertaintyNotes || evTypeInfo.desc}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#263F50] text-white hover:bg-[#1E3240] transition"
          >
            Close Provenance Audit
          </button>
        </div>
      </div>
    </div>
  );
};
