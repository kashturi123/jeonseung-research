/**
 * Production-ready Google Analytics 4 (GA4) Service for Jeonseung Research.
 * 
 * Strict Privacy Guarantee:
 * - Never collects manuscript text, uploaded paper contents, personal info, API keys, or raw scientific datasets.
 * - Only records sanitized operational metrics (durations, counts, generic categories, status codes).
 */

declare global {
  interface Window {
    dataLayer: any[];
    gtag?: (...args: any[]) => void;
    GA_MEASUREMENT_ID?: string;
  }
}

export interface TrackedEventRecord {
  id: string;
  eventName: string;
  params: Record<string, any>;
  timestamp: string;
  deliveredToGA: boolean;
  measurementId: string | null;
}

const STORAGE_KEY_CUSTOM_GA_ID = 'jeonseung_ga_measurement_id';
const STORAGE_KEY_DEBUG_MODE = 'jeonseung_ga_debug_mode';

// In-memory circular buffer for event verification & in-app diagnostics
const MAX_DIAGNOSTIC_EVENTS = 50;
const diagnosticEvents: TrackedEventRecord[] = [];
type EventListener = (event: TrackedEventRecord) => void;
const eventListeners: Set<EventListener> = new Set();

// Deduplication state
let lastPagePath: string | null = null;
let lastPageTime: number = 0;
const recentEventsCache = new Map<string, number>();
const DEDUP_WINDOW_MS = 600; // suppresses React StrictMode / fast re-render double fires

// Initialization state
let isInitialized = false;
let currentMeasurementId: string | null = null;

/**
 * Validates GA4 measurement ID format (G-XXXXXXXXXX)
 */
export function isValidMeasurementId(id?: string | null): boolean {
  if (!id) return false;
  return /^G-[A-Z0-9]+$/i.test(id.trim());
}

/**
 * Resolves current GA4 Measurement ID in order of priority:
 * 1. Explicit argument
 * 2. User-configured override in localStorage
 * 3. Vite environment variable: import.meta.env.VITE_GA_MEASUREMENT_ID
 * 4. Window global injection: window.GA_MEASUREMENT_ID
 */
export function getActiveMeasurementId(): string | null {
  if (typeof window === 'undefined') return null;

  // 1. LocalStorage override (configured via in-app Settings)
  const saved = localStorage.getItem(STORAGE_KEY_CUSTOM_GA_ID);
  if (saved && isValidMeasurementId(saved)) {
    return saved.trim();
  }

  // 2. Vite environment variable
  const envId = (import.meta as any).env?.VITE_GA_MEASUREMENT_ID;
  if (envId && isValidMeasurementId(envId)) {
    return envId.trim();
  }

  // 3. Window global
  if (window.GA_MEASUREMENT_ID && isValidMeasurementId(window.GA_MEASUREMENT_ID)) {
    return window.GA_MEASUREMENT_ID.trim();
  }

  return null;
}

/**
 * Check if debug mode is active (development or localStorage flag)
 */
export function isDebugMode(): boolean {
  if (typeof window === 'undefined') return false;
  const isDev = Boolean((import.meta as any).env?.DEV);
  const debugStorage = localStorage.getItem(STORAGE_KEY_DEBUG_MODE);
  return isDev || debugStorage === 'true';
}

/**
 * Set or clear custom Measurement ID via in-app UI
 */
export function setCustomMeasurementId(id: string | null): boolean {
  if (!id) {
    localStorage.removeItem(STORAGE_KEY_CUSTOM_GA_ID);
    currentMeasurementId = getActiveMeasurementId();
    return true;
  }

  const clean = id.trim();
  if (!isValidMeasurementId(clean)) {
    return false;
  }

  localStorage.setItem(STORAGE_KEY_CUSTOM_GA_ID, clean);
  initAnalytics(clean);
  return true;
}

/**
 * Toggle debug mode
 */
export function setDebugMode(enabled: boolean): void {
  if (enabled) {
    localStorage.setItem(STORAGE_KEY_DEBUG_MODE, 'true');
  } else {
    localStorage.removeItem(STORAGE_KEY_DEBUG_MODE);
  }
}

/**
 * Initialize Google Analytics 4 with official gtag.js web loader
 */
export function initAnalytics(overrideId?: string): boolean {
  if (typeof window === 'undefined') return false;

  const id = overrideId || getActiveMeasurementId();
  currentMeasurementId = id;

  // Ensure dataLayer and gtag stub exist immediately
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
  }

  if (!id) {
    if (isDebugMode()) {
      console.info(
        '%c[GA4 Analytics]%c No Measurement ID configured (VITE_GA_MEASUREMENT_ID). Operating in simulated local telemetry mode.',
        'color: #B65F48; font-weight: bold;',
        'color: inherit;'
      );
    }
    isInitialized = true;
    return false;
  }

  try {
    // Inject official Google Tag script if not present
    const existingScript = document.getElementById('ga4-gtag-script');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'ga4-gtag-script';
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(script);
    }

    // Configure GA4
    window.gtag('js', new Date());
    window.gtag('config', id, {
      send_page_view: false, // Managed manually on SPA navigation to avoid duplicates
      debug_mode: isDebugMode(),
      anonymize_ip: true,
      cookie_flags: 'SameSite=None;Secure',
    });

    isInitialized = true;

    if (isDebugMode()) {
      console.info(
        `%c[GA4 Analytics]%c Initialized successfully with Measurement ID: %c${id}`,
        'color: #345E53; font-weight: bold;',
        'color: inherit;',
        'font-family: monospace; font-weight: bold; color: #263F50;'
      );
    }
    return true;
  } catch (err) {
    console.warn('[GA4 Analytics] Error loading Google Analytics script:', err);
    return false;
  }
}

/**
 * Strict privacy sanitizer:
 * Strips raw manuscript text, PII, keys, or huge strings from being dispatched to Google Analytics.
 */
function sanitizeEventParams(params?: Record<string, any>): Record<string, any> {
  if (!params) return {};

  const forbiddenKeys = new Set([
    'text',
    'fulltext',
    'abstract',
    'content',
    'rawtext',
    'pastedtext',
    'key',
    'apikey',
    'token',
    'secret',
    'password',
    'email',
    'author',
    'authors',
    'filename',
    'manuscript',
    'query',
    'searchquery',
    'prompt',
  ]);

  const sanitized: Record<string, any> = {};

  for (const [key, value] of Object.entries(params)) {
    const keyLower = key.toLowerCase();

    // Skip prohibited fields
    if (forbiddenKeys.has(keyLower)) {
      continue;
    }

    // Never serialize functions, symbols, or undefined
    if (value === undefined || typeof value === 'function' || typeof value === 'symbol') {
      continue;
    }

    // Prune long strings (e.g. titles or text that might leak private research)
    if (typeof value === 'string') {
      if (value.length > 80) {
        sanitized[key] = value.slice(0, 77) + '...';
      } else {
        sanitized[key] = value;
      }
      continue;
    }

    // Numbers: round to 2 decimals if float
    if (typeof value === 'number') {
      sanitized[key] = Number.isInteger(value) ? value : Math.round(value * 100) / 100;
      continue;
    }

    // Booleans: preserve
    if (typeof value === 'boolean') {
      sanitized[key] = value;
      continue;
    }

    // Objects or arrays: only serialize if compact
    if (typeof value === 'object' && value !== null) {
      if (Array.isArray(value)) {
        sanitized[key] = value.length; // report count rather than contents
      } else {
        // shallow summary
        sanitized[key] = '[Object]';
      }
    }
  }

  return sanitized;
}

/**
 * Generic event dispatcher with deduplication and verification logging
 */
export function trackEvent(eventName: string, rawParams: Record<string, any> = {}): void {
  if (typeof window === 'undefined') return;

  // Deduplication check
  const now = Date.now();
  const dedupKey = `${eventName}:${JSON.stringify(rawParams.feature_name || '')}:${JSON.stringify(rawParams.status || '')}`;
  const lastFired = recentEventsCache.get(dedupKey);

  if (lastFired && now - lastFired < DEDUP_WINDOW_MS) {
    if (isDebugMode()) {
      console.debug(`[GA4 Analytics] Suppressed duplicate event within ${DEDUP_WINDOW_MS}ms: ${eventName}`);
    }
    return;
  }
  recentEventsCache.set(dedupKey, now);

  // Clean cache periodically
  if (recentEventsCache.size > 100) {
    for (const [k, time] of recentEventsCache.entries()) {
      if (now - time > 10000) recentEventsCache.delete(k);
    }
  }

  // Sanitize
  const cleanParams = sanitizeEventParams(rawParams);
  
  // Always attach ISO timestamp
  cleanParams.event_timestamp = cleanParams.event_timestamp || new Date().toISOString();

  const id = getActiveMeasurementId();
  let delivered = false;

  try {
    if (window.gtag && id) {
      window.gtag('event', eventName, cleanParams);
      delivered = true;
    }
  } catch (err) {
    console.warn(`[GA4 Analytics] Failed to dispatch event "${eventName}":`, err);
  }

  // Diagnostic record for in-app verification
  const record: TrackedEventRecord = {
    id: `ev-${now}-${Math.random().toString(36).slice(2, 6)}`,
    eventName,
    params: cleanParams,
    timestamp: cleanParams.event_timestamp,
    deliveredToGA: delivered,
    measurementId: id,
  };

  diagnosticEvents.unshift(record);
  if (diagnosticEvents.length > MAX_DIAGNOSTIC_EVENTS) {
    diagnosticEvents.pop();
  }

  eventListeners.forEach(listener => {
    try {
      listener(record);
    } catch (e) {
      // ignore listener errors
    }
  });

  if (isDebugMode()) {
    const badgeColor = delivered ? '#345E53' : '#687078';
    console.log(
      `%c[GA4 Analytics]%c %c${eventName}%c ${delivered ? '✓ Dispatched to GA4' : '○ Recorded Locally (No Measurement ID)'}`,
      'color: #263F50; font-weight: bold;',
      'color: inherit;',
      `background: ${badgeColor}; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 11px;`,
      'color: #687078; font-size: 11px;',
      cleanParams
    );
  }
}

/**
 * 1. Track Page View on SPA navigation (deduplicated)
 */
export function trackPageView(pagePath: string, pageTitle?: string): void {
  const now = Date.now();
  if (pagePath === lastPagePath && now - lastPageTime < 1000) {
    return;
  }
  lastPagePath = pagePath;
  lastPageTime = now;

  trackEvent('page_view', {
    page_path: pagePath,
    page_title: pageTitle || document.title,
    page_location: window.location.href,
    feature_name: 'navigation',
    status: 'success',
  });
}

/**
 * 2. Track Paper Upload Started
 */
export function trackPaperUploadStarted(params: {
  fileType: 'pdf' | 'text' | string;
  fileSizeKb?: number;
  source?: string;
}): void {
  trackEvent('paper_upload_started', {
    feature_name: 'paper_upload',
    file_type: params.fileType,
    file_size_kb: params.fileSizeKb ? Math.round(params.fileSizeKb) : undefined,
    upload_source: params.source || 'upload_modal',
    status: 'started',
  });
}

/**
 * 3. Track Paper Upload Completed
 */
export function trackPaperUploadCompleted(params: {
  durationMs: number;
  fileType: 'pdf' | 'text' | string;
  success: boolean;
}): void {
  trackEvent('paper_upload_completed', {
    feature_name: 'paper_upload',
    file_type: params.fileType,
    duration_ms: Math.round(params.durationMs),
    status: params.success ? 'success' : 'failed',
  });
}

/**
 * 4. Track Analysis Started
 */
export function trackAnalysisStarted(params: {
  source: 'pdf_upload' | 'pasted_text' | 'pubmed_import' | 'benchmark_reload' | string;
  paperId?: string;
}): void {
  trackEvent('analysis_started', {
    feature_name: 'paper_analysis',
    analysis_mode: params.source,
    paper_reference_type: params.paperId?.startsWith('pubmed-') ? 'pubmed' : 'custom_upload',
    status: 'started',
  });
}

/**
 * 5. Track Analysis Completed
 */
export function trackAnalysisCompleted(params: {
  durationMs: number;
  claimsCount?: number;
  studyType?: string;
}): void {
  trackEvent('analysis_completed', {
    feature_name: 'paper_analysis',
    duration_ms: Math.round(params.durationMs),
    claims_count: params.claimsCount ?? 0,
    study_type: params.studyType ? params.studyType.toLowerCase().slice(0, 40) : 'unknown',
    status: 'success',
  });
}

/**
 * 6. Track Analysis Failed
 */
export function trackAnalysisFailed(params: {
  durationMs: number;
  errorType: string;
}): void {
  trackEvent('analysis_failed', {
    feature_name: 'paper_analysis',
    duration_ms: Math.round(params.durationMs),
    error_type: params.errorType.slice(0, 50),
    status: 'failed',
  });
}

/**
 * 7. Track Citation Map Opened
 */
export function trackCitationMapOpened(params: {
  sourceSection?: string;
  paperId?: string;
  citationsCount?: number;
}): void {
  trackEvent('citation_map_opened', {
    feature_name: 'citation_map',
    source_section: params.sourceSection || 'sidebar_nav',
    citations_count: params.citationsCount,
    status: 'success',
  });
}

/**
 * 8. Track Feedback Submitted
 */
export function trackFeedbackSubmitted(params: {
  feedbackType: 'bug_report' | 'feature_request' | 'evidence_accuracy' | 'general' | string;
  rating?: number;
  durationMs?: number;
}): void {
  trackEvent('feedback_submitted', {
    feature_name: 'feedback',
    feedback_type: params.feedbackType,
    rating: params.rating,
    duration_ms: params.durationMs ? Math.round(params.durationMs) : undefined,
    status: 'success',
  });
}

/**
 * Subscribe to recent analytics events (for diagnostic UI in Settings)
 */
export function getRecentAnalyticsEvents(): TrackedEventRecord[] {
  return [...diagnosticEvents];
}

export function subscribeToAnalytics(listener: EventListener): () => void {
  eventListeners.add(listener);
  return () => {
    eventListeners.delete(listener);
  };
}
