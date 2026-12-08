/**
 * RentWise İP-4 Pilot Test ve Doğrulama Aracı.
 * 20 senaryoyu çalıştırır, doğruluk/tutarlılık metriklerini ölçer ve JSON raporu üretir.
 * @module cli/validate
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildMatrixFromUpper, computeAhp, repairMatrix } from '../core/ahp.js';
import { evaluateListings } from '../core/engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const DOCS_DIR = path.join(ROOT_DIR, 'docs');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function checkHardConstraintViolation(results, filters) {
  const allowed = Array.isArray(filters.types) ? new Set(filters.types) : null;
  for (const r of results) {
    if (filters.maxBudget != null && r.totalCost > filters.maxBudget) return true;
    if (filters.maxDistanceKm != null && r.distanceKm > filters.maxDistanceKm) return true;
    if (filters.maxBuildingAge != null && r.buildingAge > filters.maxBuildingAge) return true;
    if (allowed && !allowed.has(r.type)) return true;
  }
  return false;
}

/**
 * 20 pilot doğrulama senaryosunun tamamını çalıştırır ve toplu metrikleri döner.
 * @returns {object}
 */
export function runValidationSuite() {
  const campuses = readJson(path.join(DATA_DIR, 'campuses.json'));
  const listings = readJson(path.join(DATA_DIR, 'listings.json'));
  const presets = readJson(path.join(DATA_DIR, 'presets.json'));
  const scenarios = readJson(path.join(DATA_DIR, 'scenarios.json'));

  const campusMap = new Map(campuses.map((c) => [c.id, c]));
  const presetMap = new Map(presets.map((p) => [p.id, p]));

  const scenarioResults = [];
  let hardViolationCount = 0;
  let ahpChecksTotal = 0;
  let ahpChecksPassed = 0;
  const spearmanValues = [];

  for (const scn of scenarios) {
    const t0 = performance.now();
    const campus = campusMap.get(scn.campusId);
    const preset = scn.presetId ? presetMap.get(scn.presetId) : null;
    const ahpUpper = scn.ahpUpper || preset?.ahpUpper;

    let passed = false;
    let details = '';
    let cr = null;
    let repairedCr = null;
    let spearmanRho = null;
    let matchedCount = 0;
    let topResultTitle = '—';

    if (scn.kind === 'ahp-inconsistent') {
      ahpChecksTotal++;
      const matrix = buildMatrixFromUpper(ahpUpper, 6);
      const initial = computeAhp(matrix);
      const repaired = repairMatrix(matrix);
      cr = initial.cr;
      repairedCr = repaired.ahp.cr;

      const caught = initial.isConsistent === false && initial.mostInconsistentPair !== null;
      const fixed = repaired.ahp.isConsistent === true;
      passed = caught && fixed;
      if (passed) ahpChecksPassed++;
      details = `İlk CR=${initial.cr} (>=0.10 yakalandı) -> Onarım CR=${repaired.ahp.cr}`;
      topResultTitle = `Onarım: CR=${repaired.ahp.cr}`;
    } else {
      const evalRes = evaluateListings({
        listings,
        campus,
        ahpUpper,
        filters: scn.filters
      });

      matchedCount = evalRes.matchedCount;
      cr = evalRes.ahp?.cr ?? null;
      if (evalRes.ahp) {
        ahpChecksTotal++;
        if (evalRes.ahp.isConsistent) ahpChecksPassed++;
      }

      const hasViolation = checkHardConstraintViolation(evalRes.results, scn.filters);
      if (hasViolation) hardViolationCount++;

      if (evalRes.results.length >= 2) {
        spearmanRho = evalRes.spearmanRho;
        spearmanValues.push(evalRes.spearmanRho);
      }

      if (evalRes.results[0]) {
        topResultTitle = `${evalRes.results[0].title} (${evalRes.results[0].topsisScore})`;
      }

      const exp = scn.expectations || {};
      if (scn.kind === 'edge-empty') {
        passed = !hasViolation && matchedCount === exp.exactResults;
        details = `${matchedCount} sonuç (beklenen: 0, güvenli boş durum)`;
      } else if (scn.kind === 'edge-single') {
        const scoreOk = evalRes.results[0]?.topsisScore === exp.expectedScore;
        passed = !hasViolation && matchedCount === exp.exactResults && scoreOk;
        details = `${matchedCount} aday, C*=${evalRes.results[0]?.topsisScore}`;
      } else {
        const top3 = evalRes.results.slice(0, 3);
        const minOk = exp.minResults == null || matchedCount >= exp.minResults;
        const costOk =
          exp.maxTop3Cost == null || top3.every((r) => r.totalCost <= exp.maxTop3Cost);
        const distOk =
          exp.maxTop3DistanceKm == null || top3.every((r) => r.distanceKm <= exp.maxTop3DistanceKm);
        const ageOk =
          exp.maxTop3BuildingAge == null || top3.every((r) => r.buildingAge <= exp.maxTop3BuildingAge);
        const typeOk =
          !Array.isArray(exp.expectedTop3Types) ||
          top3.every((r) => exp.expectedTop3Types.includes(r.type));

        passed = !hasViolation && minOk && costOk && distOk && ageOk && typeOk && Boolean(evalRes.ahp?.isConsistent);
        details = `${matchedCount} aday, Top1=${evalRes.results[0]?.id || '-'}, ρ=${spearmanRho ?? 'N/A'}`;
      }
    }

    const durationMs = Number((performance.now() - t0).toFixed(2));
    scenarioResults.push({
      id: scn.id,
      name: scn.name,
      kind: scn.kind,
      campusName: campus?.name || scn.campusId,
      matchedCount,
      cr,
      repairedCr,
      spearmanRho,
      topResultTitle,
      durationMs,
      passed,
      details
    });
  }

  const passedCount = scenarioResults.filter((s) => s.passed).length;
  const avgSpearmanRho =
    spearmanValues.length > 0
      ? Number((spearmanValues.reduce((a, b) => a + b, 0) / spearmanValues.length).toFixed(4))
      : 1;
  const avgDurationMs = Number(
    (scenarioResults.reduce((a, s) => a + s.durationMs, 0) / scenarioResults.length).toFixed(2)
  );

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalScenarios: scenarioResults.length,
      passedScenarios: passedCount,
      passRatePercent: Number(((passedCount / scenarioResults.length) * 100).toFixed(1)),
      ahpConsistencyAccuracyPercent: Number(((ahpChecksPassed / ahpChecksTotal) * 100).toFixed(1)),
      hardConstraintViolations: hardViolationCount,
      avgSpearmanRho,
      avgDurationMs
    },
    scenarios: scenarioResults
  };
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  const report = runValidationSuite();
  fs.mkdirSync(DOCS_DIR, { recursive: true });
  const outPath = path.join(DOCS_DIR, 'validation_results.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');

  console.log('\n=== RentWise IP-4 Pilot Dogrulama Raporu ===');
  console.log(
    `Basari: ${report.summary.passedScenarios}/${report.summary.totalScenarios} (%${report.summary.passRatePercent}) | ` +
      `AHP Kontrol: %${report.summary.ahpConsistencyAccuracyPercent} | ` +
      `Kisit Ihlali: ${report.summary.hardConstraintViolations} | ` +
      `Ort. Spearman rho: ${report.summary.avgSpearmanRho} | ` +
      `Ort. Sure: ${report.summary.avgDurationMs} ms\n`
  );
  for (const s of report.scenarios) {
    console.log(
      `[${s.passed ? 'OK' : 'FAIL'}] ${s.id} | ${s.name} | CR=${s.cr ?? '-'} | ${s.details} (${s.durationMs} ms)`
    );
  }
  console.log(`\nKaydedildi: ${outPath}\n`);

  if (report.summary.passedScenarios !== report.summary.totalScenarios) {
    process.exitCode = 1;
  }
}
