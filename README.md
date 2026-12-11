# RentWise — Üniversite Öğrencileri İçin AHP + TOPSIS Konut Karar Destek Sistemi

RentWise, üniversite öğrencilerinin ev, yurt ve paylaşımlı oda seçenekleri arasından bütçe, kampüse mesafe, ulaşım erişimi, yaşam konforu, çevre olanakları ve bina yaşı kriterlerini **Analitik Hiyerarşi Süreci (AHP)**, **TOPSIS** ve **Haversine** coğrafi mesafe modeliyle değerlendirerek sıralayan açıklanabilir bir karar destek sistemidir.

> **Sıfır Kurulum & Çevrimdışı B Planı:** Arka uç yalnızca standart **Node.js (v20+ / v26)** ile çalışır (`npm install` gerekmez). Harita ekranında canlı **Leaflet + OpenStreetMap** sunulur; internet erişimi olmadığında otomatik olarak Porsuk Çayı ve Eskişehir mahalle etiketli yerel **SVG** haritaya geçer.

---

## Temel Özellikler

- **Son Kullanıcı Odaklı Sade Arayüz (`Ev Bul`):** Karmaşık matematiksel terimler yerine günlük dilde öneri gerekçeleri, bütçe/tür filtreleri ve isteğe bağlı ince ayar çekmecesi. İstenirse her karttaki `?` ikonu üzerinden tam TOPSIS matris dökümü açılabilir.
- **Harita & Yan Yana Kıyaslama (`Harita & Kıyasla`):** Seçili kampüs çevresindeki `2 / 4 / 7 km` halkalarıyla OpenStreetMap haritası, yan yana özet kıyaslama tablosu, 6 eksenli radar grafiği ve puan katkı dağılımı.
- **Canlı İlan Ekleme (`İlan Ekle`):** Eskişehir mahalle koordinatlarını otomatik dolduran form ile yeni bir ev/yurt ekleyip sıralamadaki yerini anında görme.
- **Akademik Analiz Paneli (`Analiz Paneli`):**
  - **AHP Ağırlık & Tutarlılık:** Saaty (1–9) ikili karşılaştırmaları, canlı $\lambda_{\max}, CI, CR$ ölçümü, döngüsel tutarsızlık algılama (`CR >= 0.10`) ve tek tıkla otomatik matris onarımı (`repairMatrix`).
  - **Duyarlılık Analizi:** Bir kriterin ağırlığı `%5–%60` aralığında tarandığında ilk 5 sıradaki değişimleri (`Rank Reversal`) tespit eden çizgi grafiği.
  - **Doğrulama & Metrikler (İP-4):** 20 Eskişehir pilot senaryosunu canlı koşturan ve **JSON / CSV** çıktı veren test paneli.
- **Koyu/Açık Mod & Çift Dil (`TR / EN`):** Tarayıcıda kalıcı sıcak editöryal açık/koyu tema ve anlık Türkçe/İngilizce dil desteği.

---

## Matematiksel Altyapı

1. **Haversine Mesafe ($R = 6371\text{ km}$):**
   $$d = 2R \cdot \operatorname{atan2}\left(\sqrt{a},\ \sqrt{1-a}\right), \quad a = \sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)$$
2. **AHP (Saaty 1–9 Ölçeği):**
   - Güç yöntemi (Power Iteration) ile baskın sağ özvektör $w$ ve $\lambda_{\max}$ hesaplanır.
   - $CI = \frac{\lambda_{\max} - n}{n - 1}$ ve $CR = \frac{CI}{RI}$ ($n=6$ için $RI = 1.24$).
   - $CR \ge 0.10$ durumunda $|\ln(a_{ij}) - \ln(w_i / w_j)|$ en büyük çift tespit edilip en yakın Saaty ölçeğine onarılır.
3. **TOPSIS & WSM (SAW) Çapraz Doğrulaması:**
   - $L_2$ vektör normalizasyonu $r_{ij} = x_{ij} / \sqrt{\sum_k x_{kj}^2}$, ağırlıklı matris $v_{ij} = w_j r_{ij}$.
   - İdeal çözümlere ($A^+, A^-$) Öklid uzaklıkları üzerinden göreceli yakınlık skoru: $C_i^* = \frac{S_i^-}{S_i^+ + S_i^-} \in [0, 1]$.
   - Sıralama güvenilirliği oran normalizasyonlu WSM (SAW) ile **Spearman $\rho$** korelasyonu üzerinden çapraz kontrol edilir.

---

## Kurulum ve Çalıştırma

### Hızlı Başlatma
```bash
git clone https://github.com/Nitenshi/rentwise.git
cd rentwise
node src/server.js
```
Tarayıcıda `http://localhost:3000` adresini açın. (Windows kullanıcıları doğrudan `RentWise_Baslat.bat` dosyasına çift tıklayabilir.)

### Test ve Doğrulama Komutları
```bash
# Birim ve entegrasyon testleri (8/8)
node --test

# İP-4 20 senaryoluk Eskişehir pilot doğrulama paketi
node src/cli/validate.js
```

---

## Doğrulama Sonuçları

| Metrik | Ölçülen Değer |
| :--- | :--- |
| Birim & Entegrasyon Testleri (`node --test`) | **8 / 8** başarılı |
| İP-4 Pilot Senaryo Başarısı (`node src/cli/validate.js`) | **20 / 20 (%100)** |
| AHP Tutarsızlık Yakalama & Onarım | **%100** (`CR: 0.8582 → 0.0124`) |
| Sert Kısıt İhlali (Bütçe / Mesafe / Yaş / Tür) | **0** |
| Ortalama TOPSIS–WSM Spearman Korelasyonu ($\rho$) | **0.7867** |
| Ortalama Senaryo İşlem Süresi | **~1.4 ms** |

---

## Proje Yapısı

```text
rentwise/
├── package.json
├── README.md
├── RentWise_Baslat.bat              # Windows tek tık başlatıcı
├── public/
│   ├── index.html                   # Çok dilli & temalı ana arayüz
│   ├── styles.css                   # Açık / koyu editöryal stil sistemi
│   ├── i18n.js                      # TR / EN çeviri sözlüğü ve sözel açıklama
│   ├── charts.js                    # Leaflet/OSM harita ve tema duyarlı SVG grafikler
│   └── app.js                       # İstemci durum yönetimi ve API entegrasyonu
├── src/
│   ├── server.js                    # Sıfır bağımlılık Node.js HTTP REST API
│   ├── cli/validate.js              # 20 senaryoluk doğrulama CLI aracı
│   ├── core/
│   │   ├── criteria.js              # 6 kriter ve min/max yön tanımları
│   │   ├── haversine.js             # Haversine mesafe ve tahmini süre modeli
│   │   ├── ahp.js                   # AHP özvektör, CR kontrolü ve onarım
│   │   ├── topsis.js                # TOPSIS, WSM/SAW, Spearman rho ve açıklama
│   │   ├── sensitivity.js           # %5-%60 ağırlık duyarlılık ve rank reversal
│   │   └── engine.js                # Uçtan uca filtreleme ve sıralama motoru
│   └── data/
│       ├── campuses.json            # 4 Eskişehir kampüsü (ESOGÜ, Anadolu Üni, ESTÜ)
│       ├── listings.json            # 40 anonim Eskişehir mahalle ilanı
│       ├── presets.json             # 4 hazır öğrenci profili
│       └── scenarios.json           # 20 Eskişehir pilot test senaryosu
├── tests/
│   └── core.test.js                 # Birim ve entegrasyon test paketi
└── docs/
    ├── RentWise_Proje_Raporu.pdf    # Resmi proje öneri ve sonuç raporu (PDF)
    ├── RentWise_Sunum.pdf           # 16:9 proje sunumu (PDF)
    └── validation_results.json      # İP-4 pilot test ölçüm çıktısı
```

---

## Proje Ekibi

| Ad Soyad | Okul Numarası | Sorumluluk Alanı |
| :--- | :--- | :--- |
| **Süleyman Çağrı Arı** | `821620231023` | Matematiksel Karar Motoru (AHP, TOPSIS, WSM, Haversine, Duyarlılık) & REST API |
| **Kerem Alagöz** | `821620231032` | Son Kullanıcı Web Arayüzü (Koyu/Açık Mod, TR/EN), OpenStreetMap & SVG Görselleştirme |
| **Sıla Alagöz** | `121620211042` | Eskişehir Veri Seti & KVKK Doğrulaması, İP-4 Pilot Test Analizi, Rapor & Sunum |

---

## Etik, KVKK ve Lisans

RentWise tamamen anonim örneklem verileriyle çalışır; ev sahibi adı, telefon numarası, T.C. kimlik numarası, açık kapı numarası veya yüz fotoğrafı gibi hiçbir kişisel veriyi toplamaz/saklamaz. Üretilen sıralamalar kesin hukuki veya finansal hüküm yerine karar destek tavsiyesi niteliğindedir. Proje [MIT Lisansı](package.json) kapsamındadır.
