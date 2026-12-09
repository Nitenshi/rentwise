/**
 * RentWise Türkçe / İngilizce (TR / EN) çeviri sözlüğü ve yerel sözel açıklama yardımcıları.
 */

export const TRANSLATIONS = {
  tr: {
    pageTitle: 'RentWise — Eskişehir Öğrencileri İçin Akıllı Ev ve Yurt Rehberi',
    navFindHome: 'Ev Bul',
    navMapCompare: 'Harita & Kıyasla',
    navAddListing: 'İlan Ekle',
    navAnalysisPanel: 'Analiz Paneli',

    heroTitle: 'Kampüsüne ve bütçene en uygun evi bul',
    heroSubtitle: 'Bütçe, mesafe, ulaşım ve bina durumunu birlikte değerlendirip sana en uygun seçenekleri sade bir gerekçeyle sıralıyoruz.',
    campusLabel: 'Hangi kampüse gidiyorsun?',
    maxBudgetLabel: 'En fazla aylık bütçen',
    housingTypeLabel: 'Konut türü',
    typeAll: 'Tümü',
    typeEv: 'Ev',
    typeYurt: 'Yurt',
    typeOda: 'Oda',
    typeEvLong: 'Ev / Daire',
    typeYurtLong: 'Öğrenci Yurdu',
    typeOdaLong: 'Paylaşımlı Oda',

    priorityQuestion: 'Senin için en önemli olan ne?',
    fineTuneToggle: 'Öncelikleri & Filtreleri İnce Ayarla',
    extraFiltersTitle: 'Ek Filtreler',
    maxDistanceLabel: 'Kampüse en fazla mesafe',
    maxAgeLabel: 'En fazla bina yaşı',
    multiTypeLabel: 'Birden fazla konut türü seç',
    customWeightsTitle: 'Kriter Önceliklerini Kendin Belirle',
    resetToPreset: 'Profile geri dön',
    drawerHint: 'Kaydırıcıyı değiştirdiğinde özel öncelik moduna geçersin; sistem ağırlıkları otomatik dengeler.',
    loadingOptions: 'Seçenekler hazırlanıyor...',
    inconsistentNotice: 'Tercih tutarsızlığı algılandı · Düzelt',
    unitYear: 'yıl',

    mapTitle: 'Harita ve Yan Yana Karşılaştırma',
    mapSubtitle: 'Seçeneklerin kampüse uzaklığını haritada gör, seçtiğin veya en iyi 3 adayı özellik bazında yan yana kıyasla.',
    mapCardTitle: 'Eskişehir Kampüs Çevresi Haritası',
    mapHoverPlaceholder: 'Haritadaki bir işaretçinin üzerine gelerek veya tıklayarak ilan detayını görebilirsin.',
    compareCardTitle: 'Yan Yana Özet Karşılaştırma',
    radarCardTitle: 'Çok Kriterli Uyum Profili (Radar)',
    contribCardTitle: 'İlk 5 Önerinin Puan Katkı Dağılımı',
    contribCardSub: 'Hangi özellik puanı ne kadar yükseltti?',

    addTitle: 'Dışarıda Beğendiğin Bir İlanı Ekle',
    addSubtitle: 'Emlak sitelerinde veya çevrende gördüğün bir evi/yurdu ekle; mevcut seçeneklerle kıyaslayıp kaçıncı sıraya yerleştiğini anında gör.',
    formTitleLabel: 'İlan Başlığı',
    formTitlePlaceholder: 'Örn: Büyükdere Estram Yanı Aydınlık 1+1',
    formDistrictLabel: 'Semt / İlçe',
    formTypeLabel: 'Konut Türü',
    formRentLabel: 'Aylık Kira (TL)',
    formDuesLabel: 'Aylık Aidat (TL)',
    formAgeLabel: 'Bina Yaşı (Yıl)',
    formTransitLabel: 'Ulaşım Kolaylığı (1–10)',
    formComfortLabel: 'Ev / Oda Konforu (1–10)',
    formNeighborhoodLabel: 'Çevre & Olanaklar (1–10)',
    formAreaLabel: 'Büyüklük (m²)',
    formFeaturesLabel: 'Öne Çıkan Özellikler (virgülle ayırın)',
    formFeaturesPlaceholder: 'Estram 5 dk, Eşyalı, Fiber İnternet',
    coordsSummary: 'Gelişmiş konum koordinatı (semt seçince otomatik dolar)',
    formLatLabel: 'Enlem (Lat)',
    formLonLabel: 'Boylam (Lon)',
    formSubmitBtn: 'İlanı Ekle ve Sıralamada Gör',

    analysisTitle: 'Matematiksel Model ve Doğrulama Paneli',
    analysisSubtitle: 'Bu bölüm sistemin arkasındaki AHP ikili karşılaştırma matrisini, tutarlılık oranını (CR), duyarlılık analizini ve İP-4 pilot testlerini incelemek için ayrılmıştır.',
    backToUserBtn: 'Ev Bul Ekranına Dön',
    subtabAhp: 'AHP Ağırlık & Tutarlılık',
    subtabSensitivity: 'Duyarlılık Analizi',
    subtabValidation: 'Doğrulama & Metrikler (İP-4)',

    ahpGuide: '<strong>Bu ekran ne işe yarar?</strong> İki kriteri (örneğin <em>Maliyet</em> ile <em>Mesafe</em>) ikili olarak kıyaslarsınız. Sistem bu cevapların birbiriyle çelişip çelişmediğini <strong>CR</strong> (Tutarlılık Oranı) ile denetler. <strong>CR &lt; 0.10</strong> ise ağırlıklar tutarlıdır; çelişki çıkarsa <em>"Tutarsızlığı Otomatik Düzelt"</em> tek tıkla matrisi dengeler.',
    ahpCardTitle: 'AHP Saaty (1–9) İkili Karşılaştırmaları',
    loadInconsistentBtn: 'Örnek Tutarsızlık Testi Yükle',
    repairAhpBtn: 'Tutarsızlığı Otomatik Düzelt',
    weightsCardTitle: 'Hesaplanan Kriter Ağırlıkları',
    weightsCardSub: 'TOPSIS ve WSM hesaplamalarında kullanılan vektör',
    modelSummaryTitle: 'Model Özeti',
    modelSummaryDesc: 'AHP özvektör yöntemi ile elde edilen ağırlıklar (<em>w</em>), L2 vektör normalizasyonlu TOPSIS skorlamasına aktarılır. Ayrıca sonuçların güvenilirliği oran normalizasyonlu WSM (SAW) ile Spearman &rho; korelasyonu üzerinden doğrulanır.',
    activeSpearmanLabel: 'Aktif Sıralama Uyumu (Spearman &rho;):',

    sensGuide: '<strong>Bu ekran ne işe yarar?</strong> Seçtiğiniz tek bir kriterin (örneğin <em>Maliyet</em>) önemini %5\'ten %60\'a çıkardığımızda ilk 5 sıradaki evlerin yer değiştirip değiştirmediğini test eder. Dikey kırmızı kesik çizgiler, <strong>1. sıradaki önerinin değiştiği kritik eşiği</strong> gösterir.',
    sensTitle: 'Kriter Duyarlılık Analizi (Rank Reversal Tespiti)',
    sensSub: 'Seçilen kriterin ağırlığı %5 ile %60 arasında tarandığında ilk 5 sırasının nasıl değiştiğini gösterir.',
    sensSelectLabel: 'İncelenecek Kriter',
    sensBaseWeight: 'Mevcut Kriter Ağırlığı',
    sensFirstReversal: 'İlk Sıra Değişimi Eşiği',
    sensTotalReversals: 'Toplam Sıra Geçişi',

    valGuide: '<strong>Bu ekran ne işe yarar?</strong> Sistemin 20 farklı gerçekçi Eskişehir öğrenci senaryosunda doğru çalışıp çalışmadığını tek tuşla test eder (İP-4 doğrulama paketi).',
    valTitle: 'İP-4 Pilot Test ve Doğrulama Sonuçları (20 Senaryo)',
    valSub: 'Çekirdek AHP + TOPSIS + WSM motoru üzerinde gerçek zamanlı koşulan doğrulama paketi.',
    valRefreshBtn: 'Testleri Yeniden Çalıştır',
    valDownloadJson: 'JSON İndir',
    valDownloadCsv: 'CSV İndir',
    thId: 'ID',
    thScenario: 'Senaryo',
    thCampus: 'Kampüs',
    thCount: 'Aday',
    thCr: 'CR',
    thRho: 'Spearman ρ',
    thDuration: 'Süre',
    thStatus: 'Durum',
    thDetail: 'Detay',

    clearBtn: 'Temizle',
    goCompareBtn: 'Yan Yana Kıyasla →',
    modalCloseBtn: 'Kapat',
    footerHtml: '<strong>Etik &amp; Gizlilik:</strong> RentWise tamamen anonim konut verileriyle çalışır; kişisel iletişim veya kimlik bilgisi saklamaz. Sıralamalar karar destek amaçlı tavsiye niteliğindedir.',

    summaryMatched: '<strong>{campus}</strong> çevresinde kriterlerine uyan <strong>{count} seçenek</strong> listelendi.',
    summaryEmpty: '<strong>{campus}</strong> çevresinde bu filtrelere uyan seçenek bulunamadı.',
    emptyTitle: 'Kriterlerine uyan ilan bulunamadı',
    emptyDesc: 'Yukarıdan bütçe sınırını artırabilir veya "Öncelikleri & Filtreleri İnce Ayarla" bölümünden mesafe / bina yaşı limitini genişletebilirsin.',
    priorityTagPrefix: 'Öncelik: ',
    customFineTuneMode: 'Özel İnce Ayar',
    customAhpMode: 'Özel AHP',
    orderBadge: '{rank}. Öneri',
    duesIncluded: 'aidat dahil / ay',
    matchBadge: '%{pct} Uyumlu',
    mathBgTitle: 'Matematiksel Arka Plan',
    mathBgDesc: 'TOPSIS yakınlık katsayısı: <strong>C* = {score}</strong> (WSM karşılaştırma sırası: #{wsmRank}).',
    idealMatchSuffix: 'ideal uyum',
    openMathModalBtn: 'Detaylı matematiksel tabloyu gör',
    toCampus: 'Kampüse',
    transitWord: 'Ulaşım',
    buildingAgeSuffix: 'yıllık bina',
    compareSelect: 'Kıyasla',
    compareSelected: 'Seçildi ✓',
    compareBarCount: '{count}/3 seçenek seçildi',

    ahpConsistentMsg: 'Tutarlılık oranı CR < 0.10 eşiğinin altında — AHP ağırlıkları matematiksel olarak tutarlı.',
    ahpInconsistentMsg: 'Dikkat: CR = {cr} (>= 0.10).{pair} Tek tıkla tutarlı hale getirebilirsiniz.',
    ahpMostConflict: ' En çelişkili ikili: {a} vs {b}.',
    ahpSliderActiveMsg: 'Şu anda Ev Bul ekranındaki ince ayar kaydırıcıları aktif. AHP matrisini değiştirdiğinizde tekrar AHP moduna geçilir.',
    sliderModeBadge: 'Özel Kaydırıcı Modu',
    atLeastTwo: 'En az 2 aday gerekli',

    modalTitleTpl: '{rank}. Öneri: {title} — Matematiksel Puan Dökümü',
    modalMetaTpl: 'Pozitif İdeale Uzaklık <strong>S+ = {sPlus}</strong> · Negatif İdeale Uzaklık <strong>S- = {sMinus}</strong> · Göreceli Yakınlık <strong>C* = S- / (S+ + S-) = {score}</strong>',
    modalColCriterion: 'Kriter',
    modalColWeighted: 'Ağırlıklı Değer (v<sub>ij</sub>)',
    modalColIdealBest: 'İdeal A+',
    modalColIdealWorst: 'Negatif A-',
    modalColContrib: 'Katkı',
    dirMin: 'Düşük iyi',
    dirMax: 'Yüksek iyi',
    ptsUnit: 'puan',

    compareSelectedSub: 'Seçtiğin {n} ilan yan yana karşılaştırılıyor',
    compareDefaultSub: 'En uygun ilk 3 öneri karşılaştırılıyor (Ev Bul ekranından kendin de seçebilirsin)',
    compareEmpty: 'Karşılaştırılacak seçenek bulunamadı.',
    tblProperty: 'Özellik',
    tblListing: 'İlan',
    tblMatch: 'Uyum Oranı',
    tblMonthlyCost: 'Aylık Toplam',
    tblDistTime: 'Mesafe & Süre',
    tblTransit: 'Ulaşım Puanı',
    tblComfort: 'Konfor Puanı',
    tblAge: 'Bina Yaşı',

    noReversal: 'Bu kriter %5–%60 aralığında değişirken ilk 5 sırası kararlı kalmıştır.',
    noReversalShort: 'Sıra değişimi yok',
    reversalAtWeight: '%{pct} ağırlığında',
    reversalCountTpl: '{n} geçiş',
    sensThWeight: 'Kriter Ağırlığı',
    sensThLeader: 'Yeni Lider (#1)',
    sensThTop5: 'İlk 5 Sıralama',

    valKpiPass: 'Senaryo Başarısı',
    valKpiAhp: 'AHP Tutarlılık Yakalama',
    valKpiViol: 'Sert Kısıt İhlali',
    valKpiRho: 'Ort. Spearman ρ / Süre',
    statusPass: 'GEÇTİ',
    statusFail: 'KALDI',

    flashAddedRank: '"{title}" ({id}) eklendi ve mevcut filtrelerinde {rank}. sıraya yerleşti.',
    flashAddedNoRank: '"{title}" ({id}) eklendi; görmek için bütçe/mesafe filtreni genişletebilirsin.',
    themeDarkTitle: 'Koyu Tema',
    themeLightTitle: 'Açık Tema'
  },

  en: {
    pageTitle: 'RentWise — Smart Student Housing Guide for Eskişehir',
    navFindHome: 'Find Housing',
    navMapCompare: 'Map & Compare',
    navAddListing: 'Add Listing',
    navAnalysisPanel: 'Analysis Panel',

    heroTitle: 'Find the best home for your campus and budget',
    heroSubtitle: 'We evaluate budget, distance, transit access, and building age together to rank the best matches with clear everyday reasoning.',
    campusLabel: 'Which campus are you attending?',
    maxBudgetLabel: 'Maximum monthly budget',
    housingTypeLabel: 'Housing type',
    typeAll: 'All',
    typeEv: 'Apartment',
    typeYurt: 'Dorm',
    typeOda: 'Room',
    typeEvLong: 'Apartment',
    typeYurtLong: 'Student Dorm',
    typeOdaLong: 'Shared Room',

    priorityQuestion: 'What matters most to you?',
    fineTuneToggle: 'Fine-Tune Priorities & Filters',
    extraFiltersTitle: 'Additional Filters',
    maxDistanceLabel: 'Max distance to campus',
    maxAgeLabel: 'Max building age',
    multiTypeLabel: 'Select multiple housing types',
    customWeightsTitle: 'Customize Criterion Weights',
    resetToPreset: 'Reset to profile',
    drawerHint: 'Adjusting any slider switches to custom weights; values are normalized automatically.',
    loadingOptions: 'Loading options...',
    inconsistentNotice: 'Preference inconsistency detected · Fix',
    unitYear: 'yrs',

    mapTitle: 'Map & Side-by-Side Comparison',
    mapSubtitle: 'Explore distances around your campus on the map and compare your selected or top 3 options side by side.',
    mapCardTitle: 'Eskişehir Campus Area Map',
    mapHoverPlaceholder: 'Hover over or click a marker on the map to inspect listing details.',
    compareCardTitle: 'Side-by-Side Summary',
    radarCardTitle: 'Multi-Criteria Fit Profile (Radar)',
    contribCardTitle: 'Score Contribution Breakdown (Top 5)',
    contribCardSub: 'How much did each criterion contribute to the score?',

    addTitle: 'Add a Listing You Found Elsewhere',
    addSubtitle: 'Add an apartment, dorm, or shared room you saw elsewhere to see how it ranks against existing options.',
    formTitleLabel: 'Listing Title',
    formTitlePlaceholder: 'e.g., Büyükdere Bright 1+1 Near Estram',
    formDistrictLabel: 'District / Neighborhood',
    formTypeLabel: 'Housing Type',
    formRentLabel: 'Monthly Rent (TL)',
    formDuesLabel: 'Monthly Dues (TL)',
    formAgeLabel: 'Building Age (Years)',
    formTransitLabel: 'Transit Access (1–10)',
    formComfortLabel: 'Living Comfort (1–10)',
    formNeighborhoodLabel: 'Neighborhood & Amenities (1–10)',
    formAreaLabel: 'Size (m²)',
    formFeaturesLabel: 'Highlights (comma-separated)',
    formFeaturesPlaceholder: '5 min to Estram, Furnished, Fiber Internet',
    coordsSummary: 'Advanced coordinates (auto-filled when district is selected)',
    formLatLabel: 'Latitude',
    formLonLabel: 'Longitude',
    formSubmitBtn: 'Add Listing & Rank Now',

    analysisTitle: 'Mathematical Model & Validation Panel',
    analysisSubtitle: 'Inspect the underlying AHP pairwise comparison matrix, Consistency Ratio (CR), sensitivity analysis, and WP-4 validation tests.',
    backToUserBtn: 'Back to Find Housing',
    subtabAhp: 'AHP Weights & Consistency',
    subtabSensitivity: 'Sensitivity Analysis',
    subtabValidation: 'Validation & Metrics (WP-4)',

    ahpGuide: '<strong>What does this screen do?</strong> You compare pairs of criteria (e.g., <em>Cost</em> vs <em>Distance</em>). The system checks logical consistency using <strong>CR</strong> (Consistency Ratio). <strong>CR &lt; 0.10</strong> is consistent; if a contradiction appears, <em>"Auto-Fix Inconsistency"</em> repairs the matrix in one click.',
    ahpCardTitle: 'AHP Saaty (1–9) Pairwise Comparisons',
    loadInconsistentBtn: 'Load Sample Inconsistency',
    repairAhpBtn: 'Auto-Fix Inconsistency',
    weightsCardTitle: 'Computed Criterion Weights',
    weightsCardSub: 'Weight vector used in TOPSIS and WSM scoring',
    modelSummaryTitle: 'Model Summary',
    modelSummaryDesc: 'Eigenvector weights (<em>w</em>) from AHP feed into L2-normalized TOPSIS scoring. Ranking reliability is cross-checked against ratio-normalized WSM (SAW) via Spearman &rho; correlation.',
    activeSpearmanLabel: 'Active Rank Agreement (Spearman &rho;):',

    sensGuide: '<strong>What does this screen do?</strong> Tests whether the top 5 rankings change when a single criterion\'s weight varies from 5% to 60%. Dashed red vertical lines mark <strong>critical thresholds where the #1 recommendation flips</strong>.',
    sensTitle: 'Criterion Sensitivity Analysis (Rank Reversal)',
    sensSub: 'Shows how the top 5 options shift as the selected criterion weight sweeps from 5% to 60%.',
    sensSelectLabel: 'Criterion to Inspect',
    sensBaseWeight: 'Current Criterion Weight',
    sensFirstReversal: 'First Rank Reversal',
    sensTotalReversals: 'Total Rank Shifts',

    valGuide: '<strong>What does this screen do?</strong> Runs 20 realistic Eskişehir student housing scenarios in real time to verify zero constraint violations and consistent mathematical rankings (WP-4 validation suite).',
    valTitle: 'WP-4 Pilot Test & Validation Results (20 Scenarios)',
    valSub: 'Real-time validation suite executed against the core AHP + TOPSIS + WSM engine.',
    valRefreshBtn: 'Re-run Tests',
    valDownloadJson: 'Download JSON',
    valDownloadCsv: 'Download CSV',
    thId: 'ID',
    thScenario: 'Scenario',
    thCampus: 'Campus',
    thCount: 'Matches',
    thCr: 'CR',
    thRho: 'Spearman ρ',
    thDuration: 'Time',
    thStatus: 'Status',
    thDetail: 'Details',

    clearBtn: 'Clear',
    goCompareBtn: 'Compare Side by Side →',
    modalCloseBtn: 'Close',
    footerHtml: '<strong>Ethics &amp; Privacy:</strong> RentWise uses strictly anonymous housing data and stores no personal contact or identity records. Rankings serve as decision-support guidance.',

    summaryMatched: '<strong>{count} options</strong> matched your filters around <strong>{campus}</strong>.',
    summaryEmpty: 'No options matched your filters around <strong>{campus}</strong>.',
    emptyTitle: 'No matching listings found',
    emptyDesc: 'Try raising your budget slider above or relaxing distance / building age limits under "Fine-Tune Priorities & Filters".',
    priorityTagPrefix: 'Priority: ',
    customFineTuneMode: 'Custom Sliders',
    customAhpMode: 'Custom AHP',
    orderBadge: '#{rank} Pick',
    duesIncluded: 'dues incl. / mo',
    matchBadge: '{pct}% Match',
    mathBgTitle: 'Mathematical Breakdown',
    mathBgDesc: 'TOPSIS closeness coefficient: <strong>C* = {score}</strong> (WSM comparison rank: #{wsmRank}).',
    idealMatchSuffix: 'ideal fit',
    openMathModalBtn: 'View full mathematical table',
    toCampus: 'To campus',
    transitWord: 'Transit',
    buildingAgeSuffix: 'yr old building',
    compareSelect: 'Compare',
    compareSelected: 'Selected ✓',
    compareBarCount: '{count}/3 selected',

    ahpConsistentMsg: 'Consistency ratio CR < 0.10 — AHP weights are mathematically consistent.',
    ahpInconsistentMsg: 'Warning: CR = {cr} (>= 0.10).{pair} You can repair it in one click.',
    ahpMostConflict: ' Most conflicting pair: {a} vs {b}.',
    ahpSliderActiveMsg: 'Fine-tune sliders are currently active. Editing any AHP pair switches back to AHP mode.',
    sliderModeBadge: 'Custom Slider Mode',
    atLeastTwo: 'At least 2 candidates required',

    modalTitleTpl: '#{rank} Pick: {title} — Mathematical Breakdown',
    modalMetaTpl: 'Distance to Ideal Best <strong>S+ = {sPlus}</strong> · Distance to Ideal Worst <strong>S- = {sMinus}</strong> · Relative Closeness <strong>C* = S- / (S+ + S-) = {score}</strong>',
    modalColCriterion: 'Criterion',
    modalColWeighted: 'Weighted Value (v<sub>ij</sub>)',
    modalColIdealBest: 'Ideal A+',
    modalColIdealWorst: 'Negative A-',
    modalColContrib: 'Contribution',
    dirMin: 'Lower better',
    dirMax: 'Higher better',
    ptsUnit: 'pts',

    compareSelectedSub: 'Comparing your {n} selected listings side by side',
    compareDefaultSub: 'Comparing top 3 recommendations (you can pick your own from Find Housing)',
    compareEmpty: 'No listings available to compare.',
    tblProperty: 'Attribute',
    tblListing: 'Listing',
    tblMatch: 'Match Score',
    tblMonthlyCost: 'Monthly Total',
    tblDistTime: 'Distance & Time',
    tblTransit: 'Transit Score',
    tblComfort: 'Comfort Score',
    tblAge: 'Building Age',

    noReversal: 'Top 5 rankings remained stable while sweeping this criterion from 5% to 60%.',
    noReversalShort: 'No rank flip',
    reversalAtWeight: 'At {pct}% weight',
    reversalCountTpl: '{n} shifts',
    sensThWeight: 'Criterion Weight',
    sensThLeader: 'New Leader (#1)',
    sensThTop5: 'Top 5 Order',

    valKpiPass: 'Scenario Pass Rate',
    valKpiAhp: 'AHP Consistency Detection',
    valKpiViol: 'Hard Constraint Violations',
    valKpiRho: 'Avg. Spearman ρ / Time',
    statusPass: 'PASS',
    statusFail: 'FAIL',

    flashAddedRank: '"{title}" ({id}) was added and ranked #{rank} under your current filters.',
    flashAddedNoRank: '"{title}" ({id}) was added; widen your budget or distance filter to view it.',
    themeDarkTitle: 'Dark Mode',
    themeLightTitle: 'Light Mode'
  }
};

export const PRESET_LABELS = {
  tr: {
    dengeli: 'Dengeli Seçim',
    'butce-odakli': 'En Ekonomik',
    'ulasim-yakinlik': 'Kampüse En Yakın',
    'konfor-guvenlik': 'Yeni & Konforlu'
  },
  en: {
    dengeli: 'Balanced',
    'butce-odakli': 'Budget First',
    'ulasim-yakinlik': 'Closest & Transit',
    'konfor-guvenlik': 'New & Comfortable'
  }
};

const CRITERIA_LABELS = {
  tr: {
    cost: { short: 'Maliyet', full: 'Aylık Toplam Maliyet' },
    distance: { short: 'Mesafe', full: 'Kampüse Mesafe' },
    transit: { short: 'Ulaşım', full: 'Ulaşım Erişimi' },
    comfort: { short: 'Konfor', full: 'Yaşam Konforu' },
    neighborhood: { short: 'Çevre', full: 'Çevre ve Olanaklar' },
    buildingAge: { short: 'Bina Yaşı', full: 'Bina Yaşı' }
  },
  en: {
    cost: { short: 'Cost', full: 'Monthly Total Cost' },
    distance: { short: 'Distance', full: 'Distance to Campus' },
    transit: { short: 'Transit', full: 'Transit Access' },
    comfort: { short: 'Comfort', full: 'Living Comfort' },
    neighborhood: { short: 'Area', full: 'Neighborhood & Amenities' },
    buildingAge: { short: 'Building Age', full: 'Building Age' }
  }
};

export function t(lang, key, vars = {}) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.tr;
  let str = dict[key] ?? TRANSLATIONS.tr[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}

export function getCriterionLabel(lang, key, kind = 'short') {
  return CRITERIA_LABELS[lang]?.[key]?.[kind] || CRITERIA_LABELS.tr[key]?.[kind] || key;
}

export function getSaatyOptions(lang) {
  if (lang === 'en') {
    return [
      { value: 9, label: '9 (Left absolute)' },
      { value: 7, label: '7 (Left very strong)' },
      { value: 5, label: '5 (Left strong)' },
      { value: 3, label: '3 (Left moderate)' },
      { value: 2, label: '2 (Left slight)' },
      { value: 1, label: '1 (Equal)' },
      { value: 0.5, label: '1/2 (Right slight)' },
      { value: 0.333333, label: '1/3 (Right moderate)' },
      { value: 0.2, label: '1/5 (Right strong)' },
      { value: 0.142857, label: '1/7 (Right very strong)' },
      { value: 0.111111, label: '1/9 (Right absolute)' }
    ];
  }
  return [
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
}

export function buildLocalizedExplanation(item, lang) {
  if (lang !== 'en') {
    return item.explanation.summary;
  }

  const top = item.explanation.topContributions || [];
  const highlightMap = {
    cost: `very budget-friendly at ${item.totalCost.toLocaleString('en-US')} TL/mo`,
    distance: `only ${item.distanceKm} km (~${item.travelMinutes} min) from campus`,
    transit: `strong transit access (${item.transitScore}/10)`,
    comfort: `high living comfort (${item.comfortScore}/10)`,
    neighborhood: `rich neighborhood amenities (${item.neighborhoodScore}/10)`,
    buildingAge: `in a relatively new ${item.buildingAge}-year-old building`
  };
  const highlights = top.map((c) => highlightMap[c.key] || c.label);

  let tradeoff = 'Offers a well-balanced option across all core criteria.';
  if ((item.explanation.weakestRatio ?? 1) < 0.7) {
    const tradeoffMap = {
      cost: `Note that monthly cost (${item.totalCost.toLocaleString('en-US')} TL) is slightly higher than budget picks.`,
      distance: `Distance to campus (${item.distanceKm} km) is slightly farther than closest picks.`,
      transit: `Transit links (${item.transitScore}/10) are more modest than central hubs.`,
      comfort: `Living comfort (${item.comfortScore}/10) is relatively basic.`,
      neighborhood: `Neighborhood amenities (${item.neighborhoodScore}/10) are quieter.`,
      buildingAge: `Building age (${item.buildingAge} yrs) is slightly older than newer units.`
    };
    tradeoff = tradeoffMap[item.explanation.weakestKey] || tradeoff;
  }

  return `Highlights: ${highlights.join(' and ')}. ${tradeoff}`;
}
