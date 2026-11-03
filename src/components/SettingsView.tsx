
import React, { useState } from 'react';
import {
  Settings,
  ShieldCheck,
  Database,
  RotateCcw,
  Download,
  CheckCircle2,
  Info,
  Cpu,
  Key
} from 'lucide-react';

import { ResearchPaper } from '../types';
import { BENCHMARK_PAPERS } from '../data/benchmarkPapers';
import { LanguageSelector } from './LanguageSelector';
import { useI18n } from '../i18n/I18nContext';

interface SettingsViewProps {
  papers: ResearchPaper[];
  onResetBenchmarkLibrary: () => void;
  onOpenFeedback?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  papers,
  onResetBenchmarkLibrary,
}) => {
  const { t } = useI18n();

  const [strictGrounding, setStrictGrounding] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('jeonseung_strict_grounding');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const [minConfidenceScore, setMinConfidenceScore] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('jeonseung_min_confidence');
      return saved !== null ? Number(saved) : 70;
    } catch {
      return 70;
    }
  });

  const [citationDepth, setCitationDepth] = useState<'standard' | 'deep'>(() => {
    try {
      const saved = localStorage.getItem('jeonseung_citation_depth');
      return saved === 'deep' || saved === 'standard' ? saved : 'standard';
    } catch {
      return 'standard';
    }
  });

  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const handleUpdateStrictGrounding = (val: boolean) => {
    setStrictGrounding(val);
    try {
      localStorage.setItem('jeonseung_strict_grounding', JSON.stringify(val));
    } catch {}
  };

  const handleUpdateMinConfidence = (val: number) => {
    setMinConfidenceScore(val);
    try {
      localStorage.setItem('jeonseung_min_confidence', String(val));
    } catch {}
  };

  const handleUpdateCitationDepth = (val: 'standard' | 'deep') => {
    setCitationDepth(val);
    try {
      localStorage.setItem('jeonseung_citation_depth', val);
    } catch {}
  };

  const [appApiKey, setAppApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('jeonseung_app_api_key') || '';
    } catch {
      return '';
    }
  });

  const [apiKeyMsg, setApiKeyMsg] = useState<string | null>(null);

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (appApiKey.trim()) {
        localStorage.setItem('jeonseung_app_api_key', appApiKey.trim());
        setApiKeyMsg('API Key successfully saved for authenticated requests.');
      } else {
        localStorage.removeItem('jeonseung_app_api_key');
        setApiKeyMsg('API Key cleared.');
      }
    } catch {
      setApiKeyMsg('Unable to save the API key in this browser.');
    }

    setTimeout(() => setApiKeyMsg(null), 3000);
  };

  const handleReset = () => {
    onResetBenchmarkLibrary();
    setResetMessage('Benchmark library has been restored.');
    setTimeout(() => setResetMessage(null), 3000);
  };

  const handleDownloadWorkspace = () => {
    const dataStr = JSON.stringify(
      {
        workspace: 'Jeonseung Research',
        exportedAt: new Date().toISOString(),
        papersCount: papers.length,
        papers,
      },
      null,
      2
    );

    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.setAttribute(
      'download',
      `Jeonseung_Research_Workspace_${new Date().toISOString().split('T')[0]}.json`
    );

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">

      {/* Settings Header */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <Settings className="w-5 h-5 text-[#263F50]" />
          <h1 className="font-editorial text-2xl font-bold text-[#263F50]">
            {t('title.settings')}
          </h1>
        </div>
        <p className="text-xs text-[#687078] font-medium">
          {t('subtitle.settings')}
        </p>
      </div>

      {/* Language Settings */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
        <LanguageSelector variant="settings" />
      </div>

      {/* Intelligence Engine Status */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#DCE5DE] text-[#263F50]">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#263F50]">
                Gemini Scientific Literature & Translation Engine
              </h2>
              <p className="text-xs text-[#687078]">
                Server-side proxy running via{' '}
                <code className="font-mono text-[#263F50]">@google/genai</code> SDK
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Server Proxy Active
          </span>
        </div>

        <div className="bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4] text-xs text-[#30363B] leading-relaxed space-y-2">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-[#263F50] shrink-0 mt-0.5" />
            <p>
              Your Gemini API key is managed server-side through your deployment
              environment. The browser client should never expose your raw API key.
            </p>
          </div>
          <div className="text-[11px] text-[#687078] pl-6 font-mono">
            Active Model: models/gemini-3.8-flash • Port: 3000
          </div>
        </div>
      </div>

      {/* Evidence Grounding & Citation Rigor */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-[#E2DDD4]">
          <ShieldCheck className="w-4 h-4 text-[#B65F48]" />
          <h2 className="text-sm font-bold text-[#263F50]">
            Evidence Grounding & Citation Rigor
          </h2>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-[#263F50]">
                Strict Grounded Quote Enforcement
              </h3>
              <p className="text-xs text-[#687078]">
                Require every verified claim to cite an exact verbatim excerpt
                and section anchor from manuscript text.
              </p>
            </div>

            <input
              type="checkbox"
              checked={strictGrounding}
              onChange={(e) => handleUpdateStrictGrounding(e.target.checked)}
              className="w-4 h-4 accent-[#B65F48] cursor-pointer"
            />
          </div>

          <div className="pt-3 border-t border-[#E2DDD4]">
            <div className="flex items-center justify-between mb-1.5">
              <h3 className="text-xs font-bold text-[#263F50]">
                Minimum Confidence Threshold for Verified Claims
              </h3>
              <span className="text-xs font-mono font-bold text-[#B65F48]">
                {minConfidenceScore} / 100
              </span>
            </div>

            <input
              type="range"
              min="50"
              max="95"
              value={minConfidenceScore}
              onChange={(e) =>
                handleUpdateMinConfidence(parseInt(e.target.value, 10))
              }
              className="w-full accent-[#B65F48]"
            />

            <p className="text-[11px] text-[#687078] mt-1">
              Claims below this threshold are flagged as Speculative / Needs Replication.
            </p>
          </div>

          <div className="pt-3 border-t border-[#E2DDD4]">
            <h3 className="text-xs font-bold text-[#263F50] mb-1">
              Bibliographic Reference Extraction Depth
            </h3>

            <div className="grid grid-cols-2 gap-2 mt-2">
              <button
                onClick={() => handleUpdateCitationDepth('standard')}
                className={`p-3 rounded-xl text-left border text-xs font-medium transition ${
                  citationDepth === 'standard'
                    ? 'bg-[#263F50] text-white border-[#263F50]'
                    : 'bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4]'
                }`}
              >
                <div className="font-bold">Standard Parsing</div>
                <div className="text-[10px] opacity-80 mt-0.5">
                  Title, authors, year, and journal matching
                </div>
              </button>

              <button
                onClick={() => handleUpdateCitationDepth('deep')}
                className={`p-3 rounded-xl text-left border text-xs font-medium transition ${
                  citationDepth === 'deep'
                    ? 'bg-[#263F50] text-white border-[#263F50]'
                    : 'bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4]'
                }`}
              >
                <div className="font-bold">Deep In-Text Citation Mapping</div>
                <div className="text-[10px] opacity-80 mt-0.5">
                  Maps exact in-text citation context sentences
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* API Authentication & Cloud Access */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[#E2DDD4]">
          <Key className="w-4 h-4 text-[#B65F48]" />
          <h2 className="text-sm font-bold text-[#263F50]">
            API Authentication & Cloud Access
          </h2>
        </div>

        <p className="text-xs text-[#687078] leading-relaxed">
          Configure an authentication Bearer token if connecting to a dedicated
          private cloud instance protected with <code>APP_API_KEY</code>.
        </p>

        <form onSubmit={handleSaveApiKey} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={appApiKey}
              onChange={(e) => setAppApiKey(e.target.value)}
              placeholder="Paste Bearer Token / API Key"
              className="flex-1 px-3 py-2 bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl text-xs font-mono text-[#263F50] focus:outline-none focus:border-[#263F50]"
            />

            <button
              type="submit"
              className="px-4 py-2 bg-[#263F50] hover:bg-[#1B2F3D] text-white text-xs font-bold rounded-xl transition cursor-pointer shrink-0"
            >
              Save Key
            </button>
          </div>

          {apiKeyMsg && (
            <div className="p-2.5 bg-[#DCE5DE] text-[#263F50] rounded-xl text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{apiKeyMsg}</span>
            </div>
          )}
        </form>
      </div>

      {/* Workspace Data Management */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[#E2DDD4]">
          <Database className="w-4 h-4 text-[#263F50]" />
          <h2 className="text-sm font-bold text-[#263F50]">
            Workspace Data & Library Maintenance
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-[#263F50]">
              Restore Seminal Benchmark Dataset
            </h3>
            <p className="text-xs text-[#687078]">
              Resets the active library to peer-reviewed CRISPR-Cas9,
              AlphaFold 2, and mRNA vaccine benchmarks.
            </p>
          </div>

          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Library
          </button>
        </div>

        {resetMessage && (
          <div className="p-3 bg-[#DCE5DE] rounded-xl text-xs text-[#263F50] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{resetMessage}</span>
          </div>
        )}

        <div className="pt-3 border-t border-[#E2DDD4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-[#263F50]">
              Export Full Workspace Backup
            </h3>
            <p className="text-xs text-[#687078]">
              Download a structured JSON archive of publications and analyses.
            </p>
          </div>

          <button
            onClick={handleDownloadWorkspace}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#FFFFFF] hover:bg-[#F5F0E8] text-[#B65F48] border border-[#E2DDD4] transition shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download Archive (.json)
          </button>
        </div>
      </div>

    </div>
  );
};
