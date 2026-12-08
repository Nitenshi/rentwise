/**
 * RentWise Sıfır Bağımlılıklı HTTP Sunucusu ve REST API.
 * @module server
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildMatrixFromUpper, computeAhp, repairMatrix } from './core/ahp.js';
import { CRITERIA } from './core/criteria.js';
import { applyHardFilters, enrichWithCampusMetrics, evaluateListings } from './core/engine.js';
import { runSensitivityAnalysis } from './core/sensitivity.js';
import { normalizeWeights } from './core/topsis.js';
import { runValidationSuite } from './cli/validate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const PORT = Number(process.env.PORT || 3000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
}

const state = {
  campuses: loadJson('campuses.json'),
  listings: loadJson('listings.json'),
  presets: loadJson('presets.json')
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('İstek gövdesi çok büyük.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Geçersiz JSON gövdesi.'));
      }
    });
    req.on('error', reject);
  });
}

function resolveWeightsAndAhp(body) {
  if (Array.isArray(body.ahpUpper) && body.ahpUpper.length === 15) {
    const matrix = buildMatrixFromUpper(body.ahpUpper, 6);
    const ahp = computeAhp(matrix);
    return { ahpUpper: body.ahpUpper, weights: normalizeWeights(ahp.weights) };
  }
  return { ahpUpper: null, weights: normalizeWeights(body.weights) };
}

function validateNewListing(body) {
  const title = String(body.title || '').trim();
  const district = String(body.district || '').trim();
  const type = String(body.type || '').trim();
  const lat = Number(body.lat);
  const lon = Number(body.lon);
  const rent = Number(body.rent);
  const dues = Number(body.dues ?? 0);
  const transitScore = Number(body.transitScore);
  const comfortScore = Number(body.comfortScore);
  const neighborhoodScore = Number(body.neighborhoodScore);
  const buildingAge = Number(body.buildingAge);
  const areaSqm = Number(body.areaSqm ?? 45);

  if (title.length < 4 || title.length > 90) throw new Error('İlan başlığı 4-90 karakter olmalıdır.');
  if (!district) throw new Error('Semt/ilçe seçilmelidir.');
  if (!['ev', 'yurt', 'oda'].includes(type)) throw new Error('Tür ev, yurt veya oda olmalıdır.');
  if (!Number.isFinite(lat) || lat < 40.7 || lat > 41.4) throw new Error('Geçersiz enlem değeri.');
  if (!Number.isFinite(lon) || lon < 28.5 || lon > 29.5) throw new Error('Geçersiz boylam değeri.');
  if (!Number.isFinite(rent) || rent < 2000 || rent > 100000) throw new Error('Kira 2.000-100.000 TL aralığında olmalıdır.');
  if (!Number.isFinite(dues) || dues < 0 || dues > 20000) throw new Error('Aidat 0-20.000 TL aralığında olmalıdır.');
  if (!Number.isFinite(buildingAge) || buildingAge < 0 || buildingAge > 80) throw new Error('Bina yaşı 0-80 arasında olmalıdır.');

  const clamp10 = (v) => Math.max(1, Math.min(10, Math.round(v)));
  const features = Array.isArray(body.features)
    ? body.features.map((f) => String(f).trim()).filter(Boolean).slice(0, 5)
    : [];

  const nextNum = state.listings.length + 1;
  const id = `RW-${String(nextNum).padStart(2, '0')}`;

  return {
    id,
    title,
    district,
    type,
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    rent: Math.round(rent),
    dues: Math.round(dues),
    transitScore: clamp10(transitScore || 7),
    comfortScore: clamp10(comfortScore || 7),
    areaSqm: Math.max(10, Math.min(250, Math.round(areaSqm || 45))),
    neighborhoodScore: clamp10(neighborhoodScore || 7),
    buildingAge: Math.round(buildingAge),
    features: features.length > 0 ? features : ['Canlı Demo İlanı', 'Anonim Veri']
  };
}

function serveStatic(reqPath, res) {
  const cleanPath = reqPath === '/' ? '/index.html' : reqPath;
  const normalized = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, normalized);

  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 - Sayfa bulunamadı');
    return;
  }

  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/bootstrap') {
      return sendJson(res, 200, {
        criteria: CRITERIA,
        campuses: state.campuses,
        presets: state.presets,
        listings: state.listings
      });
    }

    if (req.method === 'POST' && pathname === '/api/evaluate') {
      const body = await readRequestBody(req);
      const campus = state.campuses.find((c) => c.id === body.campusId) || state.campuses[0];
      const { ahpUpper, weights } = resolveWeightsAndAhp(body);
      const result = evaluateListings({
        listings: state.listings,
        campus,
        weights,
        ahpUpper,
        filters: body.filters || {}
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && pathname === '/api/ahp/repair') {
      const body = await readRequestBody(req);
      const matrix = buildMatrixFromUpper(body.ahpUpper, 6);
      const repaired = repairMatrix(matrix);
      return sendJson(res, 200, repaired);
    }

    if (req.method === 'POST' && pathname === '/api/sensitivity') {
      const body = await readRequestBody(req);
      const campus = state.campuses.find((c) => c.id === body.campusId) || state.campuses[0];
      const { weights } = resolveWeightsAndAhp(body);
      const enriched = enrichWithCampusMetrics(state.listings, campus);
      const filtered = applyHardFilters(enriched, body.filters || {});
      const analysis = runSensitivityAnalysis(
        filtered,
        weights,
        body.criterionKey || 'cost',
        { steps: 12, minWeight: 0.05, maxWeight: 0.6, trackTopN: 5 }
      );
      return sendJson(res, 200, analysis);
    }

    if (req.method === 'POST' && pathname === '/api/listings') {
      const body = await readRequestBody(req);
      const created = validateNewListing(body);
      state.listings.push(created);
      return sendJson(res, 201, { listing: created, totalCount: state.listings.length });
    }

    if (req.method === 'GET' && pathname === '/api/validation-report') {
      const report = runValidationSuite();
      return sendJson(res, 200, report);
    }

    if (req.method === 'GET') {
      return serveStatic(pathname, res);
    }

    sendJson(res, 405, { error: 'Desteklenmeyen HTTP metodu.' });
  } catch (err) {
    sendJson(res, 400, { error: err.message || 'İşlem sırasında hata oluştu.' });
  }
});

server.listen(PORT, () => {
  console.log(`RentWise sunucusu http://localhost:${PORT} adresinde çalışıyor.`);
});
