# RentWise — Üniversite Öğrencileri İçin AHP + TOPSIS Konut Karar Destek Sistemi

RentWise, üniversite öğrencilerinin ev, yurt ve paylaşımlı oda seçenekleri arasından bütçe, kampüse mesafe, ulaşım erişimi, yaşam konforu, çevre olanakları ve bina yaşı kriterlerini **Analitik Hiyerarşi Süreci (AHP)**, **TOPSIS** ve **Haversine** coğrafi mesafe modeliyle değerlendirerek sıralayan tam açıklanabilir bir karar destek sistemidir.

- **OpenStreetMap & Çevrimdışı B Planı:** Harita sekmesinde gerçek **Leaflet + OpenStreetMap** sokak haritası sunulur; internet yoksa otomatik olarak Porsuk Çayı ve mahalle etiketli yerel **SVG** haritaya geçilir.

---

## Sistem Akışı

```text
Kampüs & Sert Kısıt Seçimi + AHP İkili Tercihleri
   → Haversine Mesafe & Tahmini Süre Zenginleştirme
   → AHP Özvektör Ağırlıkları & Tutarlılık Kontrolü (CR < 0.10) + Otomatik Onarım
   → TOPSIS Vektör Normalizasyonu & İdeal Nokta Uzaklıkları (S+, S-, C*)
   → Açıklanabilir Sıralama, SVG Harita, Radar ve Duyarlılık Analizi
```

---

## Matematiksel Altyapı

1. **Haversine Mesafe Hesabı ($R = 6371\text{ km}$):**
   $$d = 2R \cdot \text{atan2}\left(\sqrt{a},\ \sqrt{1-a}\right), \quad a = \sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)$$
2. **AHP (Saaty 1–9 Ölçeği):**
   - Güç yöntemi (Power Iteration) ile baskın sağ özvektör $w$ ve $\lambda_{\max}$ hesaplanır.
   - Tutarlılık İndeksi $CI = \frac{\lambda_{\max} - n}{n - 1}$ ve $CR = \frac{CI}{RI}$ ($n=6$ için $RI = 1.24$).
   - $CR \ge 0.10$ durumunda en tutarsız ikili tespit edilir ve tek tıkla en yakın Saaty ölçeğine onarılır.
3. **TOPSIS & WSM/SAW Çapraz Doğrulaması:**
   - $L_2$ vektör normalizasyonu: $r_{ij} = x_{ij} / \sqrt{\sum_k x_{kj}^2}$, ağırlıklı matris $v_{ij} = w_j r_{ij}$.
   - İdeal çözümler $A^+, A^-$ üzerinden göreceli yakınlık skoru: $C_i^* = \frac{S_i^-}{S_i^+ + S_i^-}$.
   - Sıralama güvenilirliği, oran normalizasyonlu WSM (SAW) ile **Spearman $\rho$** korelasyonu üzerinden doğrulanır.

---

## Kurulum ve Çalıştırma

### 1. Web Uygulamasını Başlatma
Windows'ta tek tıkla başlatmak için `RentWise_Baslat.bat` dosyasına çift tıklayabilir veya terminalden çalıştırabilirsiniz:
```bash
node src/server.js
```
Ardından tarayıcıda `http://localhost:3000` adresini açın.

### 2. Birim ve Entegrasyon Testlerini Çalıştırma
```bash
node --test
```

### 3. İP-4 (20 Senaryo) Pilot Doğrulama Suite'ini Çalıştırma
```bash
node src/cli/validate.js
```

---

## Klasör Yapısı

```text
rentwise/
├── package.json
├── README.md
├── public/
│   ├── index.html          # 5 sekmeli modern arayüz
│   ├── styles.css          # Duyarlı tasarım ve kart stilleri
│   ├── charts.js           # Saf SVG Harita, Radar, Katkı Barı ve Duyarlılık Grafiği
│   └── app.js              # İstemci durum yönetimi ve API entegrasyonu
├── src/
│   ├── server.js           # Sıfır bağımlılık HTTP sunucu ve REST API
│   ├── cli/validate.js     # 20 senaryoluk doğrulama aracı
│   ├── core/
│   │   ├── criteria.js     # 6 kriter tanımı ve yönleri
│   │   ├── haversine.js    # Haversine mesafe ve yolculuk süresi modeli
│   │   ├── ahp.js          # AHP özvektör, CR kontrolü ve otomatik onarım
│   │   ├── topsis.js       # TOPSIS, WSM/SAW, Spearman rho ve Türkçe açıklama
│   │   ├── sensitivity.js  # %5-%60 ağırlık duyarlılık ve rank reversal analizi
│   │   └── engine.js       # Uçtan uca karar motoru
│   └── data/
│       ├── campuses.json   # 4 Eskişehir üniversite kampüsü (ESOGÜ, Anadolu Üni, ESTÜ)
│       ├── listings.json   # 40 anonim KVKK uyumlu Eskişehir konut ilanı
│       ├── presets.json    # 4 tutarlı öğrenci profili
│       └── scenarios.json  # 20 pilot test senaryosu
├── tests/
│   └── core.test.js        # 8 birim ve entegrasyon testi
└── docs/
    ├── PROJE_ONERI_VE_SONUC_RAPORU.md
    ├── SUNUM_TASLAGI.md
    └── validation_results.json
```

---

## Doğrulama Özeti (`node src/cli/validate.js`)

- **Birim & Entegrasyon Testleri:** `8 / 8` başarılı (`node --test`)
- **Pilot Senaryo Başarısı:** `20 / 20 (%100)`
- **AHP Tutarlılık Yakalama & Onarım:** `%100`
- **Sert Kısıt İhlali:** `0`
- **Ortalama TOPSIS–WSM Spearman Korelasyonu ($\rho$):** `0.7867`
- **Ortalama Değerlendirme Süresi:** `1.43 ms`

---

## Ekip
- **Süleyman Çağrı Arı** — Matematiksel Karar Motoru (AHP, TOPSIS, WSM, Haversine, Duyarlılık) & REST API
- **Kerem Alagöz** — Son Kullanıcı Web Arayüzü (Koyu/Açık Mod, TR/EN), OpenStreetMap & SVG Görselleştirme
- **Sıla Alagöz** — Eskişehir Veri Seti & KVKK Doğrulaması, İP-4 Pilot Test Analizi, Rapor & Sunum

## Etik ve KVKK Bildirimi
RentWise tamamen anonim örneklem verileriyle çalışır; kişisel veri (isim, telefon, açık kapı numarası, yüz fotoğrafı) saklamaz ve kesin hukuki/finansal hüküm yerine şeffaf karar desteği sunar.
