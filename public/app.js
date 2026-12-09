import {
  renderContributionsBarSvg,
  renderInteractiveMap,
  renderRadarChartSvg,
  renderSensitivitySvg
} from './charts.js';
import {
  PRESET_LABELS,
  buildLocalizedExplanation,
  getCriterionLabel,
  getSaatyOptions,
  t
} from './i18n.js';

const DISTRICT_COORDS = [
  { name: 'Büyükdere (ESOGÜ Meşelik)', lat: 39.7565, lon: 30.487 },
  { name: 'Göztepe', lat: 39.7588, lon: 30.4935 },
  { name: 'Vişnelik', lat: 39.7642, lon: 30.5025 },
  { name: 'Eskibağlar (Espark)', lat: 39.7825, lon: 30.5112 },
  { name: 'Yenibağlar (Anadolu Üni)', lat: 39.7875, lon: 30.5045 },
  { name: 'Batıkent', lat: 39.7865, lon: 30.4615 },
  { name: 'Çamlıca', lat: 39.7765, lon: 30.4712 },
  { name: 'Şirintepe', lat: 39.8025, lon: 30.4845 },
  { name: 'Kırmızıtoprak', lat: 39.7695, lon: 30.5085 },
  { name: 'Hoşnudiye (Adalar)', lat: 39.7785, lon: 30.5175 },
  { name: 'Odunpazarı (Bademlik)', lat: 39.7648, lon: 30.5238 },
  { name: 'Deliklitaş (Çarşı)', lat: 39.7722, lon: 30.5262 },
  { name: 'Gökmeydan', lat: 39.7685, lon: 30.5425 },
  { name: 'Muttalip (ESTÜ İki Eylül)', lat: 39.8215, lon: 30.538 }
];

const appState = {
  lang: localStorage.getItem('rentwise_lang') || 'tr',
  theme: localStorage.getItem('rentwise_theme') || 'light',
  criteria: [],
  campuses: [],
  presets: [],
  activeTab: 'decision',
  activeSubtab: 'ahp',
  activeCampusId: 'esogu-meselik',
  activePresetId: 'dengeli',
  weightMode: 'ahp',
  ahpUpper: [],
  sliderWeights: { cost: 25, distance: 25, transit: 17, comfort: 15, neighborhood: 9, buildingAge: 9 },
  filters: {
    maxBudget: 18000,
    maxDistanceKm: 10,
    maxBuildingAge: 30,
    types: ['ev', 'yurt', 'oda']
  },
  selectedCompareIds: [],
  lastEvaluation: null,
  lastSensitivity: null,
  lastValidation: null
};

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Server error');
  return data;
}

function applyTheme(theme) {
  appState.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = appState.theme;
  localStorage.setItem('rentwise_theme', appState.theme);

  const isDark = appState.theme === 'dark';
  document.getElementById('themeIconMoon').classList.toggle('hidden', isDark);
  document.getElementById('themeIconSun').classList.toggle('hidden', !isDark);
  document.getElementById('themeToggleBtn').title = t(
    appState.lang,
    isDark ? 'themeLightTitle' : 'themeDarkTitle'
  );

  if (appState.activeTab === 'map') renderMapAndCompare();
  if (appState.activeTab === 'analysis' && appState.activeSubtab === 'sensitivity' && appState.lastSensitivity) {
    renderSensitivitySvg(document.getElementById('svgSensitivityContainer'), appState.lastSensitivity, appState.lang);
  }
}

function applyStaticTranslations() {
  const lang = appState.lang;
  document.documentElement.lang = lang;
  document.title = t(lang, 'pageTitle');

  document.getElementById('langTrBtn').classList.toggle('active', lang === 'tr');
  document.getElementById('langEnBtn').classList.toggle('active', lang === 'en');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(lang, el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(lang, el.dataset.i18nHtml);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(lang, el.dataset.i18nPlaceholder);
  });

  document.getElementById('maxAgeLabel').textContent = `${appState.filters.maxBuildingAge} ${t(lang, 'unitYear')}`;
  document.getElementById('themeToggleBtn').title = t(
    lang,
    appState.theme === 'dark' ? 'themeLightTitle' : 'themeDarkTitle'
  );
}

async function applyLanguage(lang) {
  appState.lang = lang === 'en' ? 'en' : 'tr';
  localStorage.setItem('rentwise_lang', appState.lang);
  applyStaticTranslations();

  renderPresetButtons();
  renderSensitivitySelector();
  renderWeightSliders();
  renderAhpPairs();

  if (appState.lastEvaluation) {
    renderEvaluation(appState.lastEvaluation);
    renderAnalysisPanelData(appState.lastEvaluation);
  }
  if (appState.activeTab === 'map') renderMapAndCompare();
  if (appState.activeTab === 'analysis' && appState.activeSubtab === 'sensitivity') {
    await loadSensitivity();
  }
  if (appState.lastValidation) renderValidationReport(appState.lastValidation);
}

async function switchTab(targetTab) {
  appState.activeTab = targetTab;
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === targetTab);
  });
  document.getElementById('openAnalysisBtn').classList.toggle('active', targetTab === 'analysis');
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${targetTab}`);
  });

  if (targetTab === 'map') renderMapAndCompare();
  if (targetTab === 'analysis') {
    if (appState.activeSubtab === 'sensitivity') await loadSensitivity();
    if (appState.activeSubtab === 'validation' && !appState.lastValidation) await loadValidationReport();
  }
}

async function switchAnalysisSubtab(subtab) {
  appState.activeSubtab = subtab;
  document.querySelectorAll('.subtab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.subtab === subtab);
  });
  document.querySelectorAll('.subtab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `subtab-${subtab}`);
  });

  if (subtab === 'sensitivity') await loadSensitivity();
  if (subtab === 'validation' && !appState.lastValidation) await loadValidationReport();
}

function initNavigation() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('openAnalysisBtn').addEventListener('click', () => switchTab('analysis'));
  document.getElementById('backToUserViewBtn').addEventListener('click', () => switchTab('decision'));
  document.getElementById('brandHomeLink').addEventListener('click', (e) => {
    e.preventDefault();
    switchTab('decision');
  });

  document.querySelectorAll('.subtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchAnalysisSubtab(btn.dataset.subtab));
  });

  document.getElementById('langTrBtn').addEventListener('click', () => applyLanguage('tr'));
  document.getElementById('langEnBtn').addEventListener('click', () => applyLanguage('en'));
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    applyTheme(appState.theme === 'dark' ? 'light' : 'dark');
  });
}

function renderPresetButtons() {
  const presetBox = document.getElementById('presetButtons');
  const labels = PRESET_LABELS[appState.lang] || PRESET_LABELS.tr;
  presetBox.innerHTML = appState.presets
    .map((p) => {
      const label = labels[p.id] || p.name;
      const isActive = appState.weightMode === 'ahp' && p.id === appState.activePresetId;
      return `<button type="button" class="pill-btn ${isActive ? 'active' : ''}" data-preset="${p.id}" title="${escapeHtml(p.subtitle)}">${escapeHtml(label)}</button>`;
    })
    .join('');

  presetBox.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await applyPreset(btn.dataset.preset);
    });
  });
}

function renderSensitivitySelector() {
  const sensSelect = document.getElementById('sensitivityCriterionSelect');
  const current = sensSelect.value || 'cost';
  sensSelect.innerHTML = appState.criteria
    .map((c) => `<option value="${c.key}">${escapeHtml(getCriterionLabel(appState.lang, c.key, 'full'))}</option>`)
    .join('');
  sensSelect.value = current;
}

function populateStaticSelectors() {
  const campusSelect = document.getElementById('campusSelect');
  campusSelect.innerHTML = appState.campuses
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)} (${escapeHtml(c.district)})</option>`)
    .join('');
  campusSelect.value = appState.activeCampusId;
  updateCampusDescription();

  campusSelect.addEventListener('change', async (e) => {
    appState.activeCampusId = e.target.value;
    updateCampusDescription();
    await runEvaluate();
  });

  renderPresetButtons();
  renderSensitivitySelector();
  document.getElementById('sensitivityCriterionSelect').addEventListener('change', loadSensitivity);

  const distSelect = document.getElementById('districtPresetSelect');
  distSelect.innerHTML = DISTRICT_COORDS.map((d, i) => `<option value="${i}">${escapeHtml(d.name)}</option>`).join('');
  distSelect.addEventListener('change', () => {
    const d = DISTRICT_COORDS[Number(distSelect.value)];
    document.getElementById('newLatInput').value = d.lat;
    document.getElementById('newLonInput').value = d.lon;
  });
}

async function applyPreset(presetId) {
  const preset = appState.presets.find((p) => p.id === presetId);
  if (!preset) return;
  appState.activePresetId = preset.id;
  appState.ahpUpper = [...preset.ahpUpper];
  appState.weightMode = 'ahp';
  renderAhpPairs();
  renderPresetButtons();
  await runEvaluate();
  syncSlidersFromWeights(appState.lastEvaluation?.weights);
}

function syncSlidersFromWeights(weights) {
  if (!weights) return;
  appState.criteria.forEach((c) => {
    const pct = Math.max(1, Math.round((weights[c.key] || 0) * 100));
    appState.sliderWeights[c.key] = pct;
    const input = document.getElementById(`slider-${c.key}`);
    const valEl = document.getElementById(`slider-val-${c.key}`);
    if (input) input.value = pct;
    if (valEl) valEl.textContent = `%${pct}`;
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
        <div class="field-row-head">
          <label for="slider-${c.key}">${escapeHtml(getCriterionLabel(appState.lang, c.key, 'short'))}</label>
          <strong id="slider-val-${c.key}">%${appState.sliderWeights[c.key]}</strong>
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
      appState.weightMode = 'sliders';
      document.getElementById(`slider-val-${k}`).textContent = `%${e.target.value}`;
      document.querySelectorAll('#presetButtons .pill-btn').forEach((b) => b.classList.remove('active'));
      await runEvaluate();
    });
  });
}

function renderAhpPairs() {
  const list = document.getElementById('ahpPairsList');
  const options = getSaatyOptions(appState.lang);
  const rows = [];
  let idx = 0;

  for (let i = 0; i < appState.criteria.length; i++) {
    for (let j = i + 1; j < appState.criteria.length; j++) {
      const pairIdx = idx++;
      const currentVal = appState.ahpUpper[pairIdx];
      const closest = options.reduce((best, opt) =>
        Math.abs(Math.log(opt.value) - Math.log(currentVal)) <
        Math.abs(Math.log(best.value) - Math.log(currentVal))
          ? opt
          : best
      );

      rows.push(`
        <div class="ahp-pair-row">
          <span><strong>${escapeHtml(getCriterionLabel(appState.lang, appState.criteria[i].key, 'short'))}</strong> vs <strong>${escapeHtml(getCriterionLabel(appState.lang, appState.criteria[j].key, 'short'))}</strong></span>
          <select data-pair="${pairIdx}">
            ${options
              .map(
                (o) =>
                  `<option value="${o.value}" ${o.value === closest.value ? 'selected' : ''}>${escapeHtml(o.label)}</option>`
              )
              .join('')}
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
      appState.weightMode = 'ahp';
      await runEvaluate();
    });
  });
}

function syncTypeCheckboxes(types) {
  const activeSet = new Set(types);
  document.querySelectorAll('input[name="listingType"]').forEach((cb) => {
    cb.checked = activeSet.has(cb.value);
  });
}

function syncTypePills(types) {
  let activeKey = 'custom';
  if (types.length === 3) activeKey = 'all';
  else if (types.length === 1) activeKey = types[0];
  document.querySelectorAll('#typePills .pill-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.type === activeKey);
  });
}

function initControlListeners() {
  document.querySelectorAll('#typePills .pill-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const type = btn.dataset.type;
      appState.filters.types = type === 'all' ? ['ev', 'yurt', 'oda'] : [type];
      syncTypePills(appState.filters.types);
      syncTypeCheckboxes(appState.filters.types);
      await runEvaluate();
    });
  });

  const drawer = document.getElementById('fineTuneDrawer');
  const toggleBtn = document.getElementById('toggleFineTuneBtn');
  toggleBtn.addEventListener('click', () => {
    const willOpen = drawer.classList.contains('hidden');
    drawer.classList.toggle('hidden', !willOpen);
    toggleBtn.setAttribute('aria-expanded', String(willOpen));
  });

  document.getElementById('resetToPresetBtn').addEventListener('click', async () => {
    await applyPreset(appState.activePresetId || 'dengeli');
  });

  document.getElementById('inconsistentNoticeBtn').addEventListener('click', async () => {
    await switchTab('analysis');
    await switchAnalysisSubtab('ahp');
  });

  document.getElementById('loadInconsistentDemoBtn').addEventListener('click', async () => {
    appState.ahpUpper = [9, 1, 1, 1, 1, 9, 1, 1, 1, 9, 1, 1, 9, 1, 9];
    appState.weightMode = 'ahp';
    renderAhpPairs();
    await runEvaluate();
  });

  document.getElementById('repairAhpBtn').addEventListener('click', async () => {
    const res = await apiJson('/api/ahp/repair', {
      method: 'POST',
      body: JSON.stringify({ ahpUpper: appState.ahpUpper })
    });
    appState.ahpUpper = res.upperPairs;
    appState.weightMode = 'ahp';
    renderAhpPairs();
    await runEvaluate();
  });

  const budgetInput = document.getElementById('maxBudgetInput');
  const distInput = document.getElementById('maxDistanceInput');
  const ageInput = document.getElementById('maxAgeInput');

  budgetInput.addEventListener('input', async () => {
    appState.filters.maxBudget = Number(budgetInput.value);
    document.getElementById('maxBudgetLabel').textContent = `${appState.filters.maxBudget.toLocaleString(appState.lang === 'en' ? 'en-US' : 'tr-TR')} TL`;
    await runEvaluate();
  });

  distInput.addEventListener('input', async () => {
    appState.filters.maxDistanceKm = Number(distInput.value);
    document.getElementById('maxDistanceLabel').textContent = `${appState.filters.maxDistanceKm} km`;
    await runEvaluate();
  });

  ageInput.addEventListener('input', async () => {
    appState.filters.maxBuildingAge = Number(ageInput.value);
    document.getElementById('maxAgeLabel').textContent = `${appState.filters.maxBuildingAge} ${t(appState.lang, 'unitYear')}`;
    await runEvaluate();
  });

  document.querySelectorAll('input[name="listingType"]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const checked = Array.from(document.querySelectorAll('input[name="listingType"]:checked')).map(
        (el) => el.value
      );
      appState.filters.types = checked.length > 0 ? checked : ['ev', 'yurt', 'oda'];
      syncTypeCheckboxes(appState.filters.types);
      syncTypePills(appState.filters.types);
      await runEvaluate();
    });
  });

  document.getElementById('clearCompareBtn').addEventListener('click', () => {
    appState.selectedCompareIds = [];
    updateCompareBar();
    renderEvaluation(appState.lastEvaluation);
  });
  document.getElementById('goCompareBtn').addEventListener('click', () => switchTab('map'));

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('modalBackdrop').addEventListener('click', closeModal);

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.match-row')) {
      document.querySelectorAll('.math-tooltip').forEach((el) => el.classList.add('hidden'));
    }
  });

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
      msgEl.textContent = '';
      e.target.querySelector('input[name="title"]').value = '';
      await runEvaluate();
      const addedRank = appState.lastEvaluation?.results.find((r) => r.id === created.listing.id)?.rank;
      const flash = document.getElementById('liveFlashBanner');
      flash.textContent = addedRank
        ? t(appState.lang, 'flashAddedRank', {
            title: created.listing.title,
            id: created.listing.id,
            rank: addedRank
          })
        : t(appState.lang, 'flashAddedNoRank', {
            title: created.listing.title,
            id: created.listing.id
          });
      flash.classList.remove('hidden');
      await switchTab('decision');
    } catch (err) {
      msgEl.style.color = 'var(--danger)';
      msgEl.textContent = err.message;
    }
  });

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
  renderAnalysisPanelData(data);

  if (appState.activeTab === 'map') {
    renderMapAndCompare();
  }
}

function updateCompareBar() {
  const bar = document.getElementById('compareBar');
  const ids = appState.selectedCompareIds;
  if (ids.length === 0) {
    bar.classList.add('hidden');
    return;
  }
  bar.classList.remove('hidden');
  document.getElementById('compareBarCount').textContent = t(appState.lang, 'compareBarCount', {
    count: ids.length
  });
  const results = appState.lastEvaluation?.results || [];
  const names = ids
    .map((id) => results.find((r) => r.id === id)?.title || id)
    .join(' · ');
  document.getElementById('compareBarNames').textContent = names;
}

function renderEvaluation(data) {
  if (!data) return;
  const lang = appState.lang;
  const locale = lang === 'en' ? 'en-US' : 'tr-TR';

  const summaryEl = document.getElementById('resultsSummaryText');
  summaryEl.innerHTML =
    data.matchedCount > 0
      ? t(lang, 'summaryMatched', { campus: escapeHtml(data.campus.name), count: data.matchedCount })
      : t(lang, 'summaryEmpty', { campus: escapeHtml(data.campus.name) });

  const presetLabels = PRESET_LABELS[lang] || PRESET_LABELS.tr;
  const modeTag = document.getElementById('activeModeTag');
  modeTag.textContent =
    appState.weightMode === 'ahp'
      ? `${t(lang, 'priorityTagPrefix')}${presetLabels[appState.activePresetId] || t(lang, 'customAhpMode')}`
      : `${t(lang, 'priorityTagPrefix')}${t(lang, 'customFineTuneMode')}`;

  const warnBtn = document.getElementById('inconsistentNoticeBtn');
  warnBtn.classList.toggle('hidden', !(data.ahp && !data.ahp.isConsistent));

  const listEl = document.getElementById('resultsList');
  if (data.results.length === 0) {
    listEl.innerHTML = `
      <div class="card">
        <h3>${escapeHtml(t(lang, 'emptyTitle'))}</h3>
        <p class="muted-note">${escapeHtml(t(lang, 'emptyDesc'))}</p>
      </div>
    `;
    updateCompareBar();
    return;
  }

  const typeLabel = {
    ev: t(lang, 'typeEvLong'),
    yurt: t(lang, 'typeYurtLong'),
    oda: t(lang, 'typeOdaLong')
  };
  const minWord = lang === 'en' ? 'min' : 'dk';

  listEl.innerHTML = data.results
    .map((item) => {
      const isSelected = appState.selectedCompareIds.includes(item.id);
      const matchPct = Math.round(item.topsisScore * 100);
      const topContribText = (item.explanation.topContributions || [])
        .map((c) => `${getCriterionLabel(lang, c.key, 'short')}: %${c.matchPercent} ${t(lang, 'idealMatchSuffix')}`)
        .join(' · ');
      const verbalSummary = buildLocalizedExplanation(item, lang);

      return `
      <article class="listing-card ${item.rank <= 3 ? 'featured' : ''}">
        <div>
          <div class="listing-top">
            <div>
              <span class="order-badge ${item.rank <= 3 ? 'top' : ''}">${t(lang, 'orderBadge', { rank: item.rank })}</span>
              <h3 class="listing-title">${escapeHtml(item.title)}</h3>
              <div class="listing-meta">${escapeHtml(item.district)} · ${escapeHtml(typeLabel[item.type] || item.type)} · ${item.areaSqm} m²</div>
            </div>
            <div class="price-match-col">
              <div class="price-main">${item.totalCost.toLocaleString(locale)} TL<span class="price-sub">${escapeHtml(t(lang, 'duesIncluded'))}</span></div>
              <div class="match-row">
                <span class="match-badge">${t(lang, 'matchBadge', { pct: matchPct })}</span>
                <button type="button" class="tooltip-trigger" aria-label="Score details">?</button>
                <div class="math-tooltip hidden">
                  <p><strong>${escapeHtml(t(lang, 'mathBgTitle'))}</strong></p>
                  <p>${t(lang, 'mathBgDesc', { score: item.topsisScore.toFixed(3), wsmRank: item.wsmRank })}</p>
                  ${topContribText ? `<p>${escapeHtml(topContribText)}</p>` : ''}
                  <button type="button" class="tooltip-link" data-id="${escapeHtml(item.id)}">${escapeHtml(t(lang, 'openMathModalBtn'))}</button>
                </div>
              </div>
            </div>
          </div>

          <div class="life-facts mt-8">
            <span>${escapeHtml(t(lang, 'toCampus'))} <strong>${item.distanceKm} km</strong> (~${item.travelMinutes} ${minWord})</span>
            <span>${escapeHtml(t(lang, 'transitWord'))} <strong>${item.transitScore}/10</strong></span>
            <span><strong>${item.buildingAge}</strong> ${escapeHtml(t(lang, 'buildingAgeSuffix'))}</span>
          </div>

          <div class="verbal-reason mt-8">
            ${escapeHtml(verbalSummary)}
          </div>
        </div>

        <div class="listing-footer">
          <div class="feature-tags">
            ${item.features.slice(0, 3).map((f) => `<span class="tag">${escapeHtml(f)}</span>`).join('')}
          </div>
          <button type="button" class="compare-toggle ${isSelected ? 'selected' : ''}" data-id="${escapeHtml(item.id)}">
            ${escapeHtml(isSelected ? t(lang, 'compareSelected') : t(lang, 'compareSelect'))}
          </button>
        </div>
      </article>
    `;
    })
    .join('');

  listEl.querySelectorAll('.tooltip-trigger').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tip = btn.parentElement.querySelector('.math-tooltip');
      const isHidden = tip.classList.contains('hidden');
      document.querySelectorAll('.math-tooltip').forEach((el) => el.classList.add('hidden'));
      tip.classList.toggle('hidden', !isHidden);
    });
  });

  listEl.querySelectorAll('.tooltip-link').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = data.results.find((r) => r.id === btn.dataset.id);
      document.querySelectorAll('.math-tooltip').forEach((el) => el.classList.add('hidden'));
      if (item) openDetailModal(item);
    });
  });

  listEl.querySelectorAll('.compare-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      if (appState.selectedCompareIds.includes(id)) {
        appState.selectedCompareIds = appState.selectedCompareIds.filter((x) => x !== id);
      } else {
        if (appState.selectedCompareIds.length >= 3) appState.selectedCompareIds.shift();
        appState.selectedCompareIds.push(id);
      }
      updateCompareBar();
      renderEvaluation(appState.lastEvaluation);
    });
  });

  updateCompareBar();
}

function renderAnalysisPanelData(data) {
  const lang = appState.lang;
  const ahpCard = document.getElementById('ahpStatusCard');
  const repairBtn = document.getElementById('repairAhpBtn');

  if (data.ahp) {
    document.getElementById('ahpLambda').textContent = data.ahp.lambdaMax;
    document.getElementById('ahpCi').textContent = data.ahp.ci;
    document.getElementById('ahpCr').textContent = data.ahp.cr;

    if (data.ahp.isConsistent) {
      ahpCard.classList.remove('inconsistent');
      repairBtn.classList.add('hidden');
      document.getElementById('ahpStatusMsg').textContent = t(lang, 'ahpConsistentMsg');
    } else {
      const p = data.ahp.mostInconsistentPair;
      const pairTxt = p
        ? t(lang, 'ahpMostConflict', {
            a: getCriterionLabel(lang, appState.criteria[p.i].key, 'short'),
            b: getCriterionLabel(lang, appState.criteria[p.j].key, 'short')
          })
        : '';
      ahpCard.classList.add('inconsistent');
      repairBtn.classList.remove('hidden');
      document.getElementById('ahpStatusMsg').textContent = t(lang, 'ahpInconsistentMsg', {
        cr: data.ahp.cr,
        pair: pairTxt
      });
    }
  } else {
    document.getElementById('ahpLambda').textContent = '—';
    document.getElementById('ahpCi').textContent = '—';
    document.getElementById('ahpCr').textContent = t(lang, 'sliderModeBadge');
    ahpCard.classList.remove('inconsistent');
    repairBtn.classList.add('hidden');
    document.getElementById('ahpStatusMsg').textContent = t(lang, 'ahpSliderActiveMsg');
  }

  document.getElementById('activeWeightsBar').innerHTML = appState.criteria
    .map((c) => {
      const pct = Number((data.weights[c.key] * 100).toFixed(1));
      return `
        <div class="weight-bar-row">
          <span>${escapeHtml(getCriterionLabel(lang, c.key, 'short'))}</span>
          <div class="weight-track"><div class="weight-fill" style="width:${Math.min(100, pct * 1.6)}%"></div></div>
          <strong>%${pct}</strong>
        </div>
      `;
    })
    .join('');

  document.getElementById('analysisSpearman').textContent =
    data.matchedCount >= 2 ? `${data.spearmanRho.toFixed(4)}` : t(lang, 'atLeastTwo');
}

function openDetailModal(item) {
  const lang = appState.lang;
  document.getElementById('modalTitle').textContent = t(lang, 'modalTitleTpl', {
    rank: item.rank,
    title: item.title
  });
  const rows = appState.criteria
    .map(
      (c) => `
      <tr>
        <td>${escapeHtml(getCriterionLabel(lang, c.key, 'full'))} (${escapeHtml(c.direction === 'min' ? t(lang, 'dirMin') : t(lang, 'dirMax'))})</td>
        <td>${item.weightedValues[c.key]}</td>
        <td>${appState.lastEvaluation.idealBest[c.key]}</td>
        <td>${appState.lastEvaluation.idealWorst[c.key]}</td>
        <td><strong>${item.contributions[c.key].toFixed(2)} ${escapeHtml(t(lang, 'ptsUnit'))}</strong></td>
      </tr>
    `
    )
    .join('');

  document.getElementById('modalBody').innerHTML = `
    <p class="muted-note">
      ${t(lang, 'modalMetaTpl', {
        sPlus: item.sPlus,
        sMinus: item.sMinus,
        score: item.topsisScore
      })}
    </p>
    <div class="table-wrap mt-20">
      <table class="data-table">
        <thead>
          <tr>
            <th>${escapeHtml(t(lang, 'modalColCriterion'))}</th>
            <th>${t(lang, 'modalColWeighted')}</th>
            <th>${escapeHtml(t(lang, 'modalColIdealBest'))}</th>
            <th>${escapeHtml(t(lang, 'modalColIdealWorst'))}</th>
            <th>${escapeHtml(t(lang, 'modalColContrib'))}</th>
          </tr>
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

function renderSideBySideTable(items) {
  const lang = appState.lang;
  const locale = lang === 'en' ? 'en-US' : 'tr-TR';
  const container = document.getElementById('compareTableContainer');
  if (!items || items.length === 0) {
    container.innerHTML = `<p class="muted-note">${escapeHtml(t(lang, 'compareEmpty'))}</p>`;
    return;
  }

  const minCost = Math.min(...items.map((i) => i.totalCost));
  const minDist = Math.min(...items.map((i) => i.distanceKm));
  const maxTransit = Math.max(...items.map((i) => i.transitScore));
  const maxComfort = Math.max(...items.map((i) => i.comfortScore));
  const minAge = Math.min(...items.map((i) => i.buildingAge));
  const maxScore = Math.max(...items.map((i) => i.topsisScore));

  const headers = items
    .map((it) => `<th>${escapeHtml(t(lang, 'orderBadge', { rank: it.rank }))}<br/><small>${escapeHtml(it.district)}</small></th>`)
    .join('');

  const minWord = lang === 'en' ? 'min' : 'dk';
  const yrWord = t(lang, 'unitYear');

  const rows = [
    {
      label: t(lang, 'tblListing'),
      cells: items.map((it) => `<td><strong>${escapeHtml(it.title)}</strong></td>`)
    },
    {
      label: t(lang, 'tblMatch'),
      cells: items.map(
        (it) =>
          `<td class="${it.topsisScore === maxScore ? 'best-cell' : ''}">%${Math.round(it.topsisScore * 100)}</td>`
      )
    },
    {
      label: t(lang, 'tblMonthlyCost'),
      cells: items.map(
        (it) =>
          `<td class="${it.totalCost === minCost ? 'best-cell' : ''}">${it.totalCost.toLocaleString(locale)} TL</td>`
      )
    },
    {
      label: t(lang, 'tblDistTime'),
      cells: items.map(
        (it) =>
          `<td class="${it.distanceKm === minDist ? 'best-cell' : ''}">${it.distanceKm} km (~${it.travelMinutes} ${minWord})</td>`
      )
    },
    {
      label: t(lang, 'tblTransit'),
      cells: items.map(
        (it) => `<td class="${it.transitScore === maxTransit ? 'best-cell' : ''}">${it.transitScore}/10</td>`
      )
    },
    {
      label: t(lang, 'tblComfort'),
      cells: items.map(
        (it) => `<td class="${it.comfortScore === maxComfort ? 'best-cell' : ''}">${it.comfortScore}/10</td>`
      )
    },
    {
      label: t(lang, 'tblAge'),
      cells: items.map(
        (it) => `<td class="${it.buildingAge === minAge ? 'best-cell' : ''}">${it.buildingAge} ${yrWord}</td>`
      )
    }
  ];

  container.innerHTML = `
    <table class="data-table">
      <thead><tr><th>${escapeHtml(t(lang, 'tblProperty'))}</th>${headers}</tr></thead>
      <tbody>
        ${rows.map((r) => `<tr><td><strong>${escapeHtml(r.label)}</strong></td>${r.cells.join('')}</tr>`).join('')}
      </tbody>
    </table>
  `;
}

function renderMapAndCompare() {
  if (!appState.lastEvaluation) return;
  const lang = appState.lang;
  const { campus, results } = appState.lastEvaluation;

  renderInteractiveMap(
    document.getElementById('interactiveMap'),
    document.getElementById('mapModeBadge'),
    campus,
    results,
    document.getElementById('mapHoverCard'),
    openDetailModal,
    lang
  );

  const selected = results.filter((r) => appState.selectedCompareIds.includes(r.id));
  const compareItems = selected.length >= 2 ? selected : results.slice(0, 3);
  const subtitle =
    selected.length >= 2
      ? t(lang, 'compareSelectedSub', { n: compareItems.length })
      : t(lang, 'compareDefaultSub');

  document.getElementById('compareTableSubtitle').textContent = subtitle;
  document.getElementById('radarSubtitle').textContent = subtitle;

  renderSideBySideTable(compareItems);
  renderRadarChartSvg(document.getElementById('svgRadarContainer'), compareItems, appState.criteria, lang);
  renderContributionsBarSvg(document.getElementById('svgContributionsContainer'), results, appState.criteria, lang);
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

  appState.lastSensitivity = data;
  renderSensitivityData(data);
}

function renderSensitivityData(data) {
  const lang = appState.lang;
  document.getElementById('sensBaseWeight').textContent = `%${(data.baseWeight * 100).toFixed(1)}`;
  document.getElementById('sensReversalThreshold').textContent =
    data.firstReversalWeight != null
      ? t(lang, 'reversalAtWeight', { pct: Math.round(data.firstReversalWeight * 100) })
      : t(lang, 'noReversalShort');
  document.getElementById('sensReversalCount').textContent = t(lang, 'reversalCountTpl', {
    n: data.rankReversals.length
  });

  renderSensitivitySvg(document.getElementById('svgSensitivityContainer'), data, lang);

  const tableBox = document.getElementById('sensitivityTableBox');
  if (data.rankReversals.length === 0) {
    tableBox.innerHTML = `<p class="muted-note">${escapeHtml(t(lang, 'noReversal'))}</p>`;
  } else {
    tableBox.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${escapeHtml(t(lang, 'sensThWeight'))}</th>
              <th>${escapeHtml(t(lang, 'sensThLeader'))}</th>
              <th>${escapeHtml(t(lang, 'sensThTop5'))}</th>
            </tr>
          </thead>
          <tbody>
            ${data.rankReversals
              .map(
                (r) =>
                  `<tr><td><strong>%${Math.round(r.atWeight * 100)}</strong></td><td>${escapeHtml(r.newLeaderTitle)}</td><td>${escapeHtml(r.topOrder.join(' → '))}</td></tr>`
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
  renderValidationReport(report);
}

function renderValidationReport(report) {
  const lang = appState.lang;
  const s = report.summary;
  document.getElementById('validationKpis').innerHTML = `
    <div class="mini-stat"><span>${escapeHtml(t(lang, 'valKpiPass'))}</span><strong>${s.passedScenarios}/${s.totalScenarios} (%${s.passRatePercent})</strong></div>
    <div class="mini-stat"><span>${escapeHtml(t(lang, 'valKpiAhp'))}</span><strong>%${s.ahpConsistencyAccuracyPercent}</strong></div>
    <div class="mini-stat"><span>${escapeHtml(t(lang, 'valKpiViol'))}</span><strong>${s.hardConstraintViolations}</strong></div>
    <div class="mini-stat"><span>${escapeHtml(t(lang, 'valKpiRho'))}</span><strong>${s.avgSpearmanRho} · ${s.avgDurationMs} ms</strong></div>
  `;

  document.querySelector('#validationTable tbody').innerHTML = report.scenarios
    .map(
      (scn) => `
      <tr>
        <td><strong>${escapeHtml(scn.id)}</strong></td>
        <td>${escapeHtml(scn.name)}</td>
        <td>${escapeHtml(scn.campusName)}</td>
        <td>${scn.matchedCount}</td>
        <td>${scn.cr ?? '—'}</td>
        <td>${scn.spearmanRho ?? '—'}</td>
        <td>${scn.durationMs} ms</td>
        <td><span class="${scn.passed ? 'badge-ok' : 'badge-fail'}">${escapeHtml(scn.passed ? t(lang, 'statusPass') : t(lang, 'statusFail'))}</span></td>
        <td>${escapeHtml(scn.details)}</td>
      </tr>
    `
    )
    .join('');
}

async function init() {
  applyTheme(appState.theme);
  initNavigation();
  const boot = await apiJson('/api/bootstrap');
  appState.criteria = boot.criteria;
  appState.campuses = boot.campuses;
  appState.presets = boot.presets;
  appState.ahpUpper = [...boot.presets[0].ahpUpper];

  applyStaticTranslations();
  populateStaticSelectors();
  renderWeightSliders();
  renderAhpPairs();
  initControlListeners();
  await runEvaluate();
  syncSlidersFromWeights(appState.lastEvaluation?.weights);
}

init();
