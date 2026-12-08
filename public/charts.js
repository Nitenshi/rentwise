/**
 * RentWise Saf SVG Grafik Üreticileri (Harita, Radar, Katkı Barı, Duyarlılık Çizgi Grafiği).
 */

const PALETTE = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#e11d48'];

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderCampusMapSvg(container, campus, results, hoverTarget, onSelectListing) {
  if (!campus) return;
  const w = 560;
  const h = 400;
  const cx = w / 2;
  const cy = h / 2;
  const maxKm = 15;
  const pxPerKm = 12.2;
  const latScale = 111.32;
  const lonScale = 111.32 * Math.cos((campus.lat * Math.PI) / 180);

  const rings = [3, 7, 12];
  const ringMarkup = rings
    .map((km) => {
      const r = km * pxPerKm;
      return `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#cbd5e1" stroke-dasharray="4 4" />
        <text x="${cx + 4}" y="${cy - r + 12}" font-size="10" fill="#64748b">${km} km</text>
      `;
    })
    .join('');

  const pointsMarkup = results
    .map((item) => {
      const dxKm = (item.lon - campus.lon) * lonScale;
      const dyKm = (item.lat - campus.lat) * latScale;
      const clampedX = Math.max(-maxKm, Math.min(maxKm, dxKm));
      const clampedY = Math.max(-maxKm, Math.min(maxKm, dyKm));
      const px = cx + clampedX * pxPerKm;
      const py = cy - clampedY * pxPerKm;

      const color =
        item.topsisScore >= 0.7 ? '#059669' : item.topsisScore >= 0.5 ? '#2563eb' : '#d97706';
      const radius = item.rank <= 3 ? 8 : 6;

      return `
        <g class="map-node" data-id="${escapeHtml(item.id)}" style="cursor:pointer;">
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${radius}" fill="${color}" stroke="#fff" stroke-width="2" />
          ${
            item.rank <= 5
              ? `<text x="${(px + 9).toFixed(1)}" y="${(py + 3).toFixed(1)}" font-size="10" font-weight="700" fill="#0f172a">#${item.rank}</text>`
              : ''
          }
        </g>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">
      <line x1="${cx}" y1="10" x2="${cx}" y2="${h - 10}" stroke="#e2e8f0" />
      <line x1="10" y1="${cy}" x2="${w - 10}" y2="${cy}" stroke="#e2e8f0" />
      ${ringMarkup}
      <g>
        <circle cx="${cx}" cy="${cy}" r="10" fill="#1e3a8a" stroke="#fff" stroke-width="2.5" />
        <text x="${cx}" y="${cy - 14}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e3a8a">${escapeHtml(campus.name)}</text>
      </g>
      ${pointsMarkup}
      <g transform="translate(14, ${h - 26})">
        <circle cx="6" cy="0" r="5" fill="#059669" /><text x="15" y="4" font-size="10" fill="#334155">Skor &ge; 0.70</text>
        <circle cx="96" cy="0" r="5" fill="#2563eb" /><text x="105" y="4" font-size="10" fill="#334155">0.50–0.69</text>
        <circle cx="176" cy="0" r="5" fill="#d97706" /><text x="185" y="4" font-size="10" fill="#334155">&lt; 0.50</text>
      </g>
    </svg>
  `;

  const resultMap = new Map(results.map((r) => [r.id, r]));
  container.querySelectorAll('.map-node').forEach((node) => {
    const id = node.getAttribute('data-id');
    const item = resultMap.get(id);
    if (!item) return;

    node.addEventListener('mouseenter', () => {
      hoverTarget.innerHTML = `<strong>#${item.rank} ${escapeHtml(item.title)}</strong> (${escapeHtml(item.district)}) · Toplam: <strong>${item.totalCost.toLocaleString('tr-TR')} TL</strong> · Kampüse: <strong>${item.distanceKm} km</strong> (~${item.travelMinutes} dk) · TOPSIS: <strong>${item.topsisScore.toFixed(3)}</strong>`;
    });
    node.addEventListener('click', () => onSelectListing(item));
  });
}

export function renderRadarChartSvg(container, items, criteria) {
  if (!items || items.length === 0) {
    container.innerHTML = '<p class="helper-text">Karşılaştırılacak aday bulunamadı.</p>';
    return;
  }

  const w = 520;
  const h = 400;
  const cx = 260;
  const cy = 190;
  const maxR = 128;
  const n = criteria.length;

  // Her kriterde seçili küme içinde [0.15, 1.0] arası göreceli başarı oranı hesapla
  const extents = {};
  criteria.forEach((c) => {
    const vals = items.map((it) => getRawValue(it, c.key));
    extents[c.key] = { min: Math.min(...vals), max: Math.max(...vals) };
  });

  const gridLevels = [0.25, 0.5, 0.75, 1.0];
  const gridSvg = gridLevels
    .map((lvl) => {
      const pts = criteria
        .map((_, idx) => {
          const angle = -Math.PI / 2 + (2 * Math.PI * idx) / n;
          return `${(cx + Math.cos(angle) * maxR * lvl).toFixed(1)},${(cy + Math.sin(angle) * maxR * lvl).toFixed(1)}`;
        })
        .join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#e2e8f0" />`;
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
        <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#cbd5e1" />
        <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">${escapeHtml(c.shortLabel)}</text>
      `;
    })
    .join('');

  const polygonsSvg = items
    .map((item, idx) => {
      const color = PALETTE[idx % PALETTE.length];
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
      return `<polygon points="${pts}" fill="${color}" fill-opacity="0.16" stroke="${color}" stroke-width="2.2" />`;
    })
    .join('');

  const legendSvg = items
    .map((item, idx) => {
      const color = PALETTE[idx % PALETTE.length];
      const y = 352 + idx * 16;
      return `
        <rect x="20" y="${y - 9}" width="10" height="10" rx="2" fill="${color}" />
        <text x="36" y="${y}" font-size="11" fill="#0f172a">#${item.rank} ${escapeHtml(item.title)} (${item.topsisScore.toFixed(3)})</text>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">
      ${gridSvg}
      ${axesSvg}
      ${polygonsSvg}
      ${legendSvg}
    </svg>
  `;
}

export function renderContributionsBarSvg(container, topResults, criteria) {
  if (!topResults || topResults.length === 0) {
    container.innerHTML = '<p class="helper-text">Gösterilecek sonuç yok.</p>';
    return;
  }

  const rows = topResults.slice(0, 5);
  const w = 960;
  const rowH = 44;
  const h = rows.length * rowH + 56;
  const leftPad = 260;
  const barMaxW = 640;
  const colors = ['#1e3a8a', '#059669', '#0284c7', '#7c3aed', '#d97706', '#64748b'];

  const barsSvg = rows
    .map((item, rIdx) => {
      const y = 18 + rIdx * rowH;
      let cursorX = leftPad;
      const segs = criteria
        .map((c, cIdx) => {
          const val = item.contributions[c.key] || 0;
          const segW = (val / 100) * barMaxW;
          const x = cursorX;
          cursorX += segW;
          return `<rect x="${x.toFixed(1)}" y="${y}" width="${Math.max(0, segW).toFixed(1)}" height="22" fill="${colors[cIdx % colors.length]}"><title>${escapeHtml(c.shortLabel)}: ${val.toFixed(1)} puan</title></rect>`;
        })
        .join('');

      const total = criteria.reduce((s, c) => s + (item.contributions[c.key] || 0), 0);
      return `
        <text x="10" y="${y + 15}" font-size="12" font-weight="600" fill="#0f172a">#${item.rank} ${escapeHtml(item.title.slice(0, 32))}</text>
        ${segs}
        <text x="${(cursorX + 8).toFixed(1)}" y="${y + 15}" font-size="11" font-weight="700" fill="#334155">${total.toFixed(1)}</text>
      `;
    })
    .join('');

  const legendSvg = criteria
    .map((c, idx) => {
      const x = leftPad + idx * 105;
      const y = h - 14;
      return `
        <rect x="${x}" y="${y - 9}" width="10" height="10" rx="2" fill="${colors[idx % colors.length]}" />
        <text x="${x + 14}" y="${y}" font-size="11" fill="#334155">${escapeHtml(c.shortLabel)}</text>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">
      ${barsSvg}
      ${legendSvg}
    </svg>
  `;
}

export function renderSensitivitySvg(container, data) {
  if (!data || !data.trackedListings || data.trackedListings.length === 0) {
    container.innerHTML = '<p class="helper-text">Duyarlılık analizi için yeterli aday yok.</p>';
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
        <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#64748b">${v.toFixed(2)}</text>
      `;
    })
    .join('');

  const xTicks = data.weightsTested
    .map((wt) => {
      const x = xOf(wt);
      return `<text x="${x.toFixed(1)}" y="${padT + plotH + 18}" text-anchor="middle" font-size="10" fill="#64748b">%${Math.round(wt * 100)}</text>`;
    })
    .join('');

  const reversalLines = data.rankReversals
    .map((rev) => {
      const x = xOf(rev.atWeight);
      return `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="#dc2626" stroke-dasharray="4 3" stroke-width="1.4" />`;
    })
    .join('');

  const linesSvg = data.trackedListings
    .map((listing, idx) => {
      const color = PALETTE[idx % PALETTE.length];
      const d = listing.points
        .map((p, pIdx) => `${pIdx === 0 ? 'M' : 'L'} ${xOf(p.weight).toFixed(1)} ${yOf(p.score).toFixed(1)}`)
        .join(' ');
      const dots = listing.points
        .map(
          (p) =>
            `<circle cx="${xOf(p.weight).toFixed(1)}" cy="${yOf(p.score).toFixed(1)}" r="3.5" fill="${color}"><title>${escapeHtml(listing.title)} | Ağırlık: %${Math.round(p.weight * 100)} | Skor: ${p.score.toFixed(3)} (#${p.rank})</title></circle>`
        )
        .join('');
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" />${dots}`;
    })
    .join('');

  const legendSvg = data.trackedListings
    .map((l, idx) => {
      const color = PALETTE[idx % PALETTE.length];
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = padL + col * 420;
      const y = h - 42 + row * 18;
      return `
        <rect x="${x}" y="${y - 9}" width="10" height="10" rx="2" fill="${color}" />
        <text x="${x + 15}" y="${y}" font-size="11" fill="#0f172a">${escapeHtml(l.title)} (${escapeHtml(l.district)})</text>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;">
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
