import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Sparkles, 
  ShieldCheck, 
  Database, 
  RotateCcw, 
  Download, 
  CheckCircle2, 
  Info, 
  Cpu, 
  Dna,
  Sliders,
  Globe,
  Palette,
  BarChart3,
  Activity,
  Terminal,
  ExternalLink,
  MessageSquare,
  Key,
  Eye,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { ResearchPaper } from '../types';
import { BENCHMARK_PAPERS } from '../data/benchmarkPapers';
import { LanguageSelector } from './LanguageSelector';
import { BrandLogo } from './BrandLogo';
import { useI18n } from '../i18n/I18nContext';
import { 
  getActiveMeasurementId, 
  setCustomMeasurementId, 
  isDebugMode, 
  setDebugMode, 
  getRecentAnalyticsEvents, 
  subscribeToAnalytics,
  trackEvent,
  isValidMeasurementId,
  TrackedEventRecord
} from '../services/analytics';

interface SettingsViewProps {
  papers: ResearchPaper[];
  onResetBenchmarkLibrary: () => void;
  onOpenFeedback?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  papers,
  onResetBenchmarkLibrary,
  onOpenFeedback,
}) => {
  const { t, currentLanguage } = useI18n();
  const [strictGrounding, setStrictGrounding] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('jeonseung_strict_grounding');
      return saved !== null ? JSON.parse(saved) : true;
    } catch { return true; }
  });
  const [minConfidenceScore, setMinConfidenceScore] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('jeonseung_min_confidence');
      return saved !== null ? Number(saved) : 70;
    } catch { return 70; }
  });
  const [citationDepth, setCitationDepth] = useState<'standard' | 'deep'>(() => {
    try {
      const saved = localStorage.getItem('jeonseung_citation_depth');
      return (saved === 'deep' || saved === 'standard') ? saved : 'standard';
    } catch { return 'standard'; }
  });
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [logoPreviewReplay, setLogoPreviewReplay] = useState(0);

  const handleUpdateStrictGrounding = (val: boolean) => {
    setStrictGrounding(val);
    try { localStorage.setItem('jeonseung_strict_grounding', JSON.stringify(val)); } catch {}
  };

  const handleUpdateMinConfidence = (val: number) => {
    setMinConfidenceScore(val);
    try { localStorage.setItem('jeonseung_min_confidence', String(val)); } catch {}
  };

  const handleUpdateCitationDepth = (val: 'standard' | 'deep') => {
    setCitationDepth(val);
    try { localStorage.setItem('jeonseung_citation_depth', val); } catch {}
  };

  // API Authentication Key State for private deployments
  const [appApiKey, setAppApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('jeonseung_app_api_key') || '';
    } catch { return ''; }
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
    } catch {}
    setTimeout(() => setApiKeyMsg(null), 3000);
  };

  // Google Analytics 4 Management State
  const [activeMeasurementId, setActiveMeasurementId] = useState<string | null>(getActiveMeasurementId());
  const [measurementIdInput, setMeasurementIdInput] = useState(getActiveMeasurementId() || '');
  const [gaSuccessMsg, setGaSuccessMsg] = useState<string | null>(null);
  const [gaErrorMsg, setGaErrorMsg] = useState<string | null>(null);
  const [debugActive, setDebugActive] = useState<boolean>(isDebugMode());
  const [recentEvents, setRecentEvents] = useState<TrackedEventRecord[]>(getRecentAnalyticsEvents());
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAnalytics(() => {
      setRecentEvents(getRecentAnalyticsEvents());
    });
    return unsubscribe;
  }, []);

  const handleSaveMeasurementId = (e: React.FormEvent) => {
    e.preventDefault();
    setGaSuccessMsg(null);
    setGaErrorMsg(null);

    const val = measurementIdInput.trim();
    if (!val) {
      setCustomMeasurementId(null);
      setActiveMeasurementId(getActiveMeasurementId());
      setGaSuccessMsg('Measurement ID cleared. Analytics reverted to local simulation mode.');
      setTimeout(() => setGaSuccessMsg(null), 3500);
      return;
    }

    if (!isValidMeasurementId(val)) {
      setGaErrorMsg('Invalid GA4 Measurement ID format. Expected "G-XXXXXXXXXX" (e.g. G-ABC123XYZ4).');
      return;
    }

    const success = setCustomMeasurementId(val);
    if (success) {
      setActiveMeasurementId(val);
      setGaSuccessMsg(`GA4 Measurement ID saved (${val}). Production tracking is active!`);
      setTimeout(() => setGaSuccessMsg(null), 3500);
    } else {
      setGaErrorMsg('Failed to initialize GA4 with provided Measurement ID.');
    }
  };

  const handleToggleDebug = (enabled: boolean) => {
    setDebugActive(enabled);
    setDebugMode(enabled);
  };

  const handleSendTestEvent = () => {
    const testDuration = Math.floor(Math.random() * 300) + 120;
    trackEvent('analytics_test_event', {
      feature_name: 'diagnostics',
      test_type: 'operator_verification',
      status: 'success',
      duration_ms: testDuration,
      sample_claims_count: 5,
    });
    setRecentEvents(getRecentAnalyticsEvents());
    setGaSuccessMsg(`Dispatched test event (duration: ${testDuration}ms) to GA4 dataLayer.`);
    setTimeout(() => setGaSuccessMsg(null), 3000);
  };

  const handleReset = () => {
    onResetBenchmarkLibrary();
    setResetMessage('Library restored to verified seminal biotechnology benchmark publications.');
    setTimeout(() => setResetMessage(null), 3000);
  };

  const handleDownloadWorkspace = () => {
    const dataStr = JSON.stringify({
      workspace: 'Jeonseung Research',
      exportedAt: new Date().toISOString(),
      papersCount: papers.length,
      papers,
    }, null, 2);

    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Jeonseung_Research_Workspace_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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

      {/* Multilingual Support & Language Registry Section */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
        <LanguageSelector variant="settings" />
      </div>

      {/* Brand Identity & Animated Logo Showcase */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#DCE5DE] text-[#263F50]">
              <Palette className="w-5 h-5 text-[#B65F48]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#263F50]">
                Brand Identity & Animated Symbol
              </h2>
              <p className="text-xs text-[#687078]">
                Open-book foundation with ascending double helix and discovery bloom
              </p>
            </div>
          </div>

          <button
            onClick={() => setLogoPreviewReplay(prev => prev + 1)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#263F50] bg-[#F5F0E8] hover:bg-[#DCE5DE] border border-[#E2DDD4] rounded-xl transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay Animation</span>
          </button>
        </div>

        {/* Variations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Primary Full Logo */}
          <div className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] flex flex-col justify-between">
            <span className="text-[10px] font-bold text-[#687078] uppercase tracking-wider mb-3">
              1. Primary Animated Logo & Wordmark
            </span>
            <div className="py-2">
              <BrandLogo key={`primary-${logoPreviewReplay}`} variant="primary" size="lg" showReplay={true} />
            </div>
            <p className="text-[10px] text-[#687078] mt-2">
              Combines symbol, editorial wordmark, and tagline. Respects prefers-reduced-motion.
            </p>
          </div>

          {/* 2. Compact Sidebar Logo */}
          <div className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] flex flex-col justify-between">
            <span className="text-[10px] font-bold text-[#687078] uppercase tracking-wider mb-3">
              2. Compact Sidebar Navigation Variant
            </span>
            <div className="py-2">
              <BrandLogo key={`compact-${logoPreviewReplay}`} variant="compact" size="md" />
            </div>
            <p className="text-[10px] text-[#687078] mt-2">
              Optimized for persistent desktop sidebar navigation with subtle hover lift.
            </p>
          </div>

          {/* 3. Mobile App Icon */}
          <div className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] flex flex-col justify-between">
            <span className="text-[10px] font-bold text-[#687078] uppercase tracking-wider mb-3">
              3. Mobile App Icon & Dynamic Favicon
            </span>
            <div className="py-2 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#FFFFFF] border border-[#E2DDD4] flex items-center justify-center shadow-xs">
                <BrandLogo key={`icon-sm-${logoPreviewReplay}`} variant="icon" size="sm" />
              </div>
              <div className="w-16 h-16 rounded-2xl bg-[#FFFFFF] border border-[#E2DDD4] flex items-center justify-center shadow-sm">
                <BrandLogo key={`icon-lg-${logoPreviewReplay}`} variant="icon" size="md" />
              </div>
            </div>
            <p className="text-[10px] text-[#687078] mt-2">
              Clean, minimal geometry recognizable even at 24px and embedded in browser tab.
            </p>
          </div>

          {/* 4. Monochrome Variant */}
          <div className="p-4 rounded-2xl bg-[#263F50] text-white border border-[#263F50] flex flex-col justify-between">
            <span className="text-[10px] font-bold text-[#DCE5DE] uppercase tracking-wider mb-3">
              4. Monochrome Inverse Variant
            </span>
            <div className="py-2">
              <BrandLogo key={`mono-${logoPreviewReplay}`} variant="monochrome" size="md" />
            </div>
            <p className="text-[10px] text-[#DCE5DE] mt-2">
              Single-tone rendering for high-contrast publications, watermarks, and print.
            </p>
          </div>
        </div>
      </div>

      {/* Intelligence Engine Status Card */}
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
                Server-side proxy running via <code className="font-mono text-[#263F50]">@google/genai</code> SDK
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#263F50]" />
            <span>Server Proxy Active</span>
          </span>
        </div>

        <div className="bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4] text-xs text-[#30363B] leading-relaxed space-y-2">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-[#263F50] shrink-0 mt-0.5" />
            <p>
              Your Gemini API key is managed server-side via the AI Studio <strong>Settings &gt; Secrets</strong> environment configuration. The browser client never touches or exposes raw API keys, keeping your research environment secure.
            </p>
          </div>
          <div className="text-[11px] text-[#687078] pl-6 font-mono">
            Active Model: models/gemini-3.8-flash • Port: 3000 • Proxy Endpoints: /api/analyze-paper, /api/translate-text, /api/detect-language, /api/query-evidence, /api/verify-claim
          </div>
        </div>
      </div>

      {/* Google Analytics 4 (GA4) & Telemetry Diagnostics */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2DDD4]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#DCE5DE] text-[#263F50]">
              <BarChart3 className="w-5 h-5 text-[#B65F48]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#263F50]">
                Google Analytics 4 & Scientific Telemetry
              </h2>
              <p className="text-xs text-[#687078]">
                Official gtag.js web instrumentation with privacy-first data sanitization
              </p>
            </div>
          </div>

          <div>
            {activeMeasurementId ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#345E53]" />
                <span className="font-mono">{activeMeasurementId}</span>
                <span className="text-[10px] text-[#345E53] font-bold uppercase tracking-wider ml-1">Live</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4]">
                <Activity className="w-3.5 h-3.5 text-[#B65F48]" />
                <span>Simulation / Diagnostic Mode</span>
              </span>
            )}
          </div>
        </div>

        {/* Measurement ID Configuration Form */}
        <div className="bg-[#F5F0E8] rounded-2xl p-4 border border-[#E2DDD4] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[#263F50] flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-[#263F50]" />
                <span>GA4 Measurement ID Configuration</span>
              </h3>
              <p className="text-[11px] text-[#687078]">
                Configured via <code className="font-mono text-[#263F50]">VITE_GA_MEASUREMENT_ID</code> in environment or tested live below:
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveMeasurementId} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={measurementIdInput}
              onChange={(e) => setMeasurementIdInput(e.target.value)}
              placeholder="e.g. G-ABC123XYZ4"
              className="flex-1 px-3 py-2 bg-white border border-[#E2DDD4] rounded-xl text-xs font-mono text-[#263F50] placeholder-[#687078] focus:outline-none focus:border-[#263F50]"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#263F50] hover:bg-[#1E3342] text-white text-xs font-bold rounded-xl transition cursor-pointer shrink-0"
            >
              Apply ID
            </button>
            {activeMeasurementId && (
              <button
                type="button"
                onClick={() => {
                  setMeasurementIdInput('');
                  setCustomMeasurementId(null);
                  setActiveMeasurementId(getActiveMeasurementId());
                  setGaSuccessMsg('Cleared custom Measurement ID.');
                  setTimeout(() => setGaSuccessMsg(null), 3000);
                }}
                className="px-3 py-2 bg-white hover:bg-[#F5F0E8] text-[#687078] hover:text-[#B65F48] border border-[#E2DDD4] text-xs font-medium rounded-xl transition cursor-pointer shrink-0"
              >
                Clear
              </button>
            )}
          </form>

          {gaSuccessMsg && (
            <div className="p-2.5 bg-[#DCE5DE] rounded-xl text-xs text-[#263F50] font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#345E53] shrink-0" />
              <span>{gaSuccessMsg}</span>
            </div>
          )}

          {gaErrorMsg && (
            <div className="p-2.5 bg-[#B65F48]/10 rounded-xl text-xs text-[#B65F48] font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#B65F48] shrink-0" />
              <span>{gaErrorMsg}</span>
            </div>
          )}
        </div>

        {/* Telemetry Controls & Test Event Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 bg-white rounded-xl border border-[#E2DDD4] flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#263F50] block">Console Debug Mode</span>
              <span className="text-[10px] text-[#687078]">Verbose [GA4] logging in devtools</span>
            </div>
            <input
              type="checkbox"
              checked={debugActive}
              onChange={(e) => handleToggleDebug(e.target.checked)}
              className="w-4 h-4 accent-[#263F50] cursor-pointer"
            />
          </div>

          <div className="p-3 bg-white rounded-xl border border-[#E2DDD4] flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#263F50] block">Verify GA4 Pipeline</span>
              <span className="text-[10px] text-[#687078]">Dispatch test event now</span>
            </div>
            <button
              onClick={handleSendTestEvent}
              className="px-2.5 py-1 text-xs font-bold text-[#263F50] bg-[#F5F0E8] hover:bg-[#DCE5DE] border border-[#E2DDD4] rounded-lg transition cursor-pointer"
            >
              Test Dispatch
            </button>
          </div>

          <div className="p-3 bg-white rounded-xl border border-[#E2DDD4] flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-[#263F50] block">Submit Feedback</span>
              <span className="text-[10px] text-[#687078]">Fire feedback_submitted</span>
            </div>
            {onOpenFeedback && (
              <button
                onClick={onOpenFeedback}
                className="px-2.5 py-1 text-xs font-bold text-white bg-[#B65F48] hover:bg-[#9E523E] rounded-lg transition cursor-pointer"
              >
                Open Form
              </button>
            )}
          </div>
        </div>

        {/* Live Event Diagnostic Log Table */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#263F50] flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-[#263F50]" />
              <span>Live Event Verification Console (Recent {recentEvents.length} events)</span>
            </h3>
            <span className="text-[10px] text-[#687078] font-mono">
              Auto-updating via in-memory stream
            </span>
          </div>

          <div className="bg-[#FAF7F2] border border-[#E2DDD4] rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
            {recentEvents.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#687078]">
                No events recorded yet. Navigate sections, upload a paper, or click "Test Dispatch" above.
              </div>
            ) : (
              <div className="divide-y divide-[#E2DDD4] text-[11px]">
                {recentEvents.map((ev) => {
                  const isExpanded = expandedEventId === ev.id;
                  return (
                    <div key={ev.id} className="p-2.5 hover:bg-white/80 transition">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`px-2 py-0.5 rounded-md font-mono font-bold text-[10px] ${
                            ev.eventName === 'analysis_completed' || ev.eventName === 'paper_upload_completed'
                              ? 'bg-[#DCE5DE] text-[#263F50]'
                              : ev.eventName === 'analysis_failed'
                              ? 'bg-[#B65F48]/15 text-[#B65F48]'
                              : 'bg-[#E2DDD4]/60 text-[#263F50]'
                          }`}>
                            {ev.eventName}
                          </span>
                          <span className="text-[#687078] truncate text-[10px] hidden sm:inline">
                            {ev.params.feature_name || 'telemetry'}
                          </span>
                          {ev.params.duration_ms !== undefined && (
                            <span className="text-[#687078] font-mono text-[10px]">
                              {ev.params.duration_ms}ms
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            ev.deliveredToGA
                              ? 'bg-[#345E53]/15 text-[#345E53]'
                              : 'bg-[#687078]/15 text-[#687078]'
                          }`}>
                            {ev.deliveredToGA ? 'Dispatched to GA4' : 'Local Queue'}
                          </span>

                          <button
                            onClick={() => setExpandedEventId(isExpanded ? null : ev.id)}
                            className="p-1 text-[#687078] hover:text-[#263F50] transition cursor-pointer"
                            title="Toggle sanitized payload details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Expandable sanitized payload */}
                      {isExpanded && (
                        <div className="mt-2 p-2 bg-white rounded-xl border border-[#E2DDD4] font-mono text-[10px] text-[#263F50] overflow-x-auto">
                          <div className="text-[#345E53] font-bold mb-1">
                            ✓ Sanitized Telemetry Payload (No Manuscript Text or PII):
                          </div>
                          <pre>{JSON.stringify(ev.params, null, 2)}</pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Step-by-Step GA4 Setup & Verification Guide */}
        <div className="bg-[#F5F0E8] p-4 rounded-2xl border border-[#E2DDD4] space-y-2 text-xs text-[#30363B]">
          <div className="flex items-center gap-2 text-[#263F50] font-bold">
            <Info className="w-4 h-4 text-[#B65F48]" />
            <span>How to Configure & Verify in Google Analytics 4</span>
          </div>

          <ol className="list-decimal pl-5 space-y-1.5 text-[11px] text-[#687078] leading-relaxed">
            <li>
              <strong>Create a Web Data Stream:</strong> In Google Analytics (<a href="https://analytics.google.com" target="_blank" rel="noopener noreferrer" className="text-[#263F50] underline font-semibold">analytics.google.com</a>), go to <strong>Admin &gt; Data Streams &gt; Add Stream &gt; Web</strong>.
            </li>
            <li>
              <strong>Copy Measurement ID:</strong> Copy your Measurement ID starting with <code className="font-mono text-[#263F50]">G-XXXXXXXXXX</code>.
            </li>
            <li>
              <strong>Configure Environment or Applet:</strong> Set <code className="font-mono text-[#263F50]">VITE_GA_MEASUREMENT_ID="G-XXXXXXXXXX"</code> in your environment, or paste it into the input above and click <em>Apply ID</em>.
            </li>
            <li>
              <strong>Verify in Realtime Report:</strong> In GA4, open <strong>Reports &gt; Realtime</strong>. You will immediately see live user activity and custom events (<code className="font-mono">paper_upload_started</code>, <code className="font-mono">analysis_completed</code>, etc.).
            </li>
            <li>
              <strong>DebugView (Optional):</strong> In GA4, go to <strong>Admin &gt; DebugView</strong> with <em>Console Debug Mode</em> toggled on to inspect incoming parameters in real-time.
            </li>
          </ol>
        </div>
      </div>

      {/* Verification Rigor & Citation Parameters */}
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
                Require every verified claim to cite an exact verbatim excerpt and section anchor from manuscript text.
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
              onChange={(e) => handleUpdateMinConfidence(parseInt(e.target.value, 10))}
              className="w-full accent-[#B65F48]"
            />
            <p className="text-[11px] text-[#687078] mt-1">
              Claims with confidence scores below this threshold are flagged as "Speculative / Needs Replication".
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
                <div className="text-[10px] opacity-80 mt-0.5">Title, authors, year, and journal matching</div>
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
                <div className="text-[10px] opacity-80 mt-0.5">Maps exact in-text citation context sentences</div>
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
          Configure an authentication Bearer token if connecting to a dedicated private cloud instance of Jeonseung Research protected with <code className="font-mono text-[#263F50]">APP_API_KEY</code>.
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
              <CheckCircle2 className="w-4 h-4 text-[#263F50]" />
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
              Resets active library to peer-reviewed CRISPR-Cas9, AlphaFold 2, and mRNA vaccine benchmarks.
            </p>
          </div>
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Library</span>
          </button>
        </div>

        {resetMessage && (
          <div className="p-3 bg-[#DCE5DE] rounded-xl text-xs text-[#263F50] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#263F50]" />
            <span>{resetMessage}</span>
          </div>
        )}

        <div className="pt-3 border-t border-[#E2DDD4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-[#263F50]">
              Export Full Workspace Backup
            </h3>
            <p className="text-xs text-[#687078]">
              Download complete structured JSON archive of all publications, analyses, and citation maps.
            </p>
          </div>
          <button
            onClick={handleDownloadWorkspace}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#FFFFFF] hover:bg-[#F5F0E8] text-[#B65F48] border border-[#E2DDD4] transition shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Archive (.json)</span>
          </button>
        </div>
      </div>

      {/* Brand Identity Statement Card */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <Dna className="w-5 h-5 text-[#263F50]" />
          <h2 className="font-editorial text-lg font-bold text-[#263F50]">
            About Jeonseung Research
          </h2>
        </div>
        <p className="text-xs text-[#687078] leading-relaxed">
          Jeonseung Research is the first proposed product of Jeonseung Biotech. Crafted with an editorial palette of warm ivory (#F5F0E8), deep slate-blue (#263F50), terracotta (#B65F48), and soft sage (#DCE5DE), it provides intellectual clarity, transparent evidence tracing, and verifiable citation networks for the next generation of life-science researchers across 12 languages.
        </p>
      </div>

    </div>
  );
};
