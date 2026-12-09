import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildMatrixFromUpper, computeAhp, repairMatrix } from '../src/core/ahp.js';
import { estimateTravelMinutes, haversineKm } from '../src/core/haversine.js';
import { runSensitivityAnalysis } from '../src/core/sensitivity.js';
import { evaluateTopsis, spearmanCorrelation } from '../src/core/topsis.js';
import { runValidationSuite } from '../src/cli/validate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../src/data');

test('Haversine mesafesi Eskişehir kampüsleri arasında gerçekçi km döndürür', () => {
  // ESOGÜ Meşelik (39.7493, 30.4748) <-> Anadolu Yunus Emre (39.7916, 30.5015) ~ 5.2 km
  const km = haversineKm(39.7493, 30.4748, 39.7916, 30.5015);
  assert.ok(km > 4.5 && km < 6.2, `Beklenen 4.5-6.2 km, gelen: ${km}`);
  assert.equal(haversineKm(39.75, 30.48, 39.75, 30.48), 0);
  assert.ok(estimateTravelMinutes(km, 8) >= 10);
});

test('AHP tamamen eşit matriste CR = 0 ve eşit ağırlık üretir', () => {
  const upper = Array(15).fill(1);
  const matrix = buildMatrixFromUpper(upper, 6);
  const res = computeAhp(matrix);
  assert.equal(res.cr, 0);
  assert.equal(res.isConsistent, true);
  res.weights.forEach((w) => {
    assert.ok(Math.abs(w - 1 / 6) < 1e-4);
  });
});

test('AHP tüm hazır profillerde CR < 0.10 tutarlılık şartını sağlar', () => {
  const presets = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'presets.json'), 'utf8'));
  for (const preset of presets) {
    const matrix = buildMatrixFromUpper(preset.ahpUpper, 6);
    const res = computeAhp(matrix);
    assert.equal(
      res.isConsistent,
      true,
      `${preset.id} tutarlı olmalıydı, CR=${res.cr}`
    );
    const sum = res.weights.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-4);
  }
});

test('AHP tutarsız matrisi yakalar ve repairMatrix ile CR < 0.10 seviyesine onarır', () => {
  // Döngüsel çelişkili matris
  const inconsistentUpper = [9, 1, 1, 1, 1, 9, 1, 1, 1, 9, 1, 1, 9, 1, 9];
  const matrix = buildMatrixFromUpper(inconsistentUpper, 6);
  const before = computeAhp(matrix);
  assert.equal(before.isConsistent, false);
  assert.ok(before.cr >= 0.1);
  assert.ok(before.mostInconsistentPair !== null);

  const repaired = repairMatrix(matrix);
  assert.equal(repaired.ahp.isConsistent, true);
  assert.ok(repaired.ahp.cr < 0.1);
});

test('TOPSIS bilinen 3 alternatifte beklenen sıralamayı ve tek adayda C*=1 sonucunu verir', () => {
  const weights = {
    cost: 0.4,
    distance: 0.25,
    transit: 0.15,
    comfort: 0.1,
    neighborhood: 0.05,
    buildingAge: 0.05
  };

  const sample = [
    { id: 'A', rent: 10000, dues: 0, distanceKm: 1.5, transitScore: 9, comfortScore: 8, neighborhoodScore: 8, buildingAge: 5 },
    { id: 'B', rent: 22000, dues: 1000, distanceKm: 8.0, transitScore: 5, comfortScore: 6, neighborhoodScore: 6, buildingAge: 20 },
    { id: 'C', rent: 14000, dues: 500, distanceKm: 3.0, transitScore: 7, comfortScore: 7, neighborhoodScore: 7, buildingAge: 10 }
  ];

  const evalRes = evaluateTopsis(sample, weights);
  assert.equal(evalRes.results[0].id, 'A');
  assert.equal(evalRes.results[1].id, 'C');
  assert.equal(evalRes.results[2].id, 'B');
  assert.ok(evalRes.results[0].topsisScore > 0.85);

  const single = evaluateTopsis([sample[0]], weights);
  assert.equal(single.results[0].topsisScore, 1);
});

test('Spearman korelasyonu özdeş dizide 1 ve ters dizide -1 döner', () => {
  assert.equal(spearmanCorrelation(['A', 'B', 'C', 'D'], ['A', 'B', 'C', 'D']), 1);
  assert.equal(spearmanCorrelation(['A', 'B', 'C', 'D'], ['D', 'C', 'B', 'A']), -1);
});

test('Duyarlılık analizi ağırlık taraması üretir ve rank reversal bilgisini döndürür', () => {
  const listings = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'listings.json'), 'utf8')).slice(0, 8);
  const enriched = listings.map((l) => ({
    ...l,
    distanceKm: haversineKm(39.7493, 30.4748, l.lat, l.lon),
    totalCost: l.rent + (l.dues || 0)
  }));
  const baseWeights = {
    cost: 0.25,
    distance: 0.25,
    transit: 0.15,
    comfort: 0.15,
    neighborhood: 0.1,
    buildingAge: 0.1
  };

  const sens = runSensitivityAnalysis(enriched, baseWeights, 'cost', { steps: 10 });
  assert.equal(sens.weightsTested.length, 10);
  assert.equal(sens.trackedListings.length, 5);
  assert.equal(sens.trackedListings[0].points.length, 10);
});

test('20 pilot doğrulama senaryosu yüksek tutarlılık ve 0 kısıt ihlali ile geçer', () => {
  const report = runValidationSuite();
  assert.equal(report.summary.totalScenarios, 20);
  assert.equal(report.summary.hardConstraintViolations, 0);
  assert.equal(report.summary.ahpConsistencyAccuracyPercent, 100);
  assert.ok(report.summary.avgSpearmanRho >= 0.75, `Ort. rho düşük: ${report.summary.avgSpearmanRho}`);
  assert.equal(
    report.summary.passedScenarios,
    20,
    `Başarısız senaryolar: ${report.scenarios.filter((s) => !s.passed).map((s) => s.id).join(', ')}`
  );
});
