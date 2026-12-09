# RentWise — Sunum Taslağı ve Canlı Demo Akışı

**Önerilen Süre:** 8–10 dakika (5–6 dk slaytlar + 3 dk canlı demo)  
**Proje Ekibi:** Süleyman Çağrı Arı, Kerem Alagöz, Sıla Alagöz

---

## Slayt 1 — Kapak
- **Başlık:** **RentWise**
- **Alt Başlık:** Üniversite Öğrencileri İçin AHP + TOPSIS Tabanlı Çok Kriterli Ev ve Yurt Karar Destek Sistemi
- **Ekip:** Süleyman Çağrı Arı · Kerem Alagöz · Sıla Alagöz | Aralık 2026
- **GitHub:** `https://github.com/Nitenshi/rentwise`

## Slayt 2 — Günlük Hayat Problemi (Neden RentWise?)
- Öğrenciler her dönem başında **birbiriyle çelişen** 6 kritik soruyla karşılaşıyor: *Ucuz mu olsun, kampüse yakın mı, metroya kolay mı, bina yeni (deprem güvenli) mi, konforlu mu?*
- Klasik ilan siteleri sadece "Fiyata Göre Sırala" yapıyor; ucuz ama kampüsten 18 km uzakta ve 30 yıllık bir daireyi en üste koyuyor.
- Düz yapay zeka sohbetlerine sorulduğunda ise matematiksel tutarlılık yok ve halüsinasyon riski var.

## Slayt 3 — Proje Amacı, Hedef Kitle ve Kapsam
- **Hedef Kitle:** Eskişehir'deki üniversite öğrencileri (prototipte 4 gerçek kampüs: ESOGÜ Meşelik, Anadolu Üniversitesi Yunus Emre, ESTÜ İki Eylül, ESOGÜ Bademlik ve 40 anonim Eskişehir mahalle ilanı).
- **Kapsam Sınırı:** Kişisel veri (isim, telefon, kapı no) tutulmaz; tamamen anonim ve karar destek odaklıdır.

## Slayt 4 — Sistem Mimarisi ve Özgün Değer
- **Akış:** Kampüs & Kısıtlar → Haversine Mesafe → AHP Ağırlık & Tutarlılık Kontrolü ($CR < 0.10$) → TOPSIS Sıralama → Açıklanabilir Karar + Duyarlılık Analizi.
- **Özgün Değer:**
  1. Sıfır dış bağımlılık (internetsiz bile %100 çalışır).
  2. Tutarsız kullanıcı tercihini yakalayıp tek tıkla onarma.
  3. "Neden 1. sırada?" sorusunu kriter bazlı açıklayan şeffaf skorlama.

## Slayt 5 — Matematiksel Model 1: Haversine & AHP
- **Haversine:** Gerçek enlem-boylamdan kampüse kuş uçuşu mesafe (km) ve tahmini ulaşım süresi (dk).
- **AHP (Saaty 1–9):** İkili karşılaştırma matrisinden güç yöntemiyle ağırlık vektörü $w$, $\lambda_{\max}$, $CI$ ve $CR = CI / RI$ ($n=6 \Rightarrow RI = 1.24$).
- $CR < 0.10$ ise tutarlı; $CR \ge 0.10$ ise en çelişkili ikili çifti işaretleyip otomatik onarım!

## Slayt 6 — Matematiksel Model 2: TOPSIS & Duyarlılık Analizi
- **TOPSIS:** L2 vektör normalizasyonu → Pozitif İdeal ($A^+$) ve Negatif İdeal ($A^-$) uzaklıkları → Göreceli yakınlık $C_i^* = S_i^- / (S_i^+ + S_i^-)$.
- **Duyarlılık Analizi:** Bir kriterin ağırlığı %5'ten %60'a çıktığında ilk 5 sırasının değiştiği **Rank Reversal** eşiğini görselleştirir.

## Slayt 7 — İş Paketleri ve Ekip Dağılımı
- **İP-1 (Sıla Alagöz & Süleyman Çağrı Arı):** Kriter tanımı, 4 Eskişehir kampüsü, 40 anonim ilan ve 4 profil veri seti.
- **İP-2 (Süleyman Çağrı Arı):** Haversine, AHP (CR kontrolü + onarım), TOPSIS, WSM/SAW ve Duyarlılık çekirdek motoru.
- **İP-3 (Kerem Alagöz & Süleyman Çağrı Arı):** REST API, son kullanıcı dostu arayüz (Koyu Mod, TR/EN), Leaflet/OpenStreetMap + çevrimdışı SVG harita.
- **İP-4 (Sıla Alagöz & Kerem Alagöz):** 8 birim testi, 20 senaryoluk Eskişehir pilot doğrulama, rapor ve sunum hazırlığı.

## Slayt 8 — İP-4 Pilot Test ve Doğrulama Sonuçları
- **8 / 8** birim & entegrasyon testi geçti (`node --test`).
- **20 / 20 (%100)** pilot senaryo başarıyla doğrulandı (`node src/cli/validate.js`).
- **%100** AHP tutarsızlık yakalama & onarım başarısı (`CR=0.8582 → 0.0124`).
- **0** sert kısıt ihlali.
- **0.7867** ortalama TOPSIS–WSM Spearman $\rho$ korelasyonu.
- **1.43 ms** ortalama değerlendirme süresi.

## Slayt 9 — Etik, KVKK ve Risk B Planı
- **KVKK:** Telefon, ad, kimlik, açık kapı numarası yok; karar destek şeffaflık bildirimi her ekranda sabit.
- **B Planı:** Harici API/harita kesilse bile yerel SVG harita ve yerel JSON havuzuyla kesintisiz çalışma.

## Slayt 10 — Gelecek Potansiyeli (TÜBİTAK 2209-A & Erasmus+)
- Açık belediye/OSM durak verileri ve öğrenci anketleriyle **TÜBİTAK 2209-A** projesine dönüşüm.
- Erasmus+ ile gelen uluslararası öğrenciler için çok dilli barınma rehberi potansiyeli.

## Slayt 11 — Canlı Demo (3 Dakikalık Adım Adım Senaryo)
*(Sunum sırasında tarayıcıda `http://localhost:3000` açılır)*
1. **Ev Bul — Kampüs & Profil Değişimi (30 sn):** `ESOGÜ Meşelik` seçiliyken `En Ekonomik` ve `Yeni & Konforlu` haplarına tıklayıp 1. sıradaki önerinin ve doğal Türkçe açıklamanın nasıl değiştiğini gösterin.
2. **Harita & Kıyasla (45 sn):** `Harita & Kıyasla` sekmesinde gerçek Eskişehir OpenStreetMap haritası üzerinde 2/4/7 km halkalarını, renkli pinleri ve yan yana kıyaslama tablosunu gösterin.
3. **Analiz Paneli — AHP Tutarsızlık & Duyarlılık (45 sn):** Sağ üstten `Analiz Paneli`'ni açın → **"Örnek Tutarsızlık Testi Yükle"** butonuna basın → Kırmızı `CR >= 0.10` uyarısını gösterip **"Tutarsızlığı Otomatik Düzelt"** ile CR'nin `< 0.10`'a düştüğünü canlı izletin; ardından `Duyarlılık Analizi` sekmesindeki rank reversal çizgilerini gösterin.
4. **İlan Ekle & Doğrulama (30 sn):** `İlan Ekle` sekmesinden Eskişehir'de bir mahalle seçip yeni ilan ekleyin, `Ev Bul` sıralamasına girdiğini ve son olarak `Analiz Paneli > Doğrulama & Metrikler` sekmesinde 20/20 test tablosunu gösterin.

## Slayt 12 — Teşekkür & Sorular
- GitHub Deposu & Canlı Prototip: `RentWise`
- Sorularınız için teşekkür ederiz!
