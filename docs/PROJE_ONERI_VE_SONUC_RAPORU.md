# RentWise — Ders Projesi Önerisi, İş Paketleri ve Sonuç Raporu

Bu belge, `Ogrenci_Proje_Cercevesi.pdf` şablonundaki tüm başlıkları ve teslim kontrol listesini eksiksiz karşılayacak şekilde hazırlanmıştır.

---

## BÖLÜM 1 — PROJE ÖNERİ ÇERÇEVESİ

### 1. Proje İsmi ve Kısa Adı (Akronim)
- **Tam Başlık:** Üniversite Öğrencileri İçin Çok Kriterli Ev ve Yurt Seçim Karar Destek Sistemi
- **Kısa Adı (Akronim):** **RentWise**

### 2. Proje Ekibi ve Görev Dağılımı
- **Süleyman Çağrı Arı:** Matematiksel modelleme ve çekirdek karar motoru (AHP özvektör/CR onarımı, TOPSIS, WSM/SAW, Haversine mesafe ve duyarlılık analizi) ile sıfır bağımlılıklı HTTP REST API (`src/core/*`, `src/server.js`) geliştirme.
- **Kerem Alagöz:** Son kullanıcı odaklı web arayüzü tasarımı (`Ev Bul`, Koyu/Açık Mod, TR/EN dil desteği), etkileşimli Leaflet/OpenStreetMap + SVG grafik entegrasyonu (`public/*`) ve canlı demo akışının hazırlanması.
- **Sıla Alagöz:** Eskişehir 4 kampüs + 40 anonim ilan veri setinin derlenmesi ve KVKK/etik doğrulaması (`src/data/*`), 20 senaryoluk İP-4 pilot test ve doğrulama analizi (`tests/*`, `src/cli/validate.js`), proje sonuç raporu ve sunum materyallerinin hazırlanması.

### 3. Proje Konusu ve Teknik Odak
- **Anahtar Kavramlar:** Çok Kriterli Karar Verme (AHP + TOPSIS), Coğrafi Mesafe Modellemesi (Haversine), Duyarlılık ve Sıra Değişimi Analizi (Rank Reversal).
- **Matematik / Bilgisayar Bilimi Bileşenleri:**
  - Saaty ikili karşılaştırma matrisi üzerinde **Güç Yöntemi (Power Iteration)** ile baskın özvektör ve **Tutarlılık Oranı (CR)** hesabı + otomatik matris onarımı.
  - $L_2$ vektör normalizasyonlu **TOPSIS** skorlaması ($S^+, S^-, C^*$) ve **WSM/SAW** ile **Spearman $\rho$** çapraz doğrulaması.
  - Dünya yarıçapı $R=6371\text{ km}$ üzerinden Haversine mesafesi ve tahmini ulaşım süresi modeli.

### 4. Proje Fikri Nereden Geldi? (Problem ve İhtiyaç)
Üniversite öğrencileri yeni bir şehre veya kampüse taşındığında kira + aidat, kampüse uzaklık, toplu taşıma erişimi, bina yaşı (deprem güvenliği), konfor ve çevre olanakları gibi birbiriyle çelişen kriterler arasında sağlıklı karar vermekte zorlanmaktadır. Mevcut emlak ve yurt portalları yalnızca statik fiyat/oda sayısı filtrelemesi sunmakta; kullanıcının öncelik ağırlıklarını matematiksel olarak birleştiren, bütçe-mesafe ödünleşimini ölçen ve "neden bu ev 1. sırada?" sorusunu açıklayan bir karar destek mekanizması sağlamamaktadır. Hazır sohbet botları (LLM) ise güncel/tutarlı matematiksel sıralama yapmak yerine halüsinasyon üretebilmektedir.

### 5. Projenin Amacı, Hedef Kitlesi ve Kapsam Sınırı
- **Amaç:** Öğrencinin belirlediği sert kısıtlar (maksimum bütçe, kampüse maksimum mesafe, bina yaşı, konut türü) ve öncelik tercihleri doğrultusunda barınma seçeneklerini şeffaf, tutarlı ve tekrarlanabilir bir matematiksel skorla sıralamak.
- **Hedef Kitle:** Üniversite öğrencileri (prototipte Eskişehir'deki 4 gerçek kampüs: **ESOGÜ Meşelik**, **Anadolu Üniversitesi Yunus Emre**, **ESTÜ İki Eylül**, **ESOGÜ Bademlik** ve 40 anonim mahalle ilanı), öğrenci yurt ve barınma danışma birimleri.
- **Kapsam Dışı:** Gerçek zamanlı emlak sitelerinden izinsiz veri kazıma (scraping), online ödeme/sözleşme imzalama, kira hukuku danışmanlığı ve kişisel ev sahibi iletişim bilgisi barındırma.

### 6. Özgün Değer ve Çalışma Mantığı (Sistem Akışı)
RentWise'ı standart bir ilan sitesinden veya düz bir ChatGPT sohbetinden ayıran özgün değer; **AHP Tutarlılık Koruması ($CR < 0.10$)**, **TOPSIS açıklanabilir fayda ayrıştırması** ve **Duyarlılık Analizi (Rank Reversal tespiti)** üçlüsünün tek bir deterministik motorda birleşmesidir. Kullanıcı tutarsız tercihler girdiğinde sistem bunu reddetmek yerine en çelişkili kriter çiftini işaretler ve tek tıkla tutarlı matrise onarır.

```text
Kampüs & Sert Kısıt Girişi + AHP Tercihleri
  → Haversine Mesafe & Süre Hesabı
  → AHP Özvektör Ağırlıklandırma & CR Tutarlılık Kontrolü (< 0.10)
  → TOPSIS Skorlama (S+, S-, C*) + WSM Çapraz Doğrulama (Spearman ρ)
  → Etkileşimli Sıralama, SVG Harita, Radar & Duyarlılık Ekranı
```

### 7. Proje İçin Neler Gerekli? (Veri, Araçlar ve Etik Sınırlar)
- **Yazılım ve Teknolojiler:** Sıfır dış bağımlılıklı **Node.js (v26, ESM)**, dahili `node:http` REST API, `node:test` test koşucusu, Vanilla HTML5/CSS3/ES Modules (Koyu/Açık tema + TR/EN çok dilli arayüz), Leaflet/OpenStreetMap + çevrimdışı saf SVG görselleştirme, Git/GitHub.
- **Veri Kaynağı:** 4 Eskişehir üniversite kampüsünün gerçek WGS84 koordinatları ve ekip tarafından oluşturulan 40 adet tamamen anonim, KVKK uyumlu örnek konut/yurt/oda veri seti (`src/data/listings.json`). Gerçek emlak portalları anti-bot koruması ve KVKK sınırları nedeniyle kazınmamış, bunun yerine gerçek Eskişehir mahalle koordinatları ve kira aralıkları modellenmiştir.
- **Etik, KVKK ve Sorumlu Sistem İlkeleri:**
  - İlanlarda ev sahibi adı, telefon numarası, T.C. kimlik no, tam kapı numarası veya yüz fotoğrafı kesinlikle yer almaz.
  - Tüm skorlar %100 deterministik matematiksel formüllerle üretilir; arayüzde karar destek aracı olduğu ve kesin hukuki/finansal hüküm vermediği açıkça belirtilir.

### 8. Yapılacak Faaliyetler (Temel İş Paketleri)
- **İP-1 Hazırlık ve Veri:** Literatür/benzer uygulama incelemesi, 6 kriterin belirlenmesi, 4 kampüs ve 40 anonim ilan veri setinin (`campuses.json`, `listings.json`, `presets.json`) hazırlanması.
- **İP-2 Çekirdek Model / Algoritma:** `haversine.js`, `ahp.js` (özvektör + CR + otomatik onarım), `topsis.js` (TOPSIS + WSM/SAW + Spearman $\rho$ + Türkçe gerekçe), `sensitivity.js` ve `engine.js` modüllerinin kodlanması.
- **İP-3 Arayüz ve Entegrasyon:** Sıfır bağımlılıklı REST API (`server.js`) ile son kullanıcı dostu 3 ana sekme (`Ev Bul`, `Harita & Kıyasla` — Leaflet/OpenStreetMap + çevrimdışı SVG, `İlan Ekle`) ve akademik kontrol/sunum için ayrılmış `Analiz Paneli` (AHP matrisi, Duyarlılık Analizi, İP-4 Doğrulama) geliştirilmiştir.
- **İP-4 Pilot Test ve Değerlendirme:** `tests/core.test.js` birim testleri ve `src/cli/validate.js` üzerinden 20 senaryoluk pilot testin çalıştırılması, ölçüm metriklerinin raporlanması.

### 9. Proje Takvimi ve Risk Planı (B Planı)

| Aşama / Dönem | İş Paketi | Yapılan Temel Faaliyetler | Sorumlu Üye(ler) | Somut Çıktı |
| :--- | :--- | :--- | :--- | :--- |
| 1. Aşama | İP-1: Fikir, Kapsam ve Veri Hazırlığı | Kriter seti, 4 Eskişehir kampüsü, 40 anonim ilan ve 4 profilin oluşturulması | Sıla Alagöz, Süleyman Çağrı Arı | `src/data/*.json` ve sistem mimarisi |
| 2. Aşama | İP-2: Matematiksel Model Geliştirme | Haversine, AHP (CR + onarım), TOPSIS, WSM/SAW ve Duyarlılık algoritmalarının yazılması | Süleyman Çağrı Arı | `src/core/*.js` çekirdek kütüphanesi |
| 3. Aşama | İP-3: Arayüz ve Sistem Entegrasyonu | HTTP REST API, son kullanıcı ekranları, OpenStreetMap + SVG harita, Koyu Mod ve TR/EN | Kerem Alagöz, Süleyman Çağrı Arı | Çalışan uçtan uca web prototipi |
| 4. Aşama | İP-4: Pilot Test ve Doğrulama | 8 birim testi + 20 Eskişehir pilot senaryosu koşumu, tutarlılık ve hız ölçümleri | Sıla Alagöz, Kerem Alagöz | `validation_results.json` ve test raporu |
| 5. Aşama | Kapanış, Git ve Sunum | PDF rapor, PDF/LaTeX sunum, README ve sınıf içi canlı demo hazırlığı | Tüm Ekip | GitHub deposu, PDF rapor ve sunum |

**Teknik Riskler ve B Planı:**
1. *Risk:* Canlı sunum sırasında harita veya dış API servislerinin internet kesintisi nedeniyle çalışmaması.  
   **B Planı:** Harici harita/API çağrısı yerine coğrafi projeksiyonlu **yerel saf SVG harita** ve **sıfır bağımlılıklı yerel JSON veri havuzu** kullanılmıştır; uygulama internetsiz ortamda %100 çalışır.
2. *Risk:* Kullanıcının AHP matrisinde döngüsel çelişkili ($CR \ge 0.10$) tercihler girmesi nedeniyle ağırlıkların güvenilmez hale gelmesi.  
   **B Planı:** Sistem tutarsız ikili çifti otomatik tespit eder ve tek tıkla **"Tutarsızlığı Otomatik Düzelt"** (`repairMatrix`) algoritmasıyla $CR < 0.10$ seviyesine indirger; ayrıca alternatif **"Hızlı Kaydırıcı"** modu sunar.

### 10. Beklenen Çıktılar, Gerçekleşen Ölçümler ve Gelecek Potansiyeli
**Somut Çıktılar:** Çalışan web prototipi (`src/server.js`), eksiksiz Git deposu, otomatik test paketi (`node --test`), İP-4 doğrulama raporu (`docs/validation_results.json`) ve sunum taslağı.

**Gerçekleşen İP-4 Ölçüm Sonuçları (`node src/cli/validate.js` & `node --test`):**
- **Birim & Entegrasyon Testleri:** `8 / 8` başarılı
- **20 Pilot Senaryo Başarısı:** `20 / 20 (%100)`
- **AHP Tutarlılık Yakalama & Onarım Başarısı:** `%100` (tutarsız matrisler `CR=0.8582 → 0.0124` ve `CR=0.6543 → 0.0073` olarak onarılmıştır)
- **Sert Kısıt İhlali:** `0` (bütçe, mesafe, bina yaşı ve tür filtreleri %100 korunmuştur)
- **TOPSIS vs. WSM (SAW) Ortalama Spearman Korelasyonu ($\rho$):** `0.7867` *(iki farklı MCDA yöntemi arasında güçlü pozitif uyum; kalan ~%21 sıra ayrışması TOPSIS'in uç değerleri cezalandırma özelliğinden kaynaklanmaktadır)*
- **Ortalama Senaryo İşlem Süresi:** `1.43 ms`

**TÜBİTAK 2209-A / Erasmus+ Potansiyeli:**
RentWise prototipi, açık belediye/OpenStreetMap toplu taşıma durak verileri ve öğrenci yurt yaşam memnuniyeti anketleriyle birleştirilerek **TÜBİTAK 2209-A Üniversite Öğrencileri Araştırma Projeleri** kapsamında "Yapay Zekâ ve Çok Kriterli Karar Verme Destekli Akıllı Öğrenci Barınma Rehberi" başlığıyla kolayca büyütülebilir. Ayrıca Erasmus+ hareketliliğiyle gelen uluslararası öğrencilerin yabancı bir şehirde şeffaf ve güvenli barınma seçimi yapmasına yardımcı olan dijital gençlik/uyum aracına dönüştürülmeye son derece uygundur.

---

## Teslim Öncesi Hızlı Öz-Kontrol Listesi
1. **Gerçekçilik:** Ücretsiz/açık ve sıfır bağımlılıklı araçlarla (Node.js + saf SVG) tamamlandı. ✅
2. **Analitik Katkı:** CRUD ötesinde AHP özvektör analizi, CR onarımı, TOPSIS, WSM/Spearman ve Duyarlılık Analizi içeriyor. ✅
3. **İnsan Kontrolü ve Etik:** Tutarsızlık uyarısı, insan onaylı düzeltme, %100 anonim veri ve etik sorumluluk bildirimi mevcut. ✅
4. **Ölçülebilirlik:** 8 birim testi ve 20 pilot senaryo üzerinde %100 başarı, 0 kısıt ihlali ve $\rho = 0.7867$ ölçüldü. ✅
5. **Sürdürülebilirlik:** TÜBİTAK 2209-A ve Erasmus+ projelerine taşınabilecek modüler mimariye sahip. ✅
