import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  X, 
  Star, 
  CheckCircle2, 
  ShieldCheck, 
  Send,
  HelpCircle,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { trackFeedbackSubmitted } from '../services/analytics';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t, currentLanguage } = useI18n();
  const [feedbackType, setFeedbackType] = useState<
    'evidence_accuracy' | 'feature_request' | 'bug_report' | 'general'
  >('evidence_accuracy');
  const [rating, setRating] = useState<number>(5);
  const [comments, setComments] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const openTimeRef = useRef<number>(0);

  useEffect(() => {
    if (isOpen) {
      openTimeRef.current = performance.now();
      setIsSubmitted(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comments.trim()) return;

    const durationMs = performance.now() - openTimeRef.current;

    // Track analytics event with strictly sanitized parameters
    trackFeedbackSubmitted({
      feedbackType,
      rating,
      durationMs: Math.round(durationMs),
    });

    setIsSending(true);

    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feedbackType,
          rating,
          comments: comments.trim(),
          language: currentLanguage.code,
        }),
      });
    } catch (err) {
      console.warn('[Feedback] Offline or API unreachable, logged locally:', err);
    } finally {
      setIsSending(false);
      setIsSubmitted(true);
      setTimeout(() => {
        setIsSubmitted(false);
        setComments('');
        onClose();
      }, 2000);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div 
        className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl w-full max-w-lg shadow-xl overflow-hidden animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-modal-title"
      >
        {/* Header */}
        <div className="bg-[#FAF7F2] border-b border-[#E2DDD4] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#263F50] text-[#DCE5DE]">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 id="feedback-modal-title" className="font-editorial text-base font-bold text-[#263F50]">
                Research Feedback & Scientific Inquiries
              </h2>
              <p className="text-[11px] text-[#687078]">
                Help us refine evidence grounding, citation tracing, and bioprocess models
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[#687078] hover:text-[#263F50] hover:bg-[#E2DDD4]/60 transition cursor-pointer"
            aria-label="Close feedback modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#DCE5DE] text-[#263F50] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-[#345E53]" />
            </div>
            <h3 className="font-editorial text-lg font-bold text-[#263F50]">
              Feedback Received
            </h3>
            <p className="text-xs text-[#687078] max-w-sm mx-auto leading-relaxed">
              Thank you for contributing to Jeonseung Research. Your telemetry and evaluation have been recorded securely.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Feedback Category */}
            <div>
              <label className="text-xs font-bold text-[#263F50] block mb-2">
                Feedback Focus Area
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'evidence_accuracy', label: 'Evidence & Citations' },
                  { id: 'feature_request', label: 'Feature Suggestion' },
                  { id: 'bug_report', label: 'Technical Issue' },
                  { id: 'general', label: 'General Experience' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFeedbackType(item.id as any)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition text-left cursor-pointer ${
                      feedbackType === item.id
                        ? 'bg-[#263F50] text-white border-[#263F50] shadow-2xs'
                        : 'bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4] hover:bg-[#E2DDD4]/60'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Satisfaction Rating */}
            <div>
              <label className="text-xs font-bold text-[#263F50] block mb-1.5">
                Evaluation Rating
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1.5 rounded-lg hover:bg-[#F5F0E8] transition cursor-pointer"
                    aria-label={`Rate ${star} of 5`}
                  >
                    <Star
                      className={`w-6 h-6 transition ${
                        star <= rating
                          ? 'fill-[#B65F48] text-[#B65F48]'
                          : 'text-[#E2DDD4]'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-xs font-mono font-bold text-[#263F50] ml-2">
                  {rating === 5 ? 'Excellent' : rating === 4 ? 'Very Good' : rating === 3 ? 'Good' : rating === 2 ? 'Fair' : 'Needs Improvement'}
                </span>
              </div>
            </div>

            {/* Optional Comments */}
            <div>
              <label className="text-xs font-bold text-[#263F50] block mb-1">
                Notes & Suggestions <span className="text-[#687078] font-normal">(Optional)</span>
              </label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Share your thoughts on scientific rigor, UI clarity, or missing biotechnology tools..."
                rows={3}
                className="w-full p-3 bg-[#FAF7F2] border border-[#E2DDD4] rounded-xl text-xs text-[#30363B] placeholder-[#687078] focus:outline-none focus:border-[#263F50] resize-none"
              />
            </div>

            {/* Privacy Guarantee Note */}
            <div className="bg-[#F5F0E8] rounded-xl p-3 border border-[#E2DDD4] flex items-start gap-2 text-[11px] text-[#687078] leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-[#345E53] shrink-0 mt-0.5" />
              <span>
                <strong>Privacy Guaranteed:</strong> Analytics only records the category and numeric rating. Manuscript contents, titles, personal credentials, and research text are never collected or sent to Google Analytics.
              </span>
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2DDD4]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#687078] hover:bg-[#F5F0E8] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#263F50] hover:bg-[#1E3342] shadow-sm transition active:scale-95 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Feedback</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
