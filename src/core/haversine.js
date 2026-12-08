/**
 * Coğrafi mesafe (Haversine) ve tahmini yolculuk süresi hesaplamaları.
 * @module core/haversine
 */

const EARTH_RADIUS_KM = 6371;

const toRadians = (deg) => (deg * Math.PI) / 180;

/**
 * İki WGS84 koordinatı arasındaki büyük daire mesafesini kilometre cinsinden hesaplar.
 * @param {number} lat1
 * @param {number} lon1
 * @param {number} lat2
 * @param {number} lon2
 * @returns {number} 2 ondalık basamağa yuvarlanmış mesafe (km)
 */
export function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

/**
 * Mesafe ve toplu taşıma erişim puanına göre tahmini kapıdan kampüse ulaşım süresini hesaplar.
 * @param {number} distanceKm
 * @param {number} transitScore 1-10 arası ulaşım puanı
 * @returns {number} Tahmini süre (dakika)
 */
export function estimateTravelMinutes(distanceKm, transitScore = 7) {
  if (distanceKm <= 1.2) {
    // Yürüme mesafesi (~4.5 km/saat)
    return Math.max(4, Math.round((distanceKm / 4.5) * 60));
  }
  // Şehir içi etkili hız ulaşım puanına göre 14 - 28 km/saat arasında değişir
  const effectiveSpeedKmh = 14 + Math.max(1, Math.min(10, transitScore)) * 1.4;
  const accessOverheadMin = Math.max(4, 14 - transitScore);
  return Math.round((distanceKm / effectiveSpeedKmh) * 60 + accessOverheadMin);
}
