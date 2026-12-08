/**
 * RentWise uçtan uca karar motoru:
 * Kısıt Filtreleme -> Haversine Zenginleştirme -> AHP Tutarlılık/Ağırlık -> TOPSIS & WSM.
 * @module core/engine
 */

import { buildMatrixFromUpper, computeAhp } from './ahp.js';
import { estimateTravelMinutes, haversineKm } from './haversine.js';
import { evaluateTopsis, evaluateWsm, normalizeWeights, spearmanCorrelation } from './topsis.js';

/**
 * İlanlara seçilen kampüse göre mesafe, tahmini ulaşım süresi ve toplam maliyet ekler.
 * @param {object[]} listings
 * @param {object} campus
 * @returns {object[]}
 */
export function enrichWithCampusMetrics(listings, campus) {
  return listings.map((item) => {
    const distanceKm = haversineKm(campus.lat, campus.lon, item.lat, item.lon);
    const travelMinutes = estimateTravelMinutes(distanceKm, item.transitScore);
    const totalCost = Number(item.rent) + Number(item.dues || 0);
    return {
      ...item,
      distanceKm,
      travelMinutes,
      totalCost
    };
  });
}

/**
 * Sert kullanıcı kısıtlarını uygular (bütçe, maksimum mesafe, konut tipi, maksimum bina yaşı).
 * @param {object[]} enrichedListings
 * @param {object} filters
 * @returns {object[]}
 */
export function applyHardFilters(enrichedListings, filters = {}) {
  const maxBudget = filters.maxBudget != null ? Number(filters.maxBudget) : Infinity;
  const maxDistanceKm = filters.maxDistanceKm != null ? Number(filters.maxDistanceKm) : Infinity;
  const maxBuildingAge = filters.maxBuildingAge != null ? Number(filters.maxBuildingAge) : Infinity;
  const allowedTypes =
    Array.isArray(filters.types) && filters.types.length > 0 ? new Set(filters.types) : null;

  return enrichedListings.filter((item) => {
    if (item.totalCost > maxBudget) return false;
    if (item.distanceKm > maxDistanceKm) return false;
    if (item.buildingAge > maxBuildingAge) return false;
    if (allowedTypes && !allowedTypes.has(item.type)) return false;
    return true;
  });
}

/**
 * Tam değerlendirme akışını çalıştırır.
 * @param {object} params
 * @param {object[]} params.listings
 * @param {object} params.campus
 * @param {Record<string, number>|number[]} [params.weights]
 * @param {number[]} [params.ahpUpper]
 * @param {object} [params.filters]
 */
export function evaluateListings({ listings, campus, weights, ahpUpper, filters = {} }) {
  if (!campus) throw new Error('Geçerli bir kampüs seçilmelidir.');

  let ahpResult = null;
  let activeWeights;

  if (Array.isArray(ahpUpper) && ahpUpper.length === 15) {
    const matrix = buildMatrixFromUpper(ahpUpper, 6);
    ahpResult = computeAhp(matrix);
    activeWeights = normalizeWeights(ahpResult.weights);
  } else {
    activeWeights = normalizeWeights(weights);
  }

  const enriched = enrichWithCampusMetrics(listings, campus);
  const filtered = applyHardFilters(enriched, filters);

  const topsis = evaluateTopsis(filtered, activeWeights);
  const wsmList = evaluateWsm(filtered, activeWeights);
  const wsmMap = new Map(wsmList.map((w) => [w.id, w]));

  const results = topsis.results.map((r) => {
    const wsmEntry = wsmMap.get(r.id);
    return {
      ...r,
      wsmScore: wsmEntry?.wsmScore ?? r.topsisScore,
      wsmRank: wsmEntry?.wsmRank ?? r.rank
    };
  });

  const spearmanRho = spearmanCorrelation(
    results.map((r) => r.id),
    wsmList.map((w) => w.id)
  );

  const avgCost =
    results.length > 0
      ? Math.round(results.reduce((s, r) => s + r.totalCost, 0) / results.length)
      : 0;
  const avgDistance =
    results.length > 0
      ? Number((results.reduce((s, r) => s + r.distanceKm, 0) / results.length).toFixed(2))
      : 0;

  return {
    campus,
    totalCatalogCount: listings.length,
    matchedCount: results.length,
    weights: activeWeights,
    ahp: ahpResult,
    idealBest: topsis.idealBest,
    idealWorst: topsis.idealWorst,
    spearmanRho,
    summary: {
      avgCost,
      avgDistance,
      topListing: results[0] || null
    },
    results
  };
}
