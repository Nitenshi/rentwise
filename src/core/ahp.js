/**
 * Analitik Hiyerarşi Süreci (AHP) — Saaty ikili karşılaştırma matrisi,
 * özvektör/güç yöntemi, tutarlılık oranı (CR) ve otomatik onarım mekanizması.
 * @module core/ahp
 */

/** Saaty Rastgele Tutarlılık İndeksi (Random Index, n = 1..10) */
export const RI_TABLE = {
  1: 0.0,
  2: 0.0,
  3: 0.58,
  4: 0.9,
  5: 1.12,
  6: 1.24,
  7: 1.32,
  8: 1.41,
  9: 1.45,
  10: 1.49
};

/** Geçerli Saaty ayrık ölçek değerleri (1/9 .. 9) */
export const SAATY_VALUES = [
  1 / 9, 1 / 8, 1 / 7, 1 / 6, 1 / 5, 1 / 4, 1 / 3, 1 / 2,
  1, 2, 3, 4, 5, 6, 7, 8, 9
];

const CONSISTENCY_THRESHOLD = 0.1;

/**
 * Üst üçgen dizi (n*(n-1)/2 eleman) üzerinden tam n×n karşılıklı AHP matrisi üretir.
 * @param {number[]} upperPairs
 * @param {number} [n=6]
 * @returns {number[][]}
 */
export function buildMatrixFromUpper(upperPairs, n = 6) {
  const expectedLen = (n * (n - 1)) / 2;
  if (!Array.isArray(upperPairs) || upperPairs.length !== expectedLen) {
    throw new Error(`Üst üçgen dizi ${expectedLen} elemanlı olmalıdır (gelen: ${upperPairs?.length}).`);
  }

  const matrix = Array.from({ length: n }, () => Array(n).fill(1));
  let idx = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const raw = Number(upperPairs[idx++]);
      if (!Number.isFinite(raw) || raw <= 0) {
        throw new Error(`Geçersiz Saaty değeri: (${i}, ${j}) -> ${raw}`);
      }
      matrix[i][j] = raw;
      matrix[j][i] = 1 / raw;
    }
  }
  return matrix;
}

/**
 * n×n AHP matrisinden üst üçgen değerleri çıkartır.
 * @param {number[][]} matrix
 * @returns {number[]}
 */
export function extractUpperFromMatrix(matrix) {
  const n = matrix.length;
  const upper = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      upper.push(Number(matrix[i][j].toFixed(6)));
    }
  }
  return upper;
}

/**
 * Güç yöntemi (Power Iteration) ile baskın sağ özvektör ve lambdaMax hesaplar.
 * @param {number[][]} matrix
 * @returns {{ weights: number[], lambdaMax: number, ci: number, cr: number, isConsistent: boolean, mostInconsistentPair: object|null }}
 */
export function computeAhp(matrix) {
  const n = matrix.length;
  if (n === 0) throw new Error('AHP matrisi boş olamaz.');

  // Başlangıç vektörü: satır geometrik ortalaması (zaten özvektöre çok yakın başlar)
  let vector = matrix.map((row) => {
    const prod = row.reduce((acc, v) => acc * v, 1);
    return Math.pow(prod, 1 / n);
  });
  let sum = vector.reduce((a, b) => a + b, 0);
  vector = vector.map((v) => v / sum);

  // Güç yöntemi iterasyonu
  for (let iter = 0; iter < 60; iter++) {
    const next = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        next[i] += matrix[i][j] * vector[j];
      }
    }
    const nextSum = next.reduce((a, b) => a + b, 0);
    const normalized = next.map((v) => v / nextSum);
    const maxDiff = normalized.reduce((m, v, idx) => Math.max(m, Math.abs(v - vector[idx])), 0);
    vector = normalized;
    if (maxDiff < 1e-10) break;
  }

  // Aw / w ortalaması ile lambdaMax
  const aw = matrix.map((row) => row.reduce((acc, val, j) => acc + val * vector[j], 0));
  const lambdaMax = aw.reduce((acc, val, i) => acc + val / vector[i], 0) / n;

  const ci = n > 1 ? Math.max(0, (lambdaMax - n) / (n - 1)) : 0;
  const ri = RI_TABLE[n] ?? 1.49;
  const cr = ri > 0 ? ci / ri : 0;
  const isConsistent = cr < CONSISTENCY_THRESHOLD;

  const mostInconsistentPair = !isConsistent ? findMostInconsistentPair(matrix, vector) : null;

  return {
    weights: vector.map((w) => Number(w.toFixed(6))),
    lambdaMax: Number(lambdaMax.toFixed(4)),
    ci: Number(ci.toFixed(4)),
    cr: Number(cr.toFixed(4)),
    isConsistent,
    mostInconsistentPair
  };
}

/**
 * Matriste ağırlık oranından (w_i / w_j) en çok sapan ikili karşılaştırma hücresini bulur.
 * @param {number[][]} matrix
 * @param {number[]} weights
 * @returns {{ i: number, j: number, currentValue: number, suggestedValue: number, logError: number }}
 */
export function findMostInconsistentPair(matrix, weights) {
  const n = matrix.length;
  let worst = null;

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const idealRatio = weights[i] / weights[j];
      const logError = Math.abs(Math.log(matrix[i][j]) - Math.log(idealRatio));
      if (!worst || logError > worst.logError) {
        worst = {
          i,
          j,
          currentValue: Number(matrix[i][j].toFixed(4)),
          suggestedValue: nearestSaatyValue(idealRatio),
          logError: Number(logError.toFixed(4))
        };
      }
    }
  }
  return worst;
}

/**
 * Verilen pozitif oranı en yakın geçerli Saaty ölçeği değerine eşler.
 * @param {number} ratio
 * @returns {number}
 */
export function nearestSaatyValue(ratio) {
  const clamped = Math.max(1 / 9, Math.min(9, ratio));
  let best = 1;
  let bestDist = Infinity;
  for (const val of SAATY_VALUES) {
    const dist = Math.abs(Math.log(clamped) - Math.log(val));
    if (dist < bestDist) {
      bestDist = dist;
      best = val;
    }
  }
  return best;
}

/**
 * Tutarsız (CR >= 0.10) bir AHP matrisini ağırlık öncelik sırasını koruyarak
 * CR < 0.10 seviyesine onarır.
 * @param {number[][]} matrix
 * @returns {{ repairedMatrix: number[][], upperPairs: number[], ahp: ReturnType<typeof computeAhp> }}
 */
export function repairMatrix(matrix) {
  const { weights } = computeAhp(matrix);
  const n = matrix.length;
  const repaired = Array.from({ length: n }, () => Array(n).fill(1));

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const snapped = nearestSaatyValue(weights[i] / weights[j]);
      repaired[i][j] = snapped;
      repaired[j][i] = 1 / snapped;
    }
  }

  return {
    repairedMatrix: repaired,
    upperPairs: extractUpperFromMatrix(repaired),
    ahp: computeAhp(repaired)
  };
}
