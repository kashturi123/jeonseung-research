import * as pdfjsLib from 'pdfjs-dist';

// Set up pdf.js worker safely
if (typeof window !== 'undefined') {
  try {
    // Set fallback worker URL from CDN matching pdfjs-dist
    const pdfjsVersion = pdfjsLib.version || '4.0.379';
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsVersion}/pdf.worker.min.mjs`;
  } catch (e) {
    console.warn('Worker configuration note:', e);
  }
}

export interface ExtractedFigureLegend {
  id: string;
  label: string;
  text: string;
  page?: number;
}

export interface ExtractedPdfResult {
  text: string;
  numPages: number;
  extractedTitle?: string;
  extractedAuthors?: string[];
  firstPagePreview?: string;
  isScanned?: boolean;
  scannedReason?: string;
  figureLegends?: ExtractedFigureLegend[];
}

/**
 * Extracts raw readable text, figure/table captions, and preliminary metadata from a PDF File or ArrayBuffer
 */
export async function extractTextFromPdf(file: File | ArrayBuffer): Promise<ExtractedPdfResult> {
  const arrayBuffer = file instanceof File ? await file.arrayBuffer() : file;

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      useSystemFonts: true,
    });

    const pdfDocument = await loadingTask.promise;
    const numPages = pdfDocument.numPages;
    let fullText = '';
    let firstPageText = '';
    const figureLegends: ExtractedFigureLegend[] = [];

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      try {
        const page = await pdfDocument.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageStrings = textContent.items
          .filter((item: any) => item && typeof item.str === 'string')
          .map((item: any) => item.str);
        
        const pageCombined = pageStrings.join(' ');
        if (pageNum === 1) {
          firstPageText = pageCombined;
        }

        // Detect figure & table legends within the page stream
        const figureRegex = /\b((?:Figure|Fig\.?|Table)\s+(\d+[A-Za-z]?))[:.\s—–-]\s*([^\n\r]{15,400})/gi;
        let match;
        while ((match = figureRegex.exec(pageCombined)) !== null) {
          figureLegends.push({
            id: `fig-${pageNum}-${match[2]}`,
            label: match[1],
            text: match[0].trim(),
            page: pageNum
          });
        }

        fullText += `\n--- Page ${pageNum} ---\n` + pageCombined;
      } catch (pageErr) {
        console.warn(`Error reading page ${pageNum}:`, pageErr);
      }
    }

    const trimmed = fullText.trim();
    const avgCharsPerPage = numPages > 0 ? trimmed.length / numPages : 0;
    
    // Check OCR density / unicode replacement artifact ratio
    const replacementCharCount = (trimmed.match(/\ufffd/g) || []).length;
    const isCorruptEncoding = trimmed.length > 200 && (replacementCharCount / trimmed.length > 0.05);

    // Rigorous scanned document detection
    let isScanned = false;
    let scannedReason: string | undefined;

    if (numPages > 0 && trimmed.length < 80) {
      isScanned = true;
      scannedReason = `Document contains only ${trimmed.length} characters across ${numPages} page(s) (bitmap image scan without OCR layer).`;
    } else if (numPages > 1 && avgCharsPerPage < 120) {
      isScanned = true;
      scannedReason = `Low character density detected (${Math.round(avgCharsPerPage)} chars/page across ${numPages} pages). File is likely a scanned photocopy or unindexed raster PDF.`;
    } else if (isCorruptEncoding) {
      isScanned = true;
      scannedReason = 'High density of non-standard OCR glyph replacement symbols detected; text stream is degraded.';
    }

    // Heuristic title & author extraction from page 1
    const { title, authors } = parseHeaderInfo(firstPageText || fullText.slice(0, 2000), file instanceof File ? file.name : undefined);

    // If figure legends were extracted, append a dedicated section to ground numerical metrics
    let enrichedText = trimmed;
    if (figureLegends.length > 0) {
      const legendsBlock = figureLegends.map(fl => `[${fl.label} (Page ${fl.page})]: ${fl.text}`).join('\n\n');
      enrichedText += `\n\n=== EXTRACTED FIGURE & TABLE DATA LEGENDS ===\n\n${legendsBlock}`;
    }

    return {
      text: enrichedText,
      numPages,
      extractedTitle: title,
      extractedAuthors: authors,
      firstPagePreview: firstPageText.slice(0, 500),
      isScanned,
      scannedReason,
      figureLegends
    };
  } catch (err: any) {
    console.error('PDF parsing error in pdfjs-dist:', err);
    // If PDF decoding fails, return text fallback if plain file
    if (file instanceof File) {
      try {
        const fallbackText = await file.text();
        return {
          text: fallbackText,
          numPages: 1,
          extractedTitle: file.name.replace(/\.[^/.]+$/, ''),
          extractedAuthors: ['Unknown Researcher'],
        };
      } catch {
        // ignore
      }
    }
    throw new Error(`Failed to extract text from PDF: ${err?.message || 'Unsupported format'}`);
  }
}

function parseHeaderInfo(sampleText: string, fallbackName?: string): { title: string; authors: string[] } {
  const lines = sampleText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 3);

  let title = fallbackName ? fallbackName.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ') : 'Uploaded Biotechnology Research';
  let authors: string[] = ['Authors noted in manuscript'];

  if (lines.length > 0) {
    // Frequently, the title is in the first 3 substantive lines
    const candidateTitle = lines.slice(0, 3).find(l => l.length > 15 && l.length < 200 && !l.toLowerCase().includes('journal') && !l.toLowerCase().includes('doi'));
    if (candidateTitle) {
      title = candidateTitle;
    }
  }

  // Look for author markers
  const authorLine = lines.slice(1, 6).find(l => 
    l.toLowerCase().includes('et al') || 
    l.includes(',') || 
    l.toLowerCase().includes('department') || 
    l.toLowerCase().includes('university')
  );
  if (authorLine && authorLine.length < 150) {
    const rawAuthors = authorLine.split(/,|and/).map(a => a.trim()).filter(a => a.length > 2 && a.length < 40);
    if (rawAuthors.length > 0) {
      authors = rawAuthors.slice(0, 5);
    }
  }

  return { title, authors };
}
