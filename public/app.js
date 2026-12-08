import {
  renderCampusMapSvg,
  renderContributionsBarSvg,
  renderRadarChartSvg,
  renderSensitivitySvg
} from './charts.js';

const SAATY_OPTIONS = [
  { value: 9, label: '9 (Soldaki mutlak üstün)' },
  { value: 7, label: '7 (Soldaki çok güçlü)' },
  { value: 5, label: '5 (Soldaki güçlü)' },
  { value: 3, label: '3 (Soldaki orta üstün)' },
  { value: 2, label: '2 (Soldaki hafif üstün)' },
  { value: 1, label: '1 (Eşit önemde)' },
  { value: 0.5, label: '1/2 (Sağdaki hafif üstün)' },
  { value: 0.333333, label: '1/3 (Sağdaki orta üstün)' },
  { value: 0.2, label: '1/5 (Sağdaki güçlü)' },
  { value: 0.142857, label: '1/7 (Sağdaki çok güçlü)' },
  { value: 0.111111, label: '1/9 (Sağdaki mutlak üstün)' }
];

const DISTRICT_COORDS = [
  { name: 'Esenler (Davutpaşa)', lat: 41.0285, lon: 28.887 },
  { name: 'Güngören (Merter)', lat: 41.0155, lon: 28.878 },
  { name: 'Bahçelievler', lat: 41.0025, lon: 28.861 },
  { name: 'Bakırköy', lat: 40.991, lon: 28.874 },
  { name: 'Zeytinburnu', lat: 41.011, lon: 28.916 },
  { name: 'Fatih (Beyazıt/Çapa)', lat: 41.013, lon: 28.942 },
  { name: 'Beşiktaş', lat: 41.049, lon: 29.002 },
  { name: 'Şişli (Mecidiyeköy)', lat: 41.064, lon: 28.994 },
  { name: 'Kağıthane', lat: 41.088, lon: 28.985 },
  { name: 'Sarıyer (Maslak)', lat: 41.111, lon: 29.025 },
  { name: 'Kadıköy', lat: 40.992, lon: 29.031 },
  { name: 'Üsküdar', lat: 41.026, lon: 29.035 }
];

const appState = {
  criteria: [],
  campuses: [],
  presets: [],
  activeCampusId: 'ytu-davutpasa',
  activePresetId: 'dengeli',
  weightMode: 'ahp', // 'ahp' | 'sliders'
  ahpUpper: [],
  sliderWeights: { cost: 25, distance: 25, transit: 17, comfort: 15, neighborhood: 9, buildingAge: 9 },
  filters: {
    maxBudget: 22000,
    maxDistanceKm: 15,
    maxBuildingAge: 30,
    types: ['ev', 'yurt', 'oda']
  },
  selectedCompareIds: [],
  lastEvaluation: null,
  lastValidation: null
};

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Sunucu hatası');
  return data;
}

function initTabs() {
  const buttons = document.querySelectorAll('.tab-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = btn.dataset.tab;
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.tab-panel').forEach((p) => {
        p.classList.toggle('active', p.id === `tab-${target}`);
      });

      if (target === 'map') renderMapAndRadar();
      if (target === 'sensitivity') await loadSensitivity();
      if (target === 'validation' && !appState.lastValidation) await loadValidationReport();
    });
  });
}

function populateStaticSelectors() {
  const campusSelect = document.getElementById('campusSelect');
  campusSelect.innerHTML = appState.campuses
    .map((c) => `<option value="${c.id}">${c.name} (${c.district})</option>`)
    .join('');
  campusSelect.value = appState.activeCampusId;
  updateCampusDescription();

  campusSelect.addEventListener('change', async (e) => {
    appState.activeCampusId = e.target.value;
    updateCampusDescription();
    await runEvaluate();
  });

  const presetBox = document.getElementById('presetButtons');
  presetBox.innerHTML = appState.presets
    .map(
      (p) => `
      <button type="button" class="preset-btn ${p.id === appState.activePresetId ? 'active' : ''}" data-preset="${p.id}">
        <strong>${p.name}</strong>
        <span>${p.subtitle}</span>
      </button>
    `
    )
    .join('');

  presetBox.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const preset = appState.presets.find((p) => p.id === btn.dataset.preset);
      if (!preset) return;
      appState.activePresetId = preset.id;
      appState.ahpUpper = [...preset.ahpUpper];
      appState.weightMode = 'ahp';
      syncWeightModeUI();
      renderAhpPairs();
      presetBox.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', b === btn));
      await runEvaluate();
    });
  });

  // Duyarlılık kriter seçimi
  const sensSelect = document.getElementById('sensitivityCriterionSelect');
  sensSelect.innerHTML = appState.criteria
    .map((c) => `<option value="${c.key}">${c.label}</option>`)
    .join('');
  sensSelect.addEventListener('change', loadSensitivity);

  // Yeni ilan semt seçimi
  const distSelect = document.getElementById('districtPresetSelect');
  distSelect.innerHTML = DISTRICT_COORDS.map(
    (d, i) => `<option value="${i}">${d.name}</option>`
  ).join('');
  distSelect.addEventListener('change', () => {
    const d = DISTRICT_COORDS[Number(distSelect.value)];
    document.getElementById('newLatInput').value = d.lat;
    document.getElementById('newLonInput').value = d.lon;
  });
}

function updateCampusDescription() {
  const c = appState.campuses.find((x) => x.id === appState.activeCampusId);
  document.getElementById('campusDescription').textContent = c?.description || '';
}

function renderWeightSliders() {
  const container = document.getElementById('weightSliders');
  container.innerHTML = appState.criteria
    .map(
      (c) => `
      <div class="slider-row">
        <div class="filter-head">
          <label for="slider-${c.key}">${c.label}</label>
          <strong id="slider-val-${c.key}">${appState.sliderWeights[c.key]}</strong>
        </div>
        <input id="slider-${c.key}" type="range" min="1" max="50" value="${appState.sliderWeights[c.key]}" data-key="${c.key}" />
      </div>
    `
    )
    .join('');

  container.querySelectorAll('input[type="range"]').forEach((input) => {
    input.addEventListener('input', async (e) => {
      const k = e.target.dataset.key;
      appState.sliderWeights[k] = Number(e.target.value);
      document.getElementById(`slider-val-${k}`).textContent = e.target.value;
      await runEvaluate();
    });
  });
}

function renderAhpPairs() {
  const list = document.getElementById('ahpPairsList');
  const rows = [];
  let idx = 0;

  for (let i = 0; i < appState.criteria.length; i++) {
    for (let j = i + 1; j < appState.criteria.length; j++) {
      const pairIdx = idx++;
      const currentVal = appState.ahpUpper[pairIdx];
      const closest = SAATY_OPTIONS.reduce((best, opt) =>
        Math.abs(Math.log(opt.value) - Math.log(currentVal)) <
        Math.abs(Math.log(best.value) - Math.log(currentVal))
          ? opt
          : best
      );

      rows.push(`
        <div class="ahp-pair-row">
          <span><strong>${appState.criteria[i].shortLabel}</strong> vs <strong>${appState.criteria[j].shortLabel}</strong></span>
          <select data-pair="${pairIdx}">
            ${SAATY_OPTIONS.map(
              (o) =>
                `<option value="${o.value}" ${o.value === closest.value ? 'selected' : ''}>${o.label}</option>`
            ).join('')}
          </select>
        </div>
      `);
    }
  }

  list.innerHTML = rows.join('');
  list.querySelectorAll('select').forEach((sel) => {
    sel.addEventListener('change', async (e) => {
      const pIdx = Number(e.target.dataset.pair);
      appState.ahpUpper[pIdx] = Number(e.target.value);
      await runEvaluate();
    });
  });
}

function syncWeightModeUI() {
  const isAhp = appState.weightMode === 'ahp';
  document.getElementById('modeAhpBtn').classList.toggle('active', isAhp);
  document.getElementById('modeSlidersBtn').classList.toggle('active', !isAhp);
  document.getElementById('ahpBox').classList.toggle('hidden', !isAhp);
  document.getElementById('slidersBox').classList.toggle('hidden', isAhp);
}

function initControlListeners() {
  document.getElementById('modeAhpBtn').addEventListener('click', async () => {
    appState.weightMode = 'ahp';
    syncWeightModeUI();
    await runEvaluate();
  });

  document.getElementById('modeSlidersBtn').addEventListener('click', async () => {
    appState.weightMode = 'sliders';
    syncWeightModeUI();
    await runEvaluate();
  });

  document.getElementById('repairAhpBtn').addEventListener('click', async () => {
    const res = await apiJson('/api/ahp/repair', {
      method: 'POST',
      body: JSON.stringify({ ahpUpper: appState.ahpUpper })
    });
    appState.ahpUpper = res.upperPairs;
    renderAhpPairs();
    await runEvaluate();
  });

  const budgetInput = document.getElementById('maxBudgetInput');
  const distInput = document.getElementById('maxDistanceInput');
  const ageInput = document.getElementById('maxAgeInput');

  budgetInput.addEventListener('input', async () => {
    appState.filters.maxBudget = Number(budgetInput.value);
    document.getElementById('maxBudgetLabel').textContent = `${appState.filters.maxBudget.toLocaleString('tr-TR')} TL`;
    await runEvaluate();
  });

  distInput.addEventListener('input', async () => {
    appState.filters.maxDistanceKm = Number(distInput.value);
    document.getElementById('maxDistanceLabel').textContent = `${appState.filters.maxDistanceKm} km`;
    await runEvaluate();
  });

  ageInput.addEventListener('input', async () => {
    appState.filters.maxBuildingAge = Number(ageInput.value);
    document.getElementById('maxAgeLabel').textContent = `${appState.filters.maxBuildingAge} yıl`;
    await runEvaluate();
  });

  document.querySelectorAll('input[name="listingType"]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const checked = Array.from(document.querySelectorAll('input[name="listingType"]:checked')).map(
        (el) => el.value
      );
      appState.filters.types = checked.length > 0 ? checked : ['ev', 'yurt', 'oda'];
      await runEvaluate();
    });
  });

  // Modal kapatma
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);

  // Yeni ilan formu
  document.getElementById('addListingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('addFormMsg');
    const fd = new FormData(e.target);
    const distInfo = DISTRICT_COORDS[Number(fd.get('districtPreset'))];
    const districtName = distInfo.name.split(' ')[0];
    const features = String(fd.get('features') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const created = await apiJson('/api/listings', {
        method: 'POST',
        body: JSON.stringify({
          title: fd.get('title'),
          district: districtName,
          type: fd.get('type'),
          rent: Number(fd.get('rent')),
          dues: Number(fd.get('dues')),
          buildingAge: Number(fd.get('buildingAge')),
          transitScore: Number(fd.get('transitScore')),
          comfortScore: Number(fd.get('comfortScore')),
          neighborhoodScore: Number(fd.get('neighborhoodScore')),
          areaSqm: Number(fd.get('areaSqm')),
          lat: Number(fd.get('lat')),
          lon: Number(fd.get('lon')),
          features
        })
      });
      msgEl.style.color = '#059669';
      msgEl.textContent = `${created.listing.id} ("${created.listing.title}") havuza eklendi!`;
      await runEvaluate();
      e.target.querySelector('input[name="title"]').value = '';
    } catch (err) {
      msgEl.style.color = '#dc2626';
      msgEl.textContent = err.message;
    }
  });

  // Doğrulama butonları
  document.getElementById('refreshValidationBtn').addEventListener('click', loadValidationReport);
  document.getElementById('downloadJsonBtn').addEventListener('click', () => {
    if (!appState.lastValidation) return;
    downloadFile('rentwise-validation.json', JSON.stringify(appState.lastValidation, null, 2), 'application/json');
  });
  document.getElementById('downloadCsvBtn').addEventListener('click', () => {
    if (!appState.lastValidation) return;
    const header = 'ID,Senaryo,Kampus,Aday,CR,SpearmanRho,SureMs,Durum,Detay\n';
    const lines = appState.lastValidation.scenarios
      .map((s) =>
        [
          s.id,
          `"${s.name}"`,
          `"${s.campusName}"`,
          s.matchedCount,
          s.cr ?? '',
          s.spearmanRho ?? '',
          s.durationMs,
          s.passed ? 'OK' : 'FAIL',
          `"${s.details}"`
        ].join(',')
      )
      .join('\n');
    downloadFile('rentwise-validation.csv', header + lines, 'text/csv;charset=utf-8');
  });
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function runEvaluate() {
  const payload = {
    campusId: appState.activeCampusId,
    filters: appState.filters
  };

  if (appState.weightMode === 'ahp') {
    payload.ahpUpper = appState.ahpUpper;
  } else {
    payload.weights = appState.sliderWeights;
  }

  const data = await apiJson('/api/evaluate', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  appState.lastEvaluation = data;
  renderEvaluation(data);

  if (document.getElementById('tab-map').classList.contains('active')) {
    renderMapAndRadar();
  }
}

function renderEvaluation(data) {
  // AHP durum kartı
  const headerChip = document.getElementById('headerCrChip');
  const ahpCard = document.getElementById('ahpStatusCard');
  const repairBtn = document.getElementById('repairAhpBtn');

  if (data.ahp) {
    document.getElementById('ahpLambda').textContent = data.ahp.lambdaMax;
    document.getElementById('ahpCi').textContent = data.ahp.ci;
    document.getElementById('ahpCr').textContent = data.ahp.cr;

    if (data.ahp.isConsistent) {
      headerChip.textContent = `AHP Tutarlı · CR = ${data.ahp.cr}`;
      headerChip.className = 'chip chip-ok';
      ahpCard.classList.remove('inconsistent');
      repairBtn.classList.add('hidden');
      document.getElementById('ahpStatusMsg').textContent =
        'Tutarlılık oranı CR < 0.10 eşiğinin altında — ağırlıklar güvenle kullanılabilir.';
    } else {
      const p = data.ahp.mostInconsistentPair;
      const pairTxt = p
        ? `En çelişkili ikili: ${appState.criteria[p.i].shortLabel} vs ${appState.criteria[p.j].shortLabel}.`
        : '';
      headerChip.textContent = `AHP Tutarsız · CR = ${data.ahp.cr}`;
      headerChip.className = 'chip chip-warn';
      ahpCard.classList.add('inconsistent');
      repairBtn.classList.remove('hidden');
      document.getElementById('ahpStatusMsg').textContent =
        `Dikkat: CR = ${data.ahp.cr} (>= 0.10). ${pairTxt} Tek tıkla tutarlı hale getirebilirsiniz.`;
    }
  } else {
    headerChip.textContent = 'Hızlı Ağırlık Modu';
    headerChip.className = 'chip chip-info';
  }

  // KPI kartları
  document.getElementById('kpiMatched').textContent = `${data.matchedCount} ilan`;
  document.getElementById('kpiTotalCatalog').textContent = `${data.totalCatalogCount} anonim ilan içinden`;

  const top = data.summary.topListing;
  document.getElementById('kpiTopScore').textContent = top ? `${(top.topsisScore * 100).toFixed(1)} / 100` : '—';
  document.getElementById('kpiTopTitle').textContent = top ? `${top.title} (${top.district})` : 'Kısıtları genişletin';
  document.getElementById('kpiAvgCostDist').textContent =
    data.matchedCount > 0
      ? `${data.summary.avgCost.toLocaleString('tr-TR')} TL · ${data.summary.avgDistance} km`
      : '—';
  document.getElementById('kpiSpearman').textContent =
    data.matchedCount >= 2 ? data.spearmanRho.toFixed(3) : 'N/A';

  // Aktif ağırlık rozetleri
  document.getElementById('activeWeightsBar').innerHTML = appState.criteria
    .map(
      (c) =>
        `<span class="weight-pill">${c.shortLabel}: %${(data.weights[c.key] * 100).toFixed(1)}</span>`
    )
    .join('');

  // Sonuç kartları
  const listEl = document.getElementById('resultsList');
  if (data.results.length === 0) {
    listEl.innerHTML = `
      <div class="panel">
        <h3>Kriterlere uygun ilan bulunamadı</h3>
        <p class="helper-text">Maksimum bütçe, mesafe veya bina yaşı kısıtlarını biraz gevşeterek aday havuzunu genişletebilirsiniz.</p>
      </div>
    `;
    return;
  }

  const typeLabel = { ev: 'Ev / Daire', yurt: 'Öğrenci Yurdu', oda: 'Paylaşımlı Oda' };

  listEl.innerHTML = data.results
    .map((item) => {
      const checked = appState.selectedCompareIds.includes(item.id) ? 'checked' : '';
      return `
      <article class="listing-card ${item.rank <= 3 ? 'top-rank' : ''}">
        <div class="listing-top">
          <div class="rank-title-wrap">
            <div class="rank-badge rank-${item.rank}">#${item.rank}</div>
            <div>
              <h3 class="listing-title">${item.title}</h3>
              <div class="listing-meta">${item.id} · ${item.district} · ${typeLabel[item.type] || item.type} · ${item.areaSqm} m² · WSM Sırası: #${item.wsmRank}</div>
            </div>
          </div>
          <div class="score-pill">
            <strong>${(item.topsisScore * 100).toFixed(1)}</strong>
            <span>TOPSIS C*=${item.topsisScore.toFixed(3)}</span>
          </div>
        </div>

        <div class="listing-stats">
          <div><span>Aylık Toplam</span><strong>${item.totalCost.toLocaleString('tr-TR')} TL</strong></div>
          <div><span>Kampüse Mesafe</span><strong>${item.distanceKm} km (~${item.travelMinutes} dk)</strong></div>
          <div><span>Ulaşım Puanı</span><strong>${item.transitScore} / 10</strong></div>
          <div><span>Konfor / Çevre</span><strong>${item.comfortScore} / ${item.neighborhoodScore}</strong></div>
          <div><span>Bina Yaşı</span><strong>${item.buildingAge} yıl</strong></div>
        </div>

        <div class="listing-explain">
          <strong>Neden Bu Sırada?</strong> ${item.explanation.summary}
        </div>

        <div class="listing-footer">
          <div class="feature-tags">
            ${item.features.map((f) => `<span class="tag">${f}</span>`).join('')}
          </div>
          <div class="card-actions">
            <label class="compare-label">
              <input type="checkbox" class="compare-cb" data-id="${item.id}" ${checked} />
              Karşılaştır
            </label>
            <button type="button" class="btn btn-secondary btn-sm detail-btn" data-id="${item.id}">TOPSIS Matris Detayı</button>
          </div>
        </div>
      </article>
    `;
    })
    .join('');

  listEl.querySelectorAll('.compare-cb').forEach((cb) => {
    cb.addEventListener('change', (e) => {
      const id = e.target.dataset.id;
      if (e.target.checked) {
        if (appState.selectedCompareIds.length >= 3) appState.selectedCompareIds.shift();
        appState.selectedCompareIds.push(id);
      } else {
        appState.selectedCompareIds = appState.selectedCompareIds.filter((x) => x !== id);
      }
      document.getElementById('compareSelectionInfo').textContent =
        appState.selectedCompareIds.length > 0
          ? `Seçili (${appState.selectedCompareIds.length}/3): ${appState.selectedCompareIds.join(', ')}`
          : 'Karşılaştırma için 2–3 ilan seçebilirsiniz';
    });
  });

  listEl.querySelectorAll('.detail-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = data.results.find((r) => r.id === btn.dataset.id);
      if (item) openDetailModal(item);
    });
  });
}

function openDetailModal(item) {
  document.getElementById('modalTitle').textContent = `#${item.rank} ${item.title} — TOPSIS Matematiksel Dökümü`;
  const rows = appState.criteria
    .map(
      (c) => `
      <tr>
        <td>${c.label} (${c.direction === 'min' ? 'Min' : 'Max'})</td>
        <td>${item.weightedValues[c.key]}</td>
        <td>${appState.lastEvaluation.idealBest[c.key]}</td>
        <td>${appState.lastEvaluation.idealWorst[c.key]}</td>
        <td><strong>${item.contributions[c.key].toFixed(2)} puan</strong></td>
      </tr>
    `
    )
    .join('');

  document.getElementById('modalBody').innerHTML = `
    <p class="helper-text">
      Pozitif İdeale Uzaklık <strong>S+ = ${item.sPlus}</strong> · Negatif İdeale Uzaklık <strong>S- = ${item.sMinus}</strong> · Göreceli Yakınlık <strong>C* = S- / (S+ + S-) = ${item.topsisScore}</strong>
    </p>
    <div class="table-wrap mt-16">
      <table class="data-table">
        <thead>
          <tr><th>Kriter</th><th>Ağırlıklı Değer (v<sub>ij</sub>)</th><th>İdeal A+</th><th>Negatif A-</th><th>Katkı</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
  document.getElementById('detailModal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('detailModal').classList.add('hidden');
}

function renderMapAndRadar() {
  if (!appState.lastEvaluation) return;
  const { campus, results } = appState.lastEvaluation;

  renderCampusMapSvg(
    document.getElementById('svgMapContainer'),
    campus,
    results,
    document.getElementById('mapHoverCard'),
    openDetailModal
  );

  const selected = results.filter((r) => appState.selectedCompareIds.includes(r.id));
  const radarItems = selected.length >= 2 ? selected : results.slice(0, 3);
  document.getElementById('radarSubtitle').textContent =
    selected.length >= 2
      ? `Seçtiğiniz ${radarItems.length} ilanın karşılaştırması`
      : 'İlk 3 sıradaki ilanın karşılaştırması (listeden 2–3 ilan seçerek özelleştirebilirsiniz)';

  renderRadarChartSvg(document.getElementById('svgRadarContainer'), radarItems, appState.criteria);
  renderContributionsBarSvg(
    document.getElementById('svgContributionsContainer'),
    results,
    appState.criteria
  );
}

async function loadSensitivity() {
  const criterionKey = document.getElementById('sensitivityCriterionSelect').value || 'cost';
  const payload = {
    campusId: appState.activeCampusId,
    criterionKey,
    filters: appState.filters
  };
  if (appState.weightMode === 'ahp') payload.ahpUpper = appState.ahpUpper;
  else payload.weights = appState.sliderWeights;

  const data = await apiJson('/api/sensitivity', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  document.getElementById('sensBaseWeight').textContent = `%${(data.baseWeight * 100).toFixed(1)}`;
  document.getElementById('sensReversalThreshold').textContent =
    data.firstReversalWeight != null ? `%${Math.round(data.firstReversalWeight * 100)} ağırlığında` : 'Sıra değişimi yok';
  document.getElementById('sensReversalCount').textContent = `${data.rankReversals.length} geçiş`;

  renderSensitivitySvg(document.getElementById('svgSensitivityContainer'), data);

  const tableBox = document.getElementById('sensitivityTableBox');
  if (data.rankReversals.length === 0) {
    tableBox.innerHTML = '<p class="helper-text">Bu kriter %5–%60 aralığında değişirken ilk 5 sırası kararlı kalmıştır.</p>';
  } else {
    tableBox.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Kriter Ağırlığı</th><th>Yeni Lider (#1)</th><th>İlk 5 Sıralama</th></tr></thead>
          <tbody>
            ${data.rankReversals
              .map(
                (r) =>
                  `<tr><td><strong>%${Math.round(r.atWeight * 100)}</strong></td><td>${r.newLeaderTitle}</td><td>${r.topOrder.join(' → ')}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }
}

async function loadValidationReport() {
  const report = await apiJson('/api/validation-report');
  appState.lastValidation = report;

  const s = report.summary;
  document.getElementById('validationKpis').innerHTML = `
    <div class="kpi-card"><span class="kpi-label">Senaryo Başarısı</span><strong class="kpi-value accent-emerald">${s.passedScenarios}/${s.totalScenarios} (%${s.passRatePercent})</strong></div>
    <div class="kpi-card"><span class="kpi-label">AHP Tutarlılık Yakalama</span><strong class="kpi-value accent-indigo">%${s.ahpConsistencyAccuracyPercent}</strong></div>
    <div class="kpi-card"><span class="kpi-label">Sert Kısıt İhlali</span><strong class="kpi-value">${s.hardConstraintViolations}</strong></div>
    <div class="kpi-card"><span class="kpi-label">Ort. Spearman &rho; / Süre</span><strong class="kpi-value">${s.avgSpearmanRho} · ${s.avgDurationMs} ms</strong></div>
  `;

  document.querySelector('#validationTable tbody').innerHTML = report.scenarios
    .map(
      (scn) => `
      <tr>
        <td><strong>${scn.id}</strong></td>
        <td>${scn.name}</td>
        <td>${scn.campusName}</td>
        <td>${scn.matchedCount}</td>
        <td>${scn.cr ?? '—'}</td>
        <td>${scn.spearmanRho ?? '—'}</td>
        <td>${scn.durationMs} ms</td>
        <td><span class="${scn.passed ? 'badge-ok' : 'badge-fail'}">${scn.passed ? 'GEÇTİ' : 'KALDI'}</span></td>
        <td>${scn.details}</td>
      </tr>
    `
    )
    .join('');
}

async function init() {
  initTabs();
  const boot = await apiJson('/api/bootstrap');
  appState.criteria = boot.criteria;
  appState.campuses = boot.campuses;
  appState.presets = boot.presets;
  appState.ahpUpper = [...boot.presets[0].ahpUpper];

  populateStaticSelectors();
  renderWeightSliders();
  renderAhpPairs();
  syncWeightModeUI();
  initControlListeners();
  await runEvaluate();
}

init();
