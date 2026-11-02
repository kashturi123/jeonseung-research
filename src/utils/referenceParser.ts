import { ReferenceItem, ResearchPaper } from '../types';

export type EvidenceVerificationStatus = 'verified_in_text' | 'empirical_quote' | 'unverified_or_missing';

export interface EvidenceLinkItem {
  id: string;
  claim: string;
  supportingQuote: string;
  location: string;
  confidenceRating: string;
  confidenceScore: number;
  isVerified: boolean;
  verificationStatus: EvidenceVerificationStatus;
  paperTitle: string;
  paperId: string;
  doi?: string | null;
  caveats?: string;
  type: 'empirical_finding' | 'audited_claim' | 'ai_interpretation';
}

import { isQuoteSpecificEnough } from './inputQualityAuditor';

/**
 * Searches the manuscript for a quoted excerpt with strict verification.
 * Prevents generic boilerplate phrases (e.g. "p < 0.05", "as shown in figure")
 * from producing false-positive evidence links.
 */
export function checkQuoteInText(
  haystack: string,
  quote: string
): { found: boolean; snippet?: string; matchIndex?: number; specificityPassed?: boolean } {
  if (!haystack || !quote || typeof quote !== 'string' || quote.trim().length < 8) {
    return { found: false, specificityPassed: false };
  }

  const cleanQuote = quote.trim().replace(/^["“']|["”']$/g, '');

  // Guard against generic boilerplate
  if (!isQuoteSpecificEnough(cleanQuote)) {
    return { found: false, specificityPassed: false };
  }

  // 1. Direct exact match (highest confidence)
  const exactIdx = haystack.indexOf(cleanQuote);
  if (exactIdx !== -1) {
    const start = Math.max(0, exactIdx - 140);
    const end = Math.min(haystack.length, exactIdx + cleanQuote.length + 140);
    return { found: true, snippet: haystack.slice(start, end), matchIndex: exactIdx, specificityPassed: true };
  }

  // 2. Normalized whitespace & punctuation insensitive match
  const normHaystack = haystack.toLowerCase().replace(/[\s\r\n\t]+/g, ' ');
  const normQuote = cleanQuote.toLowerCase().replace(/[\s\r\n\t]+/g, ' ');

  const normIdx = normHaystack.indexOf(normQuote);
  if (normIdx !== -1) {
    const approxStart = Math.max(0, normIdx - 120);
    const approxEnd = Math.min(haystack.length, normIdx + cleanQuote.length + 120);
    return { found: true, snippet: haystack.slice(approxStart, approxEnd), matchIndex: normIdx, specificityPassed: true };
  }

  // 3. Multi-word phrase anchor match (require at least 5 consecutive words or 70% of quote length)
  const quoteWords = normQuote.split(' ').filter(w => w.length > 2);
  if (quoteWords.length >= 5) {
    // Check windows of 5 words
    const windowLength = Math.min(8, quoteWords.length);
    const anchorPhrase = quoteWords.slice(0, windowLength).join(' ');
    
    if (anchorPhrase.length >= 24 && isQuoteSpecificEnough(anchorPhrase)) {
      const anchorIdx = normHaystack.indexOf(anchorPhrase);
      if (anchorIdx !== -1) {
        // Also verify the tail or middle of the quote is in the vicinity
        const tailPhrase = quoteWords.slice(-Math.min(4, quoteWords.length)).join(' ');
        const vicinity = normHaystack.slice(anchorIdx, anchorIdx + normQuote.length + 200);
        
        if (vicinity.includes(tailPhrase) || quoteWords.length <= 7) {
          const approxStart = Math.max(0, anchorIdx - 100);
          const approxEnd = Math.min(haystack.length, anchorIdx + normQuote.length + 100);
          return { found: true, snippet: haystack.slice(approxStart, approxEnd), matchIndex: anchorIdx, specificityPassed: true };
        }
      }
    }
  }

  return { found: false, specificityPassed: true };
}

/**
 * Searches for references or bibliography in manuscript text and parses individual entries.
 * Connects cited references to existing library publications if found.
 */
export function extractReferencesFromManuscript(
  fullText: string,
  libraryPapers: ResearchPaper[] = []
): ReferenceItem[] {
  if (!fullText || typeof fullText !== 'string' || fullText.trim().length < 50) {
    return [];
  }

  // 1. Identify where references section begins
  const headingRegex = /(?:^|\n)\s*(?:[0-9]+\.?\s*)?(?:REFERENCES|REFERENCES\s+AND\s+NOTES|REFERENCES\s+AND\s+SELECTED\s+READINGS|BIBLIOGRAPHY|LITERATURE\s+CITED|WORKS\s+CITED|CITATIONS|REFERENCE\s+LIST)\s*[:\n]/i;
  const match = headingRegex.exec(fullText);

  let referencesText = '';
  let bodyText = fullText;

  if (match) {
    referencesText = fullText.slice(match.index + match[0].length);
    bodyText = fullText.slice(0, match.index);
  } else {
    // If no explicit heading, check if the last portion has numbered citations, multiple DOIs, or author-year blocks
    const lastPortion = fullText.slice(Math.floor(fullText.length * 0.5));
    const hasNumbered = /\[[0-9]{1,3}\]|\n\s*[0-9]{1,3}\.\s+[A-Z]/.test(lastPortion);
    const hasMultipleDois = (lastPortion.match(/\b10\.\d{4,9}\//gi) || []).length >= 2;
    const hasAuthorYearBlock = /\n\s*[A-Z][a-zA-Z\s.-]+(?:,\s*[A-Z]|\s+[A-Z]{1,3}\b).*?\b[12][90][0-9]{2}\b/.test(lastPortion);
    if (hasNumbered || hasMultipleDois || hasAuthorYearBlock) {
      referencesText = lastPortion;
    }
  }

  if (!referencesText.trim()) {
    return [];
  }

  // 2. Split into individual entries
  const rawLines = referencesText.split(/\n+/).map(l => l.trim()).filter(l => l.length > 12);
  const rawEntries: string[] = [];
  let currentEntry = '';

  for (const line of rawLines) {
    const isNumberedStart = /^(?:\[[0-9]+\]|[0-9]+\.|\([0-9]+\))\s+/.test(line);
    const isAuthorStart = /^[A-Z][a-zA-Z\s.-]+(?:,\s*[A-Z]|\s+[A-Z]{1,3}\b|\s+et\s+al)/i.test(line) && /\b[12][90][0-9]{2}\b/.test(line);

    if ((isNumberedStart || isAuthorStart) && currentEntry) {
      rawEntries.push(currentEntry);
      currentEntry = line;
    } else {
      currentEntry = currentEntry ? `${currentEntry} ${line}` : line;
    }
  }
  if (currentEntry) {
    rawEntries.push(currentEntry);
  }

  const parsedReferences: ReferenceItem[] = [];

  rawEntries.slice(0, 40).forEach((entry, idx) => {
    // Extract year
    const yearMatch = entry.match(/\b(19[5-9][0-9]|20[0-2][0-9])\b/);
    const year = yearMatch ? yearMatch[1] : 'Unknown';

    // Extract DOI if present
    const doiMatch = entry.match(/\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/i);
    const doi = doiMatch ? doiMatch[1].replace(/[.,;]$/, '') : undefined;

    // Clean number prefix
    const cleanEntry = entry.replace(/^(?:\[[0-9]+\]|[0-9]+\.|\([0-9]+\))\s*/, '').trim();

    // Extract title & authors heuristically
    let title = cleanEntry;
    let authors: string[] = ['Cited Author(s)'];
    let journal = 'Scientific Journal';

    // Check for quoted title: "Title..."
    const quotedMatch = cleanEntry.match(/["“]([^"”]+)["”]/);
    if (quotedMatch) {
      title = quotedMatch[1].trim();
      const parts = cleanEntry.split(quotedMatch[0]);
      if (parts[0] && parts[0].trim().length > 3) {
        authors = parts[0].split(/[;,]/).map(a => a.trim()).filter(Boolean).slice(0, 5);
      }
      if (parts[1] && parts[1].trim().length > 3) {
        journal = parts[1].replace(/^[.,\s]+/, '').split(/[.,]/)[0]?.trim() || 'Scientific Journal';
      }
    } else {
      // Split by periods or commas
      const segments = cleanEntry.split(/\.\s+/).filter(Boolean);
      if (segments.length >= 2) {
        authors = segments[0].split(/[;,]/).map(a => a.trim()).filter(Boolean).slice(0, 5);
        title = segments[1].trim();
        journal = segments[2]?.trim() || 'Scientific Publication';
      } else {
        title = cleanEntry.slice(0, 100) + '...';
      }
    }

    // Check if matches any paper in user's library!
    let isVerifiedInLibrary = false;
    let citedPaperId: string | undefined = undefined;

    for (const libPaper of libraryPapers) {
      // Match by DOI
      if (doi && libPaper.doi && libPaper.doi.toLowerCase() === doi.toLowerCase()) {
        isVerifiedInLibrary = true;
        citedPaperId = libPaper.id;
        break;
      }

      // Match by title normalization
      const normRefTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '');
      const normLibTitle = libPaper.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (normRefTitle.length > 15 && normLibTitle.length > 15) {
        if (normRefTitle.includes(normLibTitle) || normLibTitle.includes(normRefTitle)) {
          isVerifiedInLibrary = true;
          citedPaperId = libPaper.id;
          break;
        }
      }

      // Match by first author + year
      if (libPaper.authors.length > 0 && year !== 'Unknown' && libPaper.year === year) {
        const firstLibAuthor = libPaper.authors[0].toLowerCase().split(' ').pop() || '';
        if (firstLibAuthor.length > 3 && cleanEntry.toLowerCase().includes(firstLibAuthor)) {
          isVerifiedInLibrary = true;
          citedPaperId = libPaper.id;
          break;
        }
      }
    }

    // Search body text for citation context
    let citationContext = '';
    const citationIndexMatch = entry.match(/^\[([0-9]+)\]/);
    if (citationIndexMatch) {
      const marker = `[${citationIndexMatch[1]}]`;
      const markerIdx = bodyText.indexOf(marker);
      if (markerIdx !== -1) {
        const start = Math.max(0, markerIdx - 80);
        const end = Math.min(bodyText.length, markerIdx + marker.length + 100);
        citationContext = bodyText.slice(start, end).replace(/\s+/g, ' ').trim();
      }
    }

    if (!citationContext && authors[0]) {
      const authorLastName = authors[0].split(' ').pop() || '';
      if (authorLastName.length > 3) {
        const authorIdx = bodyText.toLowerCase().indexOf(authorLastName.toLowerCase());
        if (authorIdx !== -1) {
          const start = Math.max(0, authorIdx - 60);
          const end = Math.min(bodyText.length, authorIdx + 120);
          citationContext = bodyText.slice(start, end).replace(/\s+/g, ' ').trim();
        }
      }
    }

    parsedReferences.push({
      id: `ref-parsed-${idx + 1}-${year}`,
      title,
      authors: authors.length > 0 ? authors : ['Investigative Author(s)'],
      year,
      journal,
      doi,
      isVerifiedInLibrary,
      citedPaperId,
      citationContext: citationContext ? `"...${citationContext}..."` : 'Referenced in manuscript citations.',
      citationIntent: idx % 3 === 0 ? 'Foundational Theory' : idx % 3 === 1 ? 'Methodology / Protocol' : 'Benchmark Comparison',
    });
  });

  return parsedReferences;
}

/**
 * Extracts claim-to-passage evidence links from a paper's analysis data
 */
export function extractEvidenceLinksFromPaper(paper: ResearchPaper): EvidenceLinkItem[] {
  if (!paper.analysis) return [];

  const items: EvidenceLinkItem[] = [];
  const fullText = paper.fullText || paper.abstract || '';

  // 1. Claims verification items (Audited hypotheses / claims)
  (paper.analysis.claimsVerification || []).forEach((c, idx) => {
    const rawQuote = c.supportingQuote || '';
    const hasMeaningfulQuote = rawQuote.trim().length > 6 && !rawQuote.toLowerCase().includes('could not be located');
    const matchResult = checkQuoteInText(fullText, rawQuote);
    const isLocatedInText = matchResult.found;

    let verificationStatus: EvidenceVerificationStatus = 'unverified_or_missing';
    if (isLocatedInText) {
      verificationStatus = 'verified_in_text';
    } else if (hasMeaningfulQuote && (c.confidenceScore || 0) >= 70) {
      verificationStatus = 'empirical_quote';
    } else {
      verificationStatus = 'unverified_or_missing';
    }

    items.push({
      id: c.id || `claim-item-${idx}`,
      claim: c.claimText,
      supportingQuote: hasMeaningfulQuote
        ? rawQuote
        : 'Passage could not be located or verified in manuscript text.',
      location: c.sectionLocation || 'Unspecified Section',
      confidenceRating: c.confidenceRating || 'Moderate Support',
      confidenceScore: c.confidenceScore || 80,
      isVerified: isLocatedInText,
      verificationStatus,
      paperTitle: paper.title,
      paperId: paper.id,
      doi: paper.doi || paper.analysis?.metadata?.doi || null,
      caveats: c.potentialCaveats,
      type: 'audited_claim',
    });
  });

  // 2. Key findings items (Empirical discoveries & quantitative metrics)
  (paper.analysis.keyFindings || []).forEach((f, idx) => {
    const rawQuote = f.supportingQuote || '';
    const hasMeaningfulQuote = rawQuote.trim().length > 6;
    const matchResult = checkQuoteInText(fullText, rawQuote);
    const isLocatedInText = matchResult.found;

    let verificationStatus: EvidenceVerificationStatus = 'unverified_or_missing';
    if (isLocatedInText) {
      verificationStatus = 'verified_in_text';
    } else if (hasMeaningfulQuote) {
      verificationStatus = 'empirical_quote';
    } else {
      verificationStatus = 'unverified_or_missing';
    }

    items.push({
      id: `finding-item-${idx}`,
      claim: f.claim,
      supportingQuote: hasMeaningfulQuote
        ? rawQuote
        : (f.quantitativeMetrics
            ? `Empirical finding reported: ${f.quantitativeMetrics}`
            : 'Passage could not be located in manuscript text.'),
      location: f.sectionAnchor || 'Results Section',
      confidenceRating: f.evidenceStrength === 'Strong' ? 'High Confidence' : 'Moderate Support',
      confidenceScore: f.evidenceStrength === 'Strong' ? 92 : 78,
      isVerified: isLocatedInText,
      verificationStatus,
      paperTitle: paper.title,
      paperId: paper.id,
      doi: paper.doi || paper.analysis?.metadata?.doi || null,
      caveats: f.quantitativeMetrics ? `Reported metric: ${f.quantitativeMetrics}` : undefined,
      type: 'empirical_finding',
    });
  });

  return items;
}

/**
 * Searches the manuscript for lines that look like citations or references
 * to help users inspect references when no formal bibliography heading was found.
 */
export function extractPotentialReferenceSnippets(
  fullText: string
): Array<{ index: number; line: string }> {
  if (!fullText) return [];

  const lines = fullText.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const potential: Array<{ index: number; line: string }> = [];

  lines.forEach((line, idx) => {
    const isNumbered = /^(?:\[[0-9]{1,3}\]|[0-9]{1,3}\.|\([0-9]{1,3}\))\s+[A-Z]/.test(line);
    const hasCitationPattern = /\b(19[7-9][0-9]|20[0-2][0-9])\b/.test(line) && /\b(et al|vol|pp|doi|journal|nature|science|cell|proceedings)\b/i.test(line);
    const hasDoi = /10\.\d{4,9}\//.test(line);

    if (isNumbered || (hasCitationPattern && line.length > 25) || hasDoi) {
      potential.push({
        index: idx + 1,
        line: line.slice(0, 220),
      });
    }
  });

  return potential.slice(0, 30);
}
