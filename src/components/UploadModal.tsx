import React, { useState, useRef } from 'react';
import { 
  Upload, 
  X, 
  FileText, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  FileUp, 
  Layers,
  ArrowRight
} from 'lucide-react';
import { extractTextFromPdf } from '../utils/pdfParser';
import { extractReferencesFromManuscript } from '../utils/referenceParser';
import { ResearchPaper } from '../types';
import { analyzePaperApi, detectLanguageApi } from '../services/apiService';
import { useI18n } from '../i18n/I18nContext';
import { 
  trackPaperUploadStarted, 
  trackPaperUploadCompleted, 
  trackAnalysisStarted, 
  trackAnalysisCompleted, 
  trackAnalysisFailed 
} from '../services/analytics';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaperAdded: (paper: ResearchPaper) => void;
  existingPapers?: ResearchPaper[];
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  onPaperAdded,
  existingPapers = [],
}) => {
  const { t, currentLanguage } = useI18n();
  const [activeTab, setActiveTab] = useState<'pdf' | 'paste'>('pdf');
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [authorsInput, setAuthorsInput] = useState('');
  const [journalInput, setJournalInput] = useState('');
  const [yearInput, setYearInput] = useState(new Date().getFullYear().toString());
  
  const [status, setStatus] = useState<'idle' | 'parsing_pdf' | 'analyzing_ai' | 'done' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scannedWarning, setScannedWarning] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const checkPdfPreflight = async (f: File) => {
    setScannedWarning(null);
    try {
      const res = await extractTextFromPdf(f);
      if (res.isScanned) {
        setScannedWarning(res.scannedReason || 'This PDF appears to be a scanned photocopy or bitmap image without selectable text.');
      } else if (res.extractedTitle && !titleInput) {
        setTitleInput(res.extractedTitle);
      }
    } catch {
      // Ignored during preflight
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      if (!titleInput) {
        setTitleInput(selectedFile.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' '));
      }
      checkPdfPreflight(selectedFile);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      setFile(droppedFile);
      if (!titleInput) {
        setTitleInput(droppedFile.name.replace(/\.pdf$/i, '').replace(/[-_]/g, ' '));
      }
      checkPdfPreflight(droppedFile);
    }
  };

  const handleProcessAndIngest = async () => {
    setErrorMsg(null);
    let extractedText = '';
    let resolvedTitle = titleInput.trim();
    let resolvedAuthors = authorsInput ? authorsInput.split(',').map(a => a.trim()) : ['Investigative Author'];
    const uploadStartTime = performance.now();

    try {
      if (activeTab === 'pdf') {
        if (!file) {
          setErrorMsg('Please select a PDF research paper to upload.');
          return;
        }

        trackPaperUploadStarted({
          fileType: 'pdf',
          fileSizeKb: file ? Math.round(file.size / 1024) : undefined,
          source: 'pdf_file',
        });

        setStatus('parsing_pdf');
        setStatusMessage('Extracting readable scientific text & sections from PDF...');
        
        const pdfResult = await extractTextFromPdf(file);
        
        if (pdfResult.isScanned || !pdfResult.text || pdfResult.text.trim().length < 50) {
          setStatus('idle');
          setErrorMsg(
            'This PDF appears to be a scanned image or non-OCR document without selectable text. In accordance with zero-fabrication standards, please select the "Paste Text" tab above to paste the manuscript text directly, or upload a digital-born PDF with a text layer.'
          );
          return;
        }

        extractedText = pdfResult.text;
        if (!resolvedTitle && pdfResult.extractedTitle) {
          resolvedTitle = pdfResult.extractedTitle;
        }
        if (authorsInput.trim().length === 0 && pdfResult.extractedAuthors && pdfResult.extractedAuthors.length > 0) {
          resolvedAuthors = pdfResult.extractedAuthors;
        }

        trackPaperUploadCompleted({
          durationMs: performance.now() - uploadStartTime,
          fileType: 'pdf',
          success: true,
        });
      } else {
        if (!pastedText.trim() || pastedText.length < 50) {
          setErrorMsg('Please paste at least 50 characters of scientific manuscript text.');
          return;
        }

        trackPaperUploadStarted({
          fileType: 'text',
          fileSizeKb: Math.round(pastedText.length / 1024),
          source: 'pasted_text',
        });

        extractedText = pastedText;
        if (!resolvedTitle) {
          resolvedTitle = pastedText.slice(0, 80).split('\n')[0] || 'Uploaded Research Manuscript';
        }

        trackPaperUploadCompleted({
          durationMs: performance.now() - uploadStartTime,
          fileType: 'text',
          success: true,
        });
      }

      setStatus('analyzing_ai');
      setStatusMessage('Auditing methodology, detecting language, and indexing claims...');

      let detectedLang = 'en';
      let langConfidence = 98;
      let isScannedPdf = false;

      try {
        const langRes = await detectLanguageApi(extractedText);
        detectedLang = langRes.language;
        langConfidence = langRes.confidence;
        isScannedPdf = langRes.isScannedPdf;
      } catch (langErr) {
        console.warn('Language detection note:', langErr);
      }

      const paperId = `paper-${Date.now()}`;
      const newPaper: ResearchPaper = {
        id: paperId,
        title: resolvedTitle || 'Uploaded Biotechnology Publication',
        authors: resolvedAuthors,
        journal: journalInput.trim() || 'Manuscript Upload',
        year: yearInput || new Date().getFullYear().toString(),
        abstract: extractedText.slice(0, 600) + '...',
        fullText: extractedText,
        fileName: file?.name || 'Pasted-manuscript.txt',
        fileSize: file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : `${(extractedText.length / 1024).toFixed(1)} KB`,
        uploadedAt: 'Uploaded Just Now',
        isBenchmark: false,
        isAnalyzing: true,
        sourceLanguage: detectedLang,
        sourceLanguageConfidence: langConfidence,
        isScannedPdf,
      };

      const analysisStartTime = performance.now();
      trackAnalysisStarted({
        source: activeTab === 'pdf' ? 'pdf_upload' : 'pasted_text',
        paperId,
      });

      try {
        const analysis = await analyzePaperApi({
          text: extractedText,
          title: resolvedTitle,
          authors: resolvedAuthors.join(', '),
          filename: file?.name,
          language: currentLanguage.code,
        });
        newPaper.analysis = analysis;
        newPaper.title = analysis.metadata.title || newPaper.title;
        newPaper.studyType = analysis.metadata.studyType;
        if (!newPaper.analysis.detectedLanguage) {
          newPaper.analysis.detectedLanguage = detectedLang;
          newPaper.analysis.languageConfidence = langConfidence;
        }

        trackAnalysisCompleted({
          durationMs: performance.now() - analysisStartTime,
          claimsCount: analysis.keyFindings?.length || 0,
          studyType: analysis.metadata?.studyType,
        });
      } catch (analysisErr: any) {
        console.warn('Analysis pipeline note:', analysisErr);
        trackAnalysisFailed({
          durationMs: performance.now() - analysisStartTime,
          errorType: analysisErr?.name || 'analysis_error',
        });
      } finally {
        newPaper.isAnalyzing = false;
      }

      // Extract real references from manuscript text
      try {
        const parsedRefs = extractReferencesFromManuscript(extractedText, existingPapers);
        newPaper.references = parsedRefs;
        newPaper.citesPaperIds = parsedRefs
          .filter(r => r.isVerifiedInLibrary && r.citedPaperId)
          .map(r => r.citedPaperId as string);
      } catch (refErr) {
        console.warn('Reference extraction note:', refErr);
        newPaper.references = [];
        newPaper.citesPaperIds = [];
      }

      if (!newPaper.topicField) {
        newPaper.topicField = newPaper.studyType || 'Biotechnology & Molecular Biology';
      }
      if (newPaper.analysis?.metadata?.year && newPaper.analysis.metadata.year !== 'Not Reported') {
        newPaper.year = newPaper.analysis.metadata.year;
      }
      if (newPaper.analysis?.metadata?.doi && !newPaper.doi && newPaper.analysis.metadata.doi !== 'Not Reported') {
        newPaper.doi = newPaper.analysis.metadata.doi;
      }
      // If DOI still not set, search header of manuscript text
      if (!newPaper.doi) {
        const doiMatch = extractedText.slice(0, 4000).match(/\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/i);
        if (doiMatch) {
          newPaper.doi = doiMatch[1].replace(/[.,;]$/, '');
        }
      }
      if (newPaper.analysis?.metadata?.journalOrSource && newPaper.analysis.metadata.journalOrSource !== 'Not Reported' && (!journalInput.trim() || newPaper.journal === 'Manuscript Upload')) {
        newPaper.journal = newPaper.analysis.metadata.journalOrSource;
      }

      setStatus('done');
      onPaperAdded(newPaper);
      onClose();
    } catch (err: any) {
      console.error('Upload processing failed:', err);
      trackPaperUploadCompleted({
        durationMs: performance.now() - uploadStartTime,
        fileType: activeTab,
        success: false,
      });
      setStatus('error');
      setErrorMsg(err?.message || 'Failed to extract and process research publication.');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative my-auto">
        
        {/* Header */}
        <div className="p-6 border-b border-[#E2DDD4] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#DCE5DE] text-[#263F50]">
              <FileUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#263F50] tracking-tight">
                {t('upload.modalTitle')}
              </h2>
              <p className="text-xs text-[#687078]">
                {t('upload.modalSubtitle')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#687078] hover:text-[#263F50] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="p-6 pb-0 shrink-0">
          <div className="flex items-center gap-2 bg-[#F5F0E8] p-1 rounded-2xl border border-[#E2DDD4] text-xs">
            <button
              onClick={() => setActiveTab('pdf')}
              className={`flex-1 py-2 rounded-xl font-semibold transition ${
                activeTab === 'pdf'
                  ? 'bg-[#263F50] text-white shadow-sm'
                  : 'text-[#687078] hover:text-[#263F50]'
              }`}
            >
              {t('upload.tabPdf')}
            </button>
            <button
              onClick={() => setActiveTab('paste')}
              className={`flex-1 py-2 rounded-xl font-semibold transition ${
                activeTab === 'paste'
                  ? 'bg-[#263F50] text-white shadow-sm'
                  : 'text-[#687078] hover:text-[#263F50]'
              }`}
            >
              {t('upload.tabPaste')}
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
          
          {activeTab === 'pdf' ? (
            <>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#E2DDD4] hover:border-[#B65F48] rounded-2xl p-8 text-center cursor-pointer transition bg-[#F5F0E8]/40 hover:bg-[#F5F0E8]"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={handleFileSelect}
              />
              <div className="w-12 h-12 rounded-2xl bg-[#DCE5DE] text-[#263F50] mx-auto flex items-center justify-center mb-3">
                <Upload className="w-6 h-6" />
              </div>
              {file ? (
                <div>
                  <p className="text-sm font-bold text-[#263F50] mb-1">{file.name}</p>
                  <p className="text-xs text-[#687078] font-mono">
                    {(file.size / 1024 / 1024).toFixed(2)} MB • {t('common.active')}
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-bold text-[#263F50] mb-1">
                    {t('upload.dropzoneTitle')}
                  </p>
                  <p className="text-xs text-[#687078]">
                    {t('upload.dropzoneSubtitle')}
                  </p>
                </div>
              )}
            </div>

            {scannedWarning && (
              <div className="p-3.5 bg-[#B65F48]/10 border border-[#B65F48]/30 rounded-2xl flex items-start gap-3 text-left">
                <AlertCircle className="w-4 h-4 text-[#B65F48] shrink-0 mt-0.5" />
                <div className="flex-1 text-xs text-[#263F50]">
                  <div className="font-bold text-[#B65F48] mb-0.5">Scanned Image / Non-OCR PDF Detected</div>
                  <p className="text-[11px] text-[#687078] leading-relaxed mb-2.5">
                    {scannedWarning} In accordance with our zero-hallucination policy, factual claims must cite real selectable text. Switch to the text paste tab to paste the transcribed manuscript directly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('paste');
                      setScannedWarning(null);
                    }}
                    className="px-3 py-1.5 bg-[#263F50] hover:bg-[#1B2F3D] text-white rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-[0.98]"
                  >
                    <span>Switch to Paste Text</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </>
          ) : (
            <div>
              <label className="block text-xs font-bold text-[#263F50] mb-1.5">
                {t('upload.pastePlaceholder')}
              </label>
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={t('upload.pastePlaceholder')}
                rows={6}
                className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl p-3.5 text-xs text-[#30363B] font-mono focus:outline-none focus:ring-1 focus:ring-[#B65F48]"
              />
            </div>
          )}

          {/* Metadata Overrides */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-[#687078] mb-1">
                {t('upload.titleLabel')}
              </label>
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Auto-detected if blank"
                className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl px-3 py-2 text-xs text-[#30363B] focus:outline-none focus:ring-1 focus:ring-[#B65F48]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#687078] mb-1">
                {t('upload.authorsLabel')}
              </label>
              <input
                type="text"
                value={authorsInput}
                onChange={(e) => setAuthorsInput(e.target.value)}
                placeholder="e.g. Jinek, Doudna"
                className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl px-3 py-2 text-xs text-[#30363B] focus:outline-none focus:ring-1 focus:ring-[#B65F48]"
              />
            </div>
          </div>

          {/* Status Progress */}
          {status !== 'idle' && (
            <div className="bg-[#DCE5DE]/50 p-3 rounded-xl border border-[#E2DDD4] flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-[#263F50] animate-spin shrink-0" />
              <div className="text-xs text-[#263F50] font-medium">
                {statusMessage}
              </div>
            </div>
          )}

          {/* Error display */}
          {errorMsg && (
            <div className="bg-[#FFFFFF] border border-[#B65F48] rounded-xl p-3 text-xs text-[#B65F48] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#B65F48] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-[#E2DDD4] bg-[#F5F0E8] flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#687078] hover:text-[#263F50] transition"
          >
            {t('common.cancel')}
          </button>

          <button
            onClick={handleProcessAndIngest}
            disabled={status === 'parsing_pdf' || status === 'analyzing_ai'}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white shadow-sm transition disabled:opacity-50"
          >
            <span>{status === 'idle' ? t('upload.processBtn') : t('upload.processing')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
