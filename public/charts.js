/**
 * RentWise Grafik Üreticileri (OpenStreetMap + Koyu/Açık Tema & TR/EN Duyarlı SVG).
 */

import { getCriterionLabel } from './i18n.js';

const PALETTE = ['#2d6a4f', '#c85a32', '#2b5b84', '#b07d2b', '#7a4e6d'];
const PALETTE_DARK = ['#52b788', '#df7249', '#6fa3cf', '#d49b3b', '#b87ba8'];

function getChartTheme() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  return isDark
    ? {
        bg: '#282520',
        border: '#3a352e',
        grid: '#3a352e',
        axis: '#544e44',
        text: '#f2efe9',
        muted: '#aba498',
        river: '#4f7a94',
        palette: PALETTE_DARK
      }
    : {
        bg: '#faf8f4',
        border: '#e6e1d6',
        grid: '#e6e1d6',
        axis: '#d9d2c3',
        text: '#1b1b18',
        muted: '#625f57',
        river: '#9ecae1',
        palette: PALETTE
      };
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

let leafletMap = null;
let leafletLayerGroup = null;

export function renderInteractiveMap(container, badgeEl, campus, results, hoverTarget, onSelectListing, lang = 'tr') {
  if (!campus || !container) return;

  const isEn = lang === 'en';
  const offlineLabel = isEn ? 'Offline Schematic Map (Plan B)' : 'Çevrimdışı Şematik Harita (B Planı)';
  const onlineLabel = isEn ? 'Live OpenStreetMap' : 'Canlı OpenStreetMap Haritası';

  if (typeof window.L === 'undefined') {
    if (leafletMap) {
      leafletMap.remove();
      leafletMap = null;
      leafletLayerGroup = null;
    }
    if (badgeEl) badgeEl.textContent = offlineLabel;
    renderCampusMapSvg(container, campus, results, hoverTarget, onSelectListing, lang);
    return;
  }

  const L = window.L;
  if (!leafletMap) {
    container.innerHTML = '';
    leafletMap = L.map(container, { zoomControl: true }).setView([campus.lat, campus.lon], 13);

    let tileErrors = 0;
    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    });

    tileLayer.on('tileerror', () => {
      tileErrors++;
      if (tileErrors >= 4 && leafletMap) {
        leafletMap.remove();
        leafletMap = null;
        leafletLayerGroup = null;
        if (badgeEl) badgeEl.textContent = offlineLabel;
        renderCampusMapSvg(container, campus, results, hoverTarget, onSelectListing, lang);
      }
    });

    tileLayer.addTo(leafletMap);
    leafletLayerGroup = L.layerGroup().addTo(leafletMap);
  }

  if (badgeEl) badgeEl.textContent = onlineLabel;
  leafletLayerGroup.clearLayers();

  [2000, 4000, 7000].forEach((meters) => {
    L.circle([campus.lat, campus.lon], {
      radius: meters,
      color: '#625f57',
      weight: 1,
      dashArray: '5 5',
      fill: false
    }).addTo(leafletLayerGroup);
  });

  const campusIcon = L.divIcon({
    className: '',
    html: `<div class="rw-campus-pin">${escapeHtml(campus.name)}</div>`,
    iconSize: [0, 0],
    iconAnchor: [70, 14]
  });
  L.marker([campus.lat, campus.lon], { icon: campusIcon, zIndexOffset: 500 })
    .addTo(leafletLayerGroup)
    .bindPopup(`<strong>${escapeHtml(campus.name)}</strong><br/>${escapeHtml(campus.description || '')}`);

  const bounds = [[campus.lat, campus.lon]];

  results.forEach((item) => {
    bounds.push([item.lat, item.lon]);
    const color =
      item.topsisScore >= 0.7 ? '#2d6a4f' : item.topsisScore >= 0.5 ? '#2b5b84' : '#b07d2b';
    const size = item.rank <= 5 ? 26 : 18;
    const label = item.rank <= 5 ? `#${item.rank}` : '';

    const markerIcon = L.divIcon({
      className: '',
      html: `<div class="rw-pin" style="width:${size}px;height:${size}px;background:${color};">${label}</div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });

    const marker = L.marker([item.lat, item.lon], {
      icon: markerIcon,
      zIndexOffset: item.rank <= 3 ? 300 : 100
    }).addTo(leafletLayerGroup);

    const pickWord = isEn ? `#${item.rank} Pick` : `${item.rank}. Öneri`;
    const matchWord = isEn ? 'Match' : 'Uyum';
    const toCamp = isEn ? 'To campus:' : 'Kampüse:';
    const minWord = isEn ? 'min' : 'dk';
    const detailBtnWord = isEn ? 'View Mathematical Details' : 'Matematiksel Detayı Gör';

    marker.on('mouseover', () => {
      hoverTarget.innerHTML = `<strong>${pickWord} — ${escapeHtml(item.title)}</strong> (${escapeHtml(item.district)}) · <strong>${item.totalCost.toLocaleString(isEn ? 'en-US' : 'tr-TR')} TL</strong> · ${toCamp} <strong>${item.distanceKm} km</strong> (~${item.travelMinutes} ${minWord}) · ${matchWord}: <strong>%${Math.round(item.topsisScore * 100)}</strong>`;
    });

    const popupHtml = `
      <div>
        <strong>${pickWord} · ${escapeHtml(item.title)}</strong><br/>
        <span>${escapeHtml(item.district)} · <strong>${item.totalCost.toLocaleString(isEn ? 'en-US' : 'tr-TR')} TL/${isEn ? 'mo' : 'ay'}</strong></span><br/>
        <span>${item.distanceKm} km (~${item.travelMinutes} ${minWord}) · ${matchWord}: <strong>${Math.round(item.topsisScore * 100)}%</strong></span><br/>
        <button type="button" class="popup-detail-btn" data-listing-id="${escapeHtml(item.id)}">${detailBtnWord}</button>
      </div>
    `;
    marker.bindPopup(popupHtml);
    marker.on('popupopen', () => {
      const btn = document.querySelector(`.popup-detail-btn[data-listing-id="${item.id}"]`);
      if (btn) btn.addEventListener('click', () => onSelectListing(item));
    });
  });

  setTimeout(() => {
    if (!leafletMap) return;
    leafletMap.invalidateSize();
    if (bounds.length > 1) {
      leafletMap.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    } else {
      leafletMap.setView([campus.lat, campus.lon], 13);
    }
  }, 80);
}

export function renderCampusMapSvg(container, campus, results, hoverTarget, onSelectListing, lang = 'tr') {
  if (!campus) return;
  const theme = getChartTheme();
  const isEn = lang === 'en';
  const w = 560;
  const h = 400;
  const cx = w / 2;
  const cy = h / 2;
  const maxKm = 9;
  const pxPerKm = 20;
  const latScale = 111.32;
  const lonScale = 111.32 * Math.cos((campus.lat * Math.PI) / 180);

  const toXY = (lat, lon) => {
    const dxKm = Math.max(-maxKm, Math.min(maxKm, (lon - campus.lon) * lonScale));
    const dyKm = Math.max(-maxKm, Math.min(maxKm, (lat - campus.lat) * latScale));
    return { x: cx + dxKm * pxPerKm, y: cy - dyKm * pxPerKm };
  };

  const porsukPoints = [
    [39.756, 30.445],
    [39.766, 30.485],
    [39.776, 30.515],
    [39.779, 30.545],
    [39.781, 30.575]
  ]
    .map(([la, lo]) => {
      const p = toXY(la, lo);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const landmarks = [
    { name: 'Espark / Bağlar', lat: 39.7825, lon: 30.511 },
    { name: 'Odunpazarı', lat: 39.7635, lon: 30.525 },
    { name: 'Büyükdere', lat: 39.7555, lon: 30.485 },
    { name: 'Batıkent', lat: 39.7875, lon: 30.465 },
    { name: 'Muttalip', lat: 39.8215, lon: 30.535 }
  ]
    .map((lm) => {
      const p = toXY(lm.lat, lm.lon);
      return `<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" font-size="10" font-style="italic" fill="${theme.muted}" text-anchor="middle">${lm.name}</text>`;
    })
    .join('');

  const ringMarkup = [2, 4, 7]
    .map((km) => {
      const r = km * pxPerKm;
      return `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.axis}" stroke-dasharray="4 4" />
        <text x="${cx + 4}" y="${cy - r + 12}" font-size="10" fill="${theme.muted}">${km} km</text>
      `;
    })
    .join('');

  const pointsMarkup = results
    .map((item) => {
      const p = toXY(item.lat, item.lon);
      const color =
        item.topsisScore >= 0.7 ? theme.palette[0] : item.topsisScore >= 0.5 ? theme.palette[2] : theme.palette[3];
      const radius = item.rank <= 3 ? 8 : 6;

      return `
        <g class="map-node" data-id="${escapeHtml(item.id)}" style="cursor:pointer;">
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${radius}" fill="${color}" stroke="${theme.bg}" stroke-width="2" />
          ${
            item.rank <= 5
              ? `<text x="${(p.x + 9).toFixed(1)}" y="${(p.y + 3).toFixed(1)}" font-size="10" font-weight="700" fill="${theme.text}">#${item.rank}</text>`
              : ''
          }
        </g>
      `;
    })
    .join('');

  const l1 = isEn ? '70%+ Match' : '%70+ Uyum';
  const l2 = isEn ? '50–69% Match' : '%50–69 Uyum';
  const l3 = isEn ? '< 50%' : '%50 Altı';

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="background:${theme.bg};border-radius:10px;">
      <polyline points="${porsukPoints}" fill="none" stroke="${theme.river}" stroke-width="5" stroke-linecap="round" opacity="0.65" />
      ${landmarks}
      ${ringMarkup}
      <g>
        <circle cx="${cx}" cy="${cy}" r="10" fill="${theme.palette[1]}" stroke="${theme.bg}" stroke-width="2.5" />
        <text x="${cx}" y="${cy - 14}" text-anchor="middle" font-size="11" font-weight="700" fill="${theme.text}">${escapeHtml(campus.name)}</text>
      </g>
      ${pointsMarkup}
      <g transform="translate(14, ${h - 24})">
        <circle cx="6" cy="0" r="5" fill="${theme.palette[0]}" /><text x="15" y="4" font-size="10" fill="${theme.text}">${l1}</text>
        <circle cx="96" cy="0" r="5" fill="${theme.palette[2]}" /><text x="105" y="4" font-size="10" fill="${theme.text}">${l2}</text>
        <circle cx="192" cy="0" r="5" fill="${theme.palette[3]}" /><text x="201" y="4" font-size="10" fill="${theme.text}">${l3}</text>
      </g>
    </svg>
  `;

  const resultMap = new Map(results.map((r) => [r.id, r]));
  container.querySelectorAll('.map-node').forEach((node) => {
    const id = node.getAttribute('data-id');
    const item = resultMap.get(id);
    if (!item) return;

    const pickWord = isEn ? `#${item.rank} Pick` : `${item.rank}. Öneri`;
    const minWord = isEn ? 'min' : 'dk';
    node.addEventListener('mouseenter', () => {
      hoverTarget.innerHTML = `<strong>${pickWord} — ${escapeHtml(item.title)}</strong> (${escapeHtml(item.district)}) · <strong>${item.totalCost.toLocaleString(isEn ? 'en-US' : 'tr-TR')} TL</strong> · <strong>${item.distanceKm} km</strong> (~${item.travelMinutes} ${minWord}) · <strong>${Math.round(item.topsisScore * 100)}%</strong>`;
    });
    node.addEventListener('click', () => onSelectListing(item));
  });
}

export function renderRadarChartSvg(container, items, criteria, lang = 'tr') {
  const theme = getChartTheme();
  const isEn = lang === 'en';
  if (!items || items.length === 0) {
    container.innerHTML = `<p class="muted-note">${isEn ? 'No listings to compare.' : 'Karşılaştırılacak aday bulunamadı.'}</p>`;
    return;
  }

  const w = 520;
  const h = 400;
  const cx = 260;
  const cy = 186;
  const maxR = 124;
  const n = criteria.length;

  const extents = {};
  criteria.forEach((c) => {
    const vals = items.map((it) => getRawValue(it, c.key));
    extents[c.key] = { min: Math.min(...vals), max: Math.max(...vals) };
  });

  const gridSvg = [0.25, 0.5, 0.75, 1.0]
    .map((lvl) => {
      const pts = criteria
        .map((_, idx) => {
          const angle = -Math.PI / 2 + (2 * Math.PI * idx) / n;
          return `${(cx + Math.cos(angle) * maxR * lvl).toFixed(1)},${(cy + Math.sin(angle) * maxR * lvl).toFixed(1)}`;
        })
        .join(' ');
      return `<polygon points="${pts}" fill="none" stroke="${theme.grid}" />`;
    })
    .join('');

  const axesSvg = criteria
    .map((c, idx) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * idx) / n;
      const x2 = cx + Math.cos(angle) * maxR;
      const y2 = cy + Math.sin(angle) * maxR;
      const lx = cx + Math.cos(angle) * (maxR + 22);
      const ly = cy + Math.sin(angle) * (maxR + 18);
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${theme.axis}" />
        <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="${theme.text}">${escapeHtml(getCriterionLabel(lang, c.key, 'short'))}</text>
      `;
    })
    .join('');

  const polygonsSvg = items
    .map((item, idx) => {
      const color = theme.palette[idx % theme.palette.length];
      const pts = criteria
        .map((c, cIdx) => {
          const val = getRawValue(item, c.key);
          const { min, max } = extents[c.key];
          let norm = 0.8;
          if (max - min > 1e-9) {
            norm = c.direction === 'min' ? (max - val) / (max - min) : (val - min) / (max - min);
            norm = 0.25 + norm * 0.75;
          }
          const angle = -Math.PI / 2 + (2 * Math.PI * cIdx) / n;
          const r = maxR * norm;
          return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
        })
        .join(' ');
      return `<polygon points="${pts}" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="2.2" />`;
    })
    .join('');

  const legendSvg = items
    .map((item, idx) => {
      const color = theme.palette[idx % theme.palette.length];
      const y = 350 + idx * 17;
      const pick = isEn ? `#${item.rank} Pick` : `${item.rank}. Öneri`;
      const match = isEn ? `${Math.round(item.topsisScore * 100)}% Match` : `%${Math.round(item.topsisScore * 100)} Uyum`;
      return `
        <rect x="20" y="${y - 9}" width="10" height="10" rx="2" fill="${color}" />
        <text x="36" y="${y}" font-size="11" fill="${theme.text}">${pick}: ${escapeHtml(item.title)} (${match})</text>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="background:${theme.bg};border-radius:10px;border:1px solid ${theme.border};">
      ${gridSvg}
      ${axesSvg}
      ${polygonsSvg}
      ${legendSvg}
    </svg>
  `;
}

export function renderContributionsBarSvg(container, topResults, criteria, lang = 'tr') {
  const theme = getChartTheme();
  const isEn = lang === 'en';
  if (!topResults || topResults.length === 0) {
    container.innerHTML = `<p class="muted-note">${isEn ? 'No results to display.' : 'Gösterilecek sonuç yok.'}</p>`;
    return;
  }

  const rows = topResults.slice(0, 5);
  const w = 640;
  const rowH = 52;
  const h = rows.length * rowH + 54;
  const leftPad = 18;
  const barMaxW = 560;
  const colors = [...theme.palette, theme.muted];

  const barsSvg = rows
    .map((item, rIdx) => {
      const baseY = 14 + rIdx * rowH;
      let cursorX = leftPad;
      const segs = criteria
        .map((c, cIdx) => {
          const val = item.contributions[c.key] || 0;
          const segW = (val / 100) * barMaxW;
          const x = cursorX;
          cursorX += segW;
          const lbl = getCriterionLabel(lang, c.key, 'short');
          return `<rect x="${x.toFixed(1)}" y="${baseY + 18}" width="${Math.max(0, segW).toFixed(1)}" height="18" fill="${colors[cIdx % colors.length]}"><title>${escapeHtml(lbl)}: ${val.toFixed(1)} ${isEn ? 'pts' : 'puan'}</title></rect>`;
        })
        .join('');

      const total = criteria.reduce((s, c) => s + (item.contributions[c.key] || 0), 0);
      const pick = isEn ? `#${item.rank} Pick` : `${item.rank}. Öneri`;
      return `
        <text x="${leftPad}" y="${baseY + 12}" font-size="11.5" font-weight="600" fill="${theme.text}">${pick} · ${escapeHtml(item.title.slice(0, 42))}</text>
        ${segs}
        <text x="${(cursorX + 8).toFixed(1)}" y="${baseY + 31}" font-size="11" font-weight="700" fill="${theme.muted}">${total.toFixed(1)}</text>
      `;
    })
    .join('');

  const legendSvg = criteria
    .map((c, idx) => {
      const x = leftPad + idx * 100;
      const y = h - 14;
      return `
        <rect x="${x}" y="${y - 9}" width="10" height="10" rx="2" fill="${colors[idx % colors.length]}" />
        <text x="${x + 14}" y="${y}" font-size="11" fill="${theme.text}">${escapeHtml(getCriterionLabel(lang, c.key, 'short'))}</text>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="background:${theme.bg};border-radius:10px;border:1px solid ${theme.border};">
      ${barsSvg}
      ${legendSvg}
    </svg>
  `;
}

export function renderSensitivitySvg(container, data, lang = 'tr') {
  const theme = getChartTheme();
  const isEn = lang === 'en';
  if (!data || !data.trackedListings || data.trackedListings.length === 0) {
    container.innerHTML = `<p class="muted-note">${isEn ? 'Not enough candidates for sensitivity analysis.' : 'Duyarlılık analizi için yeterli aday yok.'}</p>`;
    return;
  }

  const w = 920;
  const h = 360;
  const padL = 55;
  const padR = 24;
  const padT = 24;
  const padB = 82;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const minW = data.weightsTested[0];
  const maxW = data.weightsTested[data.weightsTested.length - 1];
  const xOf = (wt) => padL + ((wt - minW) / Math.max(0.0001, maxW - minW)) * plotW;
  const yOf = (score) => padT + (1 - score) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1.0]
    .map((v) => {
      const y = yOf(v);
      return `
        <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="${theme.grid}" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="${theme.muted}">${v.toFixed(2)}</text>
      `;
    })
    .join('');

  const xTicks = data.weightsTested
    .map((wt) => {
      const x = xOf(wt);
      return `<text x="${x.toFixed(1)}" y="${padT + plotH + 18}" text-anchor="middle" font-size="10" fill="${theme.muted}">${Math.round(wt * 100)}%</text>`;
    })
    .join('');

  const reversalLines = data.rankReversals
    .map((rev) => {
      const x = xOf(rev.atWeight);
      return `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="#d9534f" stroke-dasharray="4 3" stroke-width="1.4" />`;
    })
    .join('');

  const linesSvg = data.trackedListings
    .map((listing, idx) => {
      const color = theme.palette[idx % theme.palette.length];
      const d = listing.points
        .map((p, pIdx) => `${pIdx === 0 ? 'M' : 'L'} ${xOf(p.weight).toFixed(1)} ${yOf(p.score).toFixed(1)}`)
        .join(' ');
      const dots = listing.points
        .map(
          (p) =>
            `<circle cx="${xOf(p.weight).toFixed(1)}" cy="${yOf(p.score).toFixed(1)}" r="3.5" fill="${color}"><title>${escapeHtml(listing.title)} | ${isEn ? 'Weight' : 'Ağırlık'}: ${Math.round(p.weight * 100)}% | ${isEn ? 'Score' : 'Skor'}: ${p.score.toFixed(3)} (#${p.rank})</title></circle>`
        )
        .join('');
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" />${dots}`;
    })
    .join('');

  const legendSvg = data.trackedListings
    .map((l, idx) => {
      const color = theme.palette[idx % theme.palette.length];
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = padL + col * 420;
      const y = h - 42 + row * 18;
      return `
        <rect x="${x}" y="${y - 9}" width="10" height="10" rx="2" fill="${color}" />
        <text x="${x + 15}" y="${y}" font-size="11" fill="${theme.text}">${escapeHtml(l.title)} (${escapeHtml(l.district)})</text>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="background:${theme.bg};border-radius:10px;border:1px solid ${theme.border};">
      ${yTicks}
      ${xTicks}
      ${reversalLines}
      ${linesSvg}
      ${legendSvg}
    </svg>
  `;
}

function getRawValue(item, key) {
  if (key === 'cost') return item.totalCost;
  if (key === 'distance') return item.distanceKm;
  if (key === 'transit') return item.transitScore;
  if (key === 'comfort') return item.comfortScore;
  if (key === 'neighborhood') return item.neighborhoodScore;
  return item.buildingAge;
}
