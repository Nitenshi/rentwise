/**
 * TOPSIS (Technique for Order Preference by Similarity to Ideal Solution),
 * WSM (Ağırlıklı Toplam Modeli) ve Spearman Sıra Korelasyonu hesaplamaları.
 * @module core/topsis
 */

import { CRITERIA } from './criteria.js';

/**
 * Verilen ağırlık nesnesini veya dizisini toplamı 1 olacak şekilde normalize eder.
 * @param {Record<string, number>|number[]} rawWeights
 * @returns {Record<string, number>}
 */
export function normalizeWeights(rawWeights) {
  const map = {};
  let sum = 0;

  CRITERIA.forEach((c, idx) => {
    const val = Array.isArray(rawWeights) ? Number(rawWeights[idx]) : Number(rawWeights?.[c.key]);
    const safe = Number.isFinite(val) && val > 0 ? val : 0;
    map[c.key] = safe;
    sum += safe;
  });

  if (sum <= 0) {
    const uniform = 1 / CRITERIA.length;
    CRITERIA.forEach((c) => {
      map[c.key] = Number(uniform.toFixed(6));
    });
    return map;
  }

  CRITERIA.forEach((c) => {
    map[c.key] = Number((map[c.key] / sum).toFixed(6));
  });
  return map;
}

/**
 * Aday ilanları kriter vektörüne dönüştürür.
 * @param {object} item
 * @returns {Record<string, number>}
 */
function extractCriterionValues(item) {
  return {
    cost: Number(item.totalCost ?? (Number(item.rent) + Number(item.dues || 0))),
    distance: Number(item.distanceKm),
    transit: Number(item.transitScore),
    comfort: Number(item.comfortScore),
    neighborhood: Number(item.neighborhoodScore),
    buildingAge: Number(item.buildingAge)
  };
}

/**
 * Aday listesini TOPSIS yöntemiyle skorlar, sıralar ve açıklanabilir gerekçe üretir.
 * @param {object[]} items
 * @param {Record<string, number>|number[]} rawWeights
 */
export function evaluateTopsis(items, rawWeights) {
  const weights = normalizeWeights(rawWeights);
  if (!Array.isArray(items) || items.length === 0) {
    return {
      weights,
      idealBest: {},
      idealWorst: {},
      results: []
    };
  }

  const valuesMatrix = items.map(extractCriterionValues);

  // Adım 1: Vektör normalizasyonu paydaları (L2 norm)
  const norms = {};
  CRITERIA.forEach((c) => {
    const sqSum = valuesMatrix.reduce((acc, row) => acc + row[c.key] ** 2, 0);
    norms[c.key] = Math.sqrt(sqSum);
  });

  // Adım 2: Normalize ve ağırlıklı normalize karar matrisi
  const weightedMatrix = valuesMatrix.map((row) => {
    const wRow = {};
    CRITERIA.forEach((c) => {
      const r = norms[c.key] > 0 ? row[c.key] / norms[c.key] : 0;
      wRow[c.key] = r * weights[c.key];
    });
    return wRow;
  });

  // Adım 3: Pozitif İdeal (A+) ve Negatif İdeal (A-) çözümler
  const idealBest = {};
  const idealWorst = {};
  CRITERIA.forEach((c) => {
    const col = weightedMatrix.map((r) => r[c.key]);
    const minVal = Math.min(...col);
    const maxVal = Math.max(...col);
    if (c.direction === 'min') {
      idealBest[c.key] = minVal;
      idealWorst[c.key] = maxVal;
    } else {
      idealBest[c.key] = maxVal;
      idealWorst[c.key] = minVal;
    }
  });

  // Adım 4: Öklid uzaklıkları (S+, S-) ve göreceli yakınlık (C*)
  const scored = items.map((item, idx) => {
    const wRow = weightedMatrix[idx];
    const rawVals = valuesMatrix[idx];

    let sumPlus = 0;
    let sumMinus = 0;
    const contributions = {};

    CRITERIA.forEach((c) => {
      const dPlus = wRow[c.key] - idealBest[c.key];
      const dMinus = wRow[c.key] - idealWorst[c.key];
      sumPlus += dPlus ** 2;
      sumMinus += dMinus ** 2;

      const span = Math.abs(idealBest[c.key] - idealWorst[c.key]);
      const closenessInCriterion = span > 1e-12 ? Math.abs(dMinus) / span : 1;
      contributions[c.key] = Number((closenessInCriterion * weights[c.key] * 100).toFixed(2));
    });

    const sPlus = Math.sqrt(sumPlus);
    const sMinus = Math.sqrt(sumMinus);
    const denom = sPlus + sMinus;
    // Tek aday veya tüm değerler özdeşse C* = 1 kabul edilir
    const score = denom > 1e-12 ? sMinus / denom : 1;

    return {
      ...item,
      totalCost: rawVals.cost,
      sPlus: Number(sPlus.toFixed(5)),
      sMinus: Number(sMinus.toFixed(5)),
      topsisScore: Number(score.toFixed(4)),
      weightedValues: Object.fromEntries(
        CRITERIA.map((c) => [c.key, Number(wRow[c.key].toFixed(5))])
      ),
      contributions
    };
  });

  scored.sort((a, b) => b.topsisScore - a.topsisScore || a.totalCost - b.totalCost);

  const results = scored.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    explanation: buildExplanation(item, weights)
  }));

  return {
    weights,
    idealBest: Object.fromEntries(CRITERIA.map((c) => [c.key, Number(idealBest[c.key].toFixed(5))])),
    idealWorst: Object.fromEntries(CRITERIA.map((c) => [c.key, Number(idealWorst[c.key].toFixed(5))])),
    results
  };
}

/**
 * Karşılaştırmalı doğrulama için klasik oran normalizasyonlu (SAW / WSM)
 * Ağırlıklı Toplam Modeli uygular: max -> x/max, min -> min/x.
 * @param {object[]} items
 * @param {Record<string, number>|number[]} rawWeights
 */
export function evaluateWsm(items, rawWeights) {
  const weights = normalizeWeights(rawWeights);
  if (!Array.isArray(items) || items.length === 0) return [];

  const valuesMatrix = items.map(extractCriterionValues);
  const extrema = {};
  CRITERIA.forEach((c) => {
    const col = valuesMatrix.map((r) => r[c.key]);
    extrema[c.key] = { min: Math.min(...col), max: Math.max(...col) };
  });

  const scored = items.map((item, idx) => {
    const row = valuesMatrix[idx];
    let wsmScore = 0;
    CRITERIA.forEach((c) => {
      const { min, max } = extrema[c.key];
      let norm = 1;
      if (c.direction === 'min') {
        if (row[c.key] > 0) norm = min / row[c.key];
      } else if (max > 0) {
        norm = row[c.key] / max;
      }
      wsmScore += norm * weights[c.key];
    });
    return {
      id: item.id,
      wsmScore: Number(wsmScore.toFixed(4))
    };
  });

  scored.sort((a, b) => b.wsmScore - a.wsmScore);
  return scored.map((row, idx) => ({ ...row, wsmRank: idx + 1 }));
}

/**
 * İki farklı yöntemin (ör. TOPSIS ve WSM) sıralama dizileri arasındaki
 * Spearman rank korelasyon katsayısını (rho) hesaplar.
 * @param {string[]} orderedIdsA
 * @param {string[]} orderedIdsB
 * @returns {number} [-1, 1] aralığında korelasyon katsayısı
 */
export function spearmanCorrelation(orderedIdsA, orderedIdsB) {
  const n = orderedIdsA.length;
  if (n <= 1) return 1;

  const rankMapB = new Map(orderedIdsB.map((id, idx) => [id, idx + 1]));
  let d2Sum = 0;
  for (let i = 0; i < n; i++) {
    const rankA = i + 1;
    const rankB = rankMapB.get(orderedIdsA[i]) ?? rankA;
    d2Sum += (rankA - rankB) ** 2;
  }

  const rho = 1 - (6 * d2Sum) / (n * (n ** 2 - 1));
  return Number(rho.toFixed(4));
}

function buildNaturalHighlight(key, item) {
  if (key === 'cost') {
    return `aylık ${item.totalCost.toLocaleString('tr-TR')} TL ile bütçene çok uygun`;
  }
  if (key === 'distance') {
    return `kampüse yalnızca ${item.distanceKm} km (~${item.travelMinutes} dk) mesafede`;
  }
  if (key === 'transit') {
    return `toplu taşıma erişimi güçlü (${item.transitScore}/10)`;
  }
  if (key === 'comfort') {
    return `yaşam konforu yüksek (${item.comfortScore}/10)`;
  }
  if (key === 'neighborhood') {
    return `çevre ve sosyal olanakları zengin (${item.neighborhoodScore}/10)`;
  }
  return `${item.buildingAge} yıllık genç bir binada`;
}

function buildNaturalTradeoff(weakest, item) {
  if (weakest.ratio >= 0.7) {
    return 'Tüm temel kriterlerde dengeli bir seçenek sunuyor.';
  }
  const map = {
    cost: `Tek dikkat edilecek nokta aylık maliyetin (${item.totalCost.toLocaleString('tr-TR')} TL) biraz yüksek olması.`,
    distance: `Kampüse mesafesi (${item.distanceKm} km) daha yakın seçeneklere göre biraz daha uzak.`,
    transit: `Toplu taşıma bağlantısı (${item.transitScore}/10) merkezi alternatiflere göre daha sınırlı.`,
    comfort: `Konfor puanı (${item.comfortScore}/10) daha sade seviyede.`,
    neighborhood: `Çevre olanakları (${item.neighborhoodScore}/10) biraz daha sakin.`,
    buildingAge: `Bina yaşı (${item.buildingAge} yıl) yeni yapılara göre biraz daha yüksek.`
  };
  return map[weakest.key] || '';
}

function buildExplanation(item, weights) {
  const rankedCriteria = CRITERIA.map((c) => {
    const maxPossible = weights[c.key] * 100;
    const ratio = maxPossible > 0 ? item.contributions[c.key] / maxPossible : 0;
    return {
      key: c.key,
      label: c.shortLabel,
      contribution: item.contributions[c.key],
      ratio
    };
  });

  const byContribution = [...rankedCriteria].sort((a, b) => b.contribution - a.contribution);
  const weakest = [...rankedCriteria].sort((a, b) => a.ratio - b.ratio)[0];

  const topTwoCriteria = byContribution.slice(0, 2);
  const topTwo = topTwoCriteria.map((c) => c.label);
  const highlights = topTwoCriteria.map((c) => buildNaturalHighlight(c.key, item));
  const tradeoff = buildNaturalTradeoff(weakest, item);

  const summary = `Öne çıkanlar: ${highlights.join(' ve ')}. ${tradeoff}`;

  return {
    strongest: topTwo,
    weakest: weakest.label,
    weakestKey: weakest.key,
    weakestRatio: Number(weakest.ratio.toFixed(4)),
    highlights,
    tradeoff,
    topContributions: topTwoCriteria.map((c) => ({
      key: c.key,
      label: c.label,
      contribution: c.contribution,
      matchPercent: Math.round(c.ratio * 100)
    })),
    summary
  };
}
