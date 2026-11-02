import { ResearchBrief, ResearchPaper } from '../types';

/**
 * Generates clean, styled Word-compatible document (.docx / .doc)
 * Opens seamlessly in Microsoft Word, Google Docs, Apple Pages, and LibreOffice.
 */
export function exportToWordDocx(title: string, htmlContent: string, filename: string): void {
  const fullHtml = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
  body {
    font-family: 'Times New Roman', Times, serif;
    font-size: 11pt;
    line-height: 1.5;
    color: #222222;
    margin: 1in;
  }
  h1 {
    font-family: 'Georgia', serif;
    font-size: 20pt;
    font-weight: bold;
    color: #263F50;
    margin-bottom: 6pt;
    border-bottom: 1.5pt solid #B65F48;
    padding-bottom: 4pt;
  }
  h2 {
    font-family: 'Georgia', serif;
    font-size: 14pt;
    font-weight: bold;
    color: #263F50;
    margin-top: 14pt;
    margin-bottom: 4pt;
    border-bottom: 0.5pt solid #cccccc;
    padding-bottom: 2pt;
  }
  h3 {
    font-family: 'Georgia', serif;
    font-size: 12pt;
    font-weight: bold;
    color: #B65F48;
    margin-top: 10pt;
    margin-bottom: 3pt;
  }
  p {
    margin-top: 0;
    margin-bottom: 8pt;
    text-align: justify;
  }
  blockquote {
    font-style: italic;
    margin: 8pt 0;
    padding: 6pt 12pt;
    background-color: #F5F0E8;
    border-left: 3pt solid #B65F48;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10pt 0;
  }
  th, td {
    border: 1pt solid #dddddd;
    padding: 6pt 8pt;
    font-size: 10pt;
    vertical-align: top;
  }
  th {
    background-color: #F5F0E8;
    font-weight: bold;
    color: #263F50;
  }
  .meta-box {
    background-color: #F5F0E8;
    padding: 8pt 12pt;
    margin-bottom: 14pt;
    border: 1pt solid #E2DDD4;
    font-size: 10pt;
  }
  .tag {
    display: inline-block;
    padding: 2pt 6pt;
    background-color: #DCE5DE;
    color: #263F50;
    font-weight: bold;
    font-size: 9pt;
  }
  .footer-note {
    font-size: 9pt;
    color: #687078;
    margin-top: 24pt;
    border-top: 0.5pt solid #cccccc;
    padding-top: 6pt;
  }
</style>
</head>
<body>
  ${htmlContent}
</body>
</html>`;

  const blob = new Blob(['\ufeff', fullHtml], {
    type: 'application/msword;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // Use .doc which Microsoft Word, LibreOffice, and Google Docs open natively without format-mismatch corruption warnings
  const cleanFilename = filename.replace(/\.(docx|doc)$/i, '');
  link.setAttribute('download', `${cleanFilename}.doc`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Builds HTML for a literature review / research brief for Word/DOCX and Print export
 */
export function buildBriefHtml(brief: ResearchBrief): string {
  const isLiteratureReview = (brief.papersCount && brief.papersCount > 1) || !!brief.background;

  let html = `
    <h1>${escapeXml(brief.title)}</h1>
    <div class="meta-box">
      <strong>Jeonseung Research Dossier:</strong> ${escapeXml(brief.topic)}<br/>
      <strong>Date Generated:</strong> ${brief.dateCreated}<br/>
      <strong>Sources Analyzed (${brief.papersCount || 1}):</strong> ${escapeXml(brief.paperTitles ? brief.paperTitles.join('; ') : brief.paperTitle)}
    </div>
  `;

  if (brief.background) {
    html += `
      <h2>1. Research Background & Biological Context</h2>
      <p>${escapeXml(brief.background)}</p>
    `;
  }

  if (brief.keyThemes && brief.keyThemes.length > 0) {
    html += `
      <h2>2. Key Theoretical Themes</h2>
      <ul>
        ${brief.keyThemes.map(theme => `<li><strong>${escapeXml(theme)}</strong></li>`).join('')}
      </ul>
    `;
  }

  html += `
    <h2>${isLiteratureReview ? '3. Cross-Study Findings & Empirical Synthesis' : '1. Executive Scientific Synthesis'}</h2>
    <blockquote>"${escapeXml(brief.synthesis)}"</blockquote>
  `;

  if (brief.divergencesSummary) {
    html += `
      <h2>${isLiteratureReview ? '4. Scientific Disagreements & Methodological Divergences' : '2. Scientific Divergences'}</h2>
      <p>${escapeXml(brief.divergencesSummary)}</p>
    `;
  }

  if (brief.keyTakeaways && brief.keyTakeaways.length > 0) {
    html += `
      <h2>Key Empirical Findings</h2>
      <ul>
        ${brief.keyTakeaways.map(t => `<li>${escapeXml(t)}</li>`).join('')}
      </ul>
    `;
  }

  if (brief.methodologicalAuditSummary) {
    html += `
      <h2>Methodology, Controls & Statistical Rigor Audit</h2>
      <p>${escapeXml(brief.methodologicalAuditSummary)}</p>
    `;
  }

  if (brief.limitationsSummary) {
    html += `
      <h2>Reported Limitations & Biological Microenvironment Bounds</h2>
      <p>${escapeXml(brief.limitationsSummary)}</p>
    `;
  }

  if (brief.potentialGaps && brief.potentialGaps.length > 0) {
    html += `
      <h2>Potential Research Gaps (Unexplored Hypotheses)</h2>
      <p><em>Notice: The following research gaps are flagged as potential opportunities for subsequent study, not established empirical discoveries.</em></p>
      <ul>
        ${brief.potentialGaps.map(gap => `<li>${escapeXml(gap)}</li>`).join('')}
      </ul>
    `;
  }

  if (brief.conclusion) {
    html += `
      <h2>Concluding Takeaways & Translational Guidance</h2>
      <p>${escapeXml(brief.conclusion)}</p>
    `;
  }

  if (brief.openQuestions && brief.openQuestions.length > 0) {
    html += `
      <h2>Open Questions for Lab Meeting / Thesis Defense</h2>
      <ol>
        ${brief.openQuestions.map(q => `<li>${escapeXml(q)}</li>`).join('')}
      </ol>
    `;
  }

  if (brief.references && brief.references.length > 0) {
    html += `
      <h2>Verified Source References & Grounded Citations</h2>
      <table>
        <thead>
          <tr>
            <th>Manuscript Title</th>
            <th>Authors & Year</th>
            <th>Verbatim Passages / Key Grounding Quote</th>
          </tr>
        </thead>
        <tbody>
          ${brief.references.map(ref => `
            <tr>
              <td><strong>${escapeXml(ref.title)}</strong></td>
              <td>${escapeXml(ref.authors)} (${escapeXml(ref.year)})</td>
              <td><em>"${escapeXml(ref.quote || 'Source empirical finding.')}"</em></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  html += `
    <div class="footer-note">
      Grounded scientific dossier generated by Jeonseung Research. Claims traceable to original manuscript texts. All rights reserved.
    </div>
  `;

  return html;
}

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
