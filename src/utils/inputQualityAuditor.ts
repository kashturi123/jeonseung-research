export interface InputQualityReport {
  wordCount: number;
  characterCount: number;
  isFragment: boolean;
  isAbstractOnly: boolean;
  isCorruptedOrLowOcr: boolean;
  ocrConfidence: number; // 0 - 100
  missingSections: string[];
  detectedSections: string[];
  manuscriptType: 'primary_research' | 'review_article' | 'computational_study' | 'incomplete_fragment' | 'unclear';
  warnings: string[];
}

const COMMON_STOP_WORDS = new Set([
  'the', 'and', 'that', 'with', 'from', 'this', 'were', 'which', 'have',
  'been', 'their', 'also', 'about', 'these', 'could', 'between', 'using'
]);

/**
 * Audits uploaded scientific manuscript text for completeness, OCR readability,
 * missing IMRaD sections, and article classification.
 */
export function auditInputQuality(text: string, title?: string): InputQualityReport {
  if (!text || typeof text !== 'string') {
    return {
      wordCount: 0,
      characterCount: 0,
      isFragment: true,
      isAbstractOnly: false,
      isCorruptedOrLowOcr: true,
      ocrConfidence: 0,
      missingSections: ['Abstract', 'Introduction', 'Methods', 'Results', 'Discussion', 'References'],
      detectedSections: [],
      manuscriptType: 'incomplete_fragment',
      warnings: ['Empty or non-string manuscript text provided.']
    };
  }

  const trimmed = text.trim();
  const characterCount = trimmed.length;
  const words = trimmed.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  const warnings: string[] = [];
  const detectedSections: string[] = [];
  const missingSections: string[] = [];

  const lower = trimmed.toLowerCase();

  // 1. OCR Quality / Gibberish Detection
  let nonAsciiCount = 0;
  let controlCharsCount = 0;
  for (let i = 0; i < trimmed.length; i++) {
    const code = trimmed.charCodeAt(i);
    if (code > 127) nonAsciiCount++;
    if ((code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 65533) {
      controlCharsCount++;
    }
  }

  const replacementCharCount = (trimmed.match(/\uFFFD|\?{3,}/g) || []).length;
  const lowOcrRatio = (controlCharsCount + replacementCharCount * 5) / Math.max(1, characterCount);
  const isCorruptedOrLowOcr = lowOcrRatio > 0.04 || (wordCount < 15 && characterCount > 200);

  const ocrConfidence = Math.max(0, Math.min(100, Math.round(100 - lowOcrRatio * 1000)));

  if (isCorruptedOrLowOcr) {
    warnings.push('Manuscript text displays signs of degraded OCR or corrupted encoding. Character recognition may be incomplete.');
  }

  // 2. Section Headings Recognition
  const sectionPatterns: Array<{ name: string; regex: RegExp }> = [
    { name: 'Abstract', regex: /(?:^|\n)\s*(?:abstract|summary)\b/i },
    { name: 'Introduction', regex: /(?:^|\n)\s*(?:1\.?\s*)?(?:introduction|background)\b/i },
    { name: 'Methods', regex: /(?:^|\n)\s*(?:[1-9]\.?\s*)?(?:materials?\s+(?:and|&)\s+methods?|methodology|experimental\s+procedures?|methods?)\b/i },
    { name: 'Results', regex: /(?:^|\n)\s*(?:[1-9]\.?\s*)?(?:results|findings|experimental\s+results)\b/i },
    { name: 'Discussion', regex: /(?:^|\n)\s*(?:[1-9]\.?\s*)?(?:discussion|concluding\s+remarks|conclusions?)\b/i },
    { name: 'References', regex: /(?:^|\n)\s*(?:references|bibliography|literature\s+cited)\b/i }
  ];

  sectionPatterns.forEach(({ name, regex }) => {
    if (regex.test(trimmed)) {
      detectedSections.push(name);
    } else {
      missingSections.push(name);
    }
  });

  // 3. Completeness & Length Classification
  const isAbstractOnly = wordCount < 550 && (detectedSections.includes('Abstract') || lower.includes('abstract'));
  const isFragment = wordCount < 800 || (missingSections.includes('Methods') && missingSections.includes('Results'));

  if (isAbstractOnly) {
    warnings.push('Abstract-only text detected: The manuscript appears to be an abstract without complete experimental methods or results sections.');
  } else if (isFragment) {
    warnings.push('Incomplete manuscript fragment: Crucial IMRaD sections (e.g., Methods or Results) could not be identified.');
  }

  if (missingSections.includes('Methods') && !isAbstractOnly) {
    warnings.push('Missing Methods Section: Experimental protocols, sample sizes, and control designs are not explicitly present in the provided text.');
  }

  // 4. Manuscript Type Classification Heuristic
  let manuscriptType: 'primary_research' | 'review_article' | 'computational_study' | 'incomplete_fragment' | 'unclear' = 'primary_research';

  const isReview = /review\s+article|literature\s+survey|systematic\s+review|recent\s+advances\s+in|a\s+review\s+of/i.test(lower) ||
    (lower.includes('in this review') || lower.includes('we review here'));

  const isComputational = /in\s+silico|computational\s+(?:biology|docking|model)|molecular\s+dynamics|deep\s+learning|neural\s+network|alphafold/i.test(lower) &&
    !lower.includes('wet-lab validation');

  if (isFragment && wordCount < 300) {
    manuscriptType = 'incomplete_fragment';
  } else if (isReview) {
    manuscriptType = 'review_article';
  } else if (isComputational) {
    manuscriptType = 'computational_study';
  } else if (wordCount > 1000) {
    manuscriptType = 'primary_research';
  } else {
    manuscriptType = 'unclear';
  }

  return {
    wordCount,
    characterCount,
    isFragment,
    isAbstractOnly,
    isCorruptedOrLowOcr,
    ocrConfidence,
    missingSections,
    detectedSections,
    manuscriptType,
    warnings
  };
}

/**
 * Checks if a search quote contains sufficiently specific scientific tokens
 * to prevent generic phrases from creating false-positive matches while preserving
 * exact numerical measurements, kinetic parameters, and biological units.
 */
export function isQuoteSpecificEnough(quote: string): boolean {
  if (!quote || quote.trim().length < 8) return false;

  const rawQuote = quote.trim();
  
  // 1. Recognize scientific measurements, kinetic constants, and units with numbers
  if (/\b(?:kcat|km|kd|ic50|ec50|nm|µm|um|mm|mg|ml|kda|bp|nt|rpm|tm)\b/i.test(rawQuote) && /[0-9]/.test(rawQuote)) {
    return true;
  }

  // 2. Recognize measurements with error margins, decimals, or exponents (e.g. 14.2 nM ± 0.8 nM, 2.4 s^-1)
  if (/[0-9]+\.?[0-9]*\s*(?:±|\+\/-|[a-z^/-]+)/i.test(rawQuote) && rawQuote.length >= 10) {
    return true;
  }

  const tokens = quote
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length >= 3 && !COMMON_STOP_WORDS.has(t));

  // Must contain at least 2 distinct informative tokens or at least 1 domain token (numbers/hyphens/symbols)
  const hasDomainToken = tokens.some(t => /[0-9]|cas|rna|dna|p53|egfr|mutat|cleav|indel|pam|fold|vector|assay|kcat|poly|enzym|gene/i.test(t));
  return tokens.length >= 2 || (tokens.length >= 1 && hasDomainToken);
}
