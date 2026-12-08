/**
 * RentWise değerlendirme kriterleri ve sabit yön tanımları.
 * @module core/criteria
 */

export const CRITERIA = [
  {
    key: 'cost',
    label: 'Aylık Toplam Maliyet',
    shortLabel: 'Maliyet',
    unit: 'TL',
    direction: 'min',
    description: 'Kira ve aidat toplamı (düşük olması tercih edilir).'
  },
  {
    key: 'distance',
    label: 'Kampüse Mesafe',
    shortLabel: 'Mesafe',
    unit: 'km',
    direction: 'min',
    description: 'Kampüs merkezine Haversine kuş uçuşu mesafesi (düşük olması tercih edilir).'
  },
  {
    key: 'transit',
    label: 'Ulaşım Erişimi',
    shortLabel: 'Ulaşım',
    unit: '/10',
    direction: 'max',
    description: 'Metro, metrobüs, tramvay ve otobüs hatlarına erişim puanı.'
  },
  {
    key: 'comfort',
    label: 'Yaşam Konforu',
    shortLabel: 'Konfor',
    unit: '/10',
    direction: 'max',
    description: 'Eşya durumu, ferahlık, ısıtma ve ortak/özel alan kalitesi.'
  },
  {
    key: 'neighborhood',
    label: 'Çevre ve Olanaklar',
    shortLabel: 'Çevre',
    unit: '/10',
    direction: 'max',
    description: 'Güvenlik, market, kütüphane ve sosyal olanaklara yakınlık.'
  },
  {
    key: 'buildingAge',
    label: 'Bina Yaşı',
    shortLabel: 'Bina Yaşı',
    unit: 'yıl',
    direction: 'min',
    description: 'Yapı yaşı; düşük değer daha yeni ve yönetmelik uyumlu bina anlamına gelir.'
  }
];

export const CRITERIA_KEYS = CRITERIA.map((c) => c.key);
