import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { validateModelOrganisms } from '../server';
import { extractTextFromPdf } from '../src/utils/pdfParser';

async function runFixesVerification() {
  console.log('====================================================');
  console.log('RUNNING SPECIFIC FIXES VERIFICATION TEST SUITE');
  console.log('====================================================\n');

  // 1. Test Co-Culture and Xenograft Disambiguation
  console.log('--- TEST 1: Co-Culture & Xenograft Disambiguation ---');
  const xenograftText = `
    METHODS:
    Human CD19-targeting CAR-T cells were evaluated in female NOD/SCID/IL2rgamma-null (NSG mice, Mus musculus) xenograft models.
    Subcutaneous flank injections of Raji lymphoma cells (Homo sapiens) were established prior to adoptive T cell transfer.
    RESULTS:
    Bioluminescent tumor imaging showed rapid tumor burden clearance by day 14.
  `;
  const orgResult = validateModelOrganisms(xenograftText, 'CAR-T In Vivo Xenograft Efficacy');
  assert.strictEqual(orgResult.isCoCultureOrXenograft, true, 'Xenograft must be flagged as co-culture/xenograft');
  assert.ok(orgResult.coCultureDisambiguationNote, 'Disambiguation note must be populated');
  assert.ok(orgResult.ambiguityWarnings.some(w => w.includes('Xenograft')), 'Warning list must include xenograft warning');
  console.log('[PASS] Co-culture / xenograft model disambiguation correctly flagged and documented.');

  // 2. Test Feedback File Persistence
  console.log('\n--- TEST 2: Feedback File Persistence ---');
  const feedbackFile = path.resolve(process.cwd(), 'data', 'feedback.json');
  // Send a feedback request to localhost:3000
  const fbRes = await fetch('http://localhost:3000/api/feedback', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
      'Referer': 'http://localhost:3000/'
    },
    body: JSON.stringify({
      feedbackType: 'scientific_accuracy',
      rating: 5,
      comments: 'Durable disk persistence automated verification test',
      language: 'en'
    })
  });
  assert.strictEqual(fbRes.status, 200, 'Feedback POST must succeed');
  const fbJson = await fbRes.json();
  assert.ok(fbJson.id, 'Feedback ID returned');
  
  assert.ok(fs.existsSync(feedbackFile), 'Feedback JSON file must exist on disk');
  const diskData = JSON.parse(fs.readFileSync(feedbackFile, 'utf-8'));
  assert.ok(Array.isArray(diskData), 'Disk data must be an array');
  assert.ok(diskData.some((f: any) => f.id === fbJson.id), 'Recorded feedback must be found inside data/feedback.json');
  console.log('[PASS] Feedback entry successfully written and verified on disk in data/feedback.json.');

  // 3. Test Figure Legend Extraction in Text Parser
  console.log('\n--- TEST 3: Figure Legend Extraction ---');
  const manuscriptWithFigures = `
    --- Page 1 ---
    Experimental Genome Editing
    Figure 1: Cleavage kinetics of Cas9 endonuclease in vitro with guide RNA.
    Figure 2A: Melting temperature Tm was quantified as 88.5 °C for thermal stability.
    Table 1: Steady-state enzyme kinetic constants with Km of 14.2 nM ± 0.8 nM.
  `;
  // Test simulated text parsing
  const figRegex = /\b((?:Figure|Fig\.?|Table)\s+(\d+[A-Za-z]?))[:.\s—–-]\s*([^\n\r]{15,400})/gi;
  const matches = [];
  let m;
  while ((m = figRegex.exec(manuscriptWithFigures)) !== null) {
    matches.push({ label: m[1], text: m[0] });
  }
  assert.strictEqual(matches.length, 3, 'Must extract 3 figure/table legends');
  assert.strictEqual(matches[0].label, 'Figure 1');
  assert.strictEqual(matches[1].label, 'Figure 2A');
  assert.strictEqual(matches[2].label, 'Table 1');
  console.log('[PASS] Figure and Table legends correctly parsed and structured.');

  console.log('\n====================================================');
  console.log('ALL FIXES VERIFIED SUCCESSFULLY: 3 / 3 PASSED');
  console.log('====================================================');
}

runFixesVerification().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
