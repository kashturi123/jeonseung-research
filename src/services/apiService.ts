import {
  PaperAnalysis,
  ClaimVerificationAuditResult,
  PaperComparisonResult,
  ChatMessage,
  AssistantMode,
  EvidenceQueryResponse,
  ResearchBrief
} from '../types';

function getJsonHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const key = localStorage.getItem('jeonseung_app_api_key');
    if (key) {
      headers['Authorization'] = `Bearer ${key.trim()}`;
    }
  } catch {}
  return headers;
}

function getBaseHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  try {
    const key = localStorage.getItem('jeonseung_app_api_key');
    if (key) {
      headers['Authorization'] = `Bearer ${key.trim()}`;
    }
  } catch {}
  return headers;
}

export async function queryEvidenceApi(params: {
  question: string;
  papers: Array<{ id: string; title: string; text: string }>;
  language?: string;
}): Promise<EvidenceQueryResponse> {
  const res = await fetch('/api/query-evidence', {
    method: 'POST',
    headers: getJsonHeaders(),
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `Failed to query evidence (HTTP ${res.status})`);
  }

  return res.json();
}

export async function analyzePaperApi(params: {
  text: string;
  title?: string;
  authors?: string;
  filename?: string;
  language?: string;
}): Promise<PaperAnalysis> {
  const res = await fetch('/api/analyze-paper', {
    method: 'POST',
    headers: getJsonHeaders(),
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `Failed to analyze paper (HTTP ${res.status})`);
  }

  return res.json();
}

export async function verifyClaimApi(params: {
  claim: string;
  paperContext: string;
  language?: string;
}): Promise<ClaimVerificationAuditResult> {
  const res = await fetch('/api/verify-claim', {
    method: 'POST',
    headers: getJsonHeaders(),
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `Failed to verify claim (HTTP ${res.status})`);
  }

  return res.json();
}

export async function comparePapersApi(
  papers: Array<{
    id: string;
    title: string;
    year?: string;
    text: string;
  }>,
  language?: string
): Promise<PaperComparisonResult> {
  const res = await fetch('/api/compare-papers', {
    method: 'POST',
    headers: getJsonHeaders(),
    body: JSON.stringify({ papers, language }),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `Failed to compare papers (HTTP ${res.status})`);
  }

  return res.json();
}

export async function generateLiteratureReviewApi(params: {
  papers: Array<{ id: string; title: string; authors?: any; year?: string; journal?: string; text: string }>;
  language: string;
}): Promise<ResearchBrief> {
  const res = await fetch('/api/generate-literature-review', {
    method: 'POST',
    headers: getJsonHeaders(),
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `Literature review generation failed (HTTP ${res.status})`);
  }

  return res.json();
}

export async function chatPaperApi(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  paperContext: string;
  mode: AssistantMode;
  language?: string;
}): Promise<{ reply: string }> {
  const res = await fetch('/api/chat-paper', {
    method: 'POST',
    headers: getJsonHeaders(),
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `Failed to chat with paper (HTTP ${res.status})`);
  }

  return res.json();
}

export async function searchPubMedApi(query: string): Promise<Array<{
  pmid: string;
  title: string;
  authors: string;
  source: string;
  pubdate: string;
  doi?: string;
}>> {
  const res = await fetch(`/api/pubmed/search?q=${encodeURIComponent(query)}`, {
    headers: getBaseHeaders()
  });
  if (!res.ok) {
    throw new Error('PubMed search failed');
  }
  const data = await res.json();
  return data.articles || [];
}

export async function fetchPubMedPaperApi(pmid: string): Promise<{
  pmid: string;
  title: string;
  authors: string;
  source: string;
  pubdate: string;
  doi?: string;
  abstract: string;
  fullText: string;
}> {
  const res = await fetch(`/api/pubmed/fetch?pmid=${encodeURIComponent(pmid)}`, {
    headers: getBaseHeaders()
  });
  if (!res.ok) {
    throw new Error('Failed to retrieve PubMed article');
  }
  return res.json();
}

export async function detectLanguageApi(text: string): Promise<{
  language: string;
  confidence: number;
  script: string;
  isScannedPdf: boolean;
}> {
  const res = await fetch('/api/detect-language', {
    method: 'POST',
    headers: getJsonHeaders(),
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    return { language: 'en', confidence: 95, script: 'Latin', isScannedPdf: false };
  }

  return res.json();
}

export async function translateTextApi(params: {
  text: string;
  targetLanguage: string;
  sourceLanguage?: string;
  context?: string;
}): Promise<{
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  geneSymbolsPreserved: boolean;
  disclaimer?: string;
}> {
  const res = await fetch('/api/translate-text', {
    method: 'POST',
    headers: getJsonHeaders(),
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.error || `Translation request failed (HTTP ${res.status})`);
  }

  return res.json();
}

