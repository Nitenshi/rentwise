/**
 * Kriter ağırlık değişimlerine karşı TOPSIS sıralamasının kararlılığını ölçen
 * Duyarlılık Analizi (Sensitivity Analysis) ve Sıra Değişimi (Rank Reversal) tespiti.
 * @module core/sensitivity
 */

import { CRITERIA } from './criteria.js';
import { evaluateTopsis, normalizeWeights } from './topsis.js';

/**
 * Seçilen hedef kriterin ağırlığını minWeight ile maxWeight arasında tarayarak
 * ilk N ilanın TOPSIS skor değişimini ve sıra değişimi eşiğini hesaplar.
 * @param {object[]} items Zenginleştirilmiş ve filtrelenmiş ilan listesi
 * @param {Record<string, number>} baseWeights Mevcut normalize ağırlıklar
 * @param {string} targetCriterionKey İncelenecek kriter anahtarı
 * @param {object} [options]
 * @returns {object}
 */
export function runSensitivityAnalysis(items, baseWeights, targetCriterionKey, options = {}) {
  const validKey = CRITERIA.some((c) => c.key === targetCriterionKey);
  if (!validKey) {
    throw new Error(`Geçersiz kriter anahtarı: ${targetCriterionKey}`);
  }

  const normalizedBase = normalizeWeights(baseWeights);
  const steps = options.steps ?? 12;
  const minW = options.minWeight ?? 0.05;
  const maxW = options.maxWeight ?? 0.6;
  const trackCount = Math.min(options.trackTopN ?? 5, items.length);

  if (items.length === 0) {
    return {
      criterionKey: targetCriterionKey,
      weightsTested: [],
      trackedListings: [],
      rankReversals: [],
      firstReversalWeight: null
    };
  }

  const baseline = evaluateTopsis(items, normalizedBase);
  const trackedIds = baseline.results.slice(0, trackCount).map((r) => r.id);
  const trackedMeta = Object.fromEntries(
    baseline.results.slice(0, trackCount).map((r) => [r.id, { id: r.id, title: r.title, district: r.district }])
  );

  const otherKeys = CRITERIA.map((c) => c.key).filter((k) => k !== targetCriterionKey);
  const otherSum = otherKeys.reduce((acc, k) => acc + normalizedBase[k], 0);

  const weightsTested = [];
  const seriesById = Object.fromEntries(trackedIds.map((id) => [id, []]));
  const rankReversals = [];
  let prevTopOrder = null;
  let firstReversalWeight = null;

  for (let s = 0; s < steps; s++) {
    const wTarget = Number((minW + ((maxW - minW) * s) / Math.max(1, steps - 1)).toFixed(4));
    const remaining = 1 - wTarget;
    const adjusted = { [targetCriterionKey]: wTarget };

    otherKeys.forEach((k) => {
      adjusted[k] =
        otherSum > 1e-12 ? (normalizedBase[k] / otherSum) * remaining : remaining / otherKeys.length;
    });

    const evalRes = evaluateTopsis(items, adjusted);
    weightsTested.push(wTarget);

    const scoreMap = new Map(evalRes.results.map((r) => [r.id, { score: r.topsisScore, rank: r.rank }]));
    trackedIds.forEach((id) => {
      const entry = scoreMap.get(id);
      seriesById[id].push({
        weight: wTarget,
        score: entry?.score ?? 0,
        rank: entry?.rank ?? null
      });
    });

    const currentOrder = evalRes.results.slice(0, trackCount).map((r) => r.id);
    if (prevTopOrder && currentOrder.some((id, idx) => id !== prevTopOrder[idx])) {
      const winnerId = currentOrder[0];
      const winnerTitle = evalRes.results[0]?.title;
      rankReversals.push({
        atWeight: wTarget,
        newLeaderId: winnerId,
        newLeaderTitle: winnerTitle,
        topOrder: currentOrder
      });
      if (firstReversalWeight === null) {
        firstReversalWeight = wTarget;
      }
    }
    prevTopOrder = currentOrder;
  }

  return {
    criterionKey: targetCriterionKey,
    baseWeight: normalizedBase[targetCriterionKey],
    weightsTested,
    trackedListings: trackedIds.map((id) => ({
      ...trackedMeta[id],
      points: seriesById[id]
    })),
    rankReversals,
    firstReversalWeight
  };
}
