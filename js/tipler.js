// Göktürk hazır beden tipleri. Tasarım yorumudur: döneme ait ölçülmüş beden verisi yoktur.
import { varsayilan, cinsiyetSec } from './govde.js?v=41';

const KAGANLIK_1 = 'I. Göktürk Kağanlığı (552–630)';
const FETRET = 'Fetret: Tang egemenliği (630–682)';
const KAGANLIK_2 = 'II. Göktürk Kağanlığı (682–744)';

// Tiplerin kıyafet ve donanımı (PARCALAR adları). Dönemden esinli tasarım yorumudur.
// Kalkanın kanıtı zayıf olduğu için hiçbir tipe verilmez.
const GIYIM = ['kaftan','ayakkabi'];
const TAKIM = {
  'Demirci': ['giysi','kemer'],
  'Atlı okçu': [...GIYIM,'kemer','yay','sadak'],
  'Katun': [...GIYIM,'kemer'],
  'Genç er': [...GIYIM,'kemer','yay','sadak'],
  'Çoban kadın': GIYIM,
  'Aksakal': GIYIM,
  'Kağan': [...GIYIM,'kemer','kilic'],
  'Alp (zırhlı savaşçı)': [...GIYIM,'migfer','kemer','kilic','yay','sadak'],
  'Bilge danışman': [...GIYIM,'kemer']
};
// Tipin takımı; önceki donanım kaldırılır, desen numarası korunur
export const tipDonanimi = (eski, tip) => ({ tohum: eski.tohum, ...Object.fromEntries(TAKIM[tip.ad].map(p => [p, true])) });

export const TIPLER = [
  { donem: KAGANLIK_1, ad: 'Demirci', cinsiyet: 0, ayar: { boy:171, kilo:45, kas:82, yas:36, koken:65, oOmuz:65, oGogus:65, oBoyun:68, oPazu:80, oBilek:75, kKol:80, kOnKol:85, kSirt:70, kOmuz:70 } },
  { donem: KAGANLIK_1, ad: 'Atlı okçu', cinsiyet: 0, ayar: { boy:172, kilo:30, kas:72, yas:26, koken:70, oOmuz:65, oBel:40, oUyluk:62, oBaldir:45, kSirt:80, kOmuz:72, kUyluk:70 } },
  { donem: KAGANLIK_1, ad: 'Katun', cinsiyet: 1, ayar: { boy:164, kilo:40, kas:40, yas:32, koken:85, oOmuz:48, oBel:45, oKalca:55 } },
  { donem: FETRET, ad: 'Genç er', cinsiyet: 0, ayar: { boy:170, kilo:18, kas:62, yas:19, koken:65, oGogus:40, oBel:35, oPazu:45, oBoyun:42 } },
  { donem: FETRET, ad: 'Çoban kadın', cinsiyet: 1, ayar: { boy:160, kilo:28, kas:60, yas:28, koken:60, oUyluk:55, oBaldir:60, oPazu:56, kKol:62 } },
  { donem: FETRET, ad: 'Aksakal', cinsiyet: 0, ayar: { boy:167, kilo:32, kas:35, yas:66, koken:65, oOmuz:42, oKarin:58, oPazu:40, oUyluk:40 } },
  { donem: KAGANLIK_2, ad: 'Kağan', cinsiyet: 0, ayar: { boy:176, kilo:55, kas:76, yas:42, koken:75, oOmuz:68, oGogus:68, oBoyun:65, oBel:56, oKarin:56 } },
  { donem: KAGANLIK_2, ad: 'Alp (zırhlı savaşçı)', cinsiyet: 0, ayar: { boy:178, kilo:45, kas:90, yas:30, koken:65, oOmuz:72, oGogus:72, oBoyun:70, oPazu:68, oUyluk:68, kGogus:70, kSirt:75 } },
  { donem: KAGANLIK_2, ad: 'Bilge danışman', cinsiyet: 0, ayar: { boy:169, kilo:28, kas:38, yas:60, koken:75, oOmuz:45, oGogus:45, oBel:48, oPazu:40 } }
];

// Göktürk yüzü: geniş yüz, belirgin elmacık, çekik göz. Balbal ve büstlerden esinli tasarım yorumudur.
export const GOKTURK_YUZ = { koken:75, yGozAcik:32, yGozUc:68, yPinar:72, yKapak:65, yElmacik:80, yKemer:45, yBurunSirt:58, yUstDudak:45, yCeneKemik:62, yAlin:45 };

// Atlı bozkır savaşçısı oranı: geniş omuz, derin göğüs, biraz kısa baldır. Ölçülmüş veri değil, tasarım yorumudur.
export const ATLI_ORAN = { pTip:60, pV:68, pGovdeD:62, pBaldirB:40, pUylukB:47 };

// Atlı okçu kası: sırt, omuz, ön kol ve uyluk öne çıkar. Tasarım yorumudur.
export const OKCU_KASI = { kTum:50, kSirt:85, kOmuz:80, kKol:65, kOnKol:82, kGogus:62, kKarin:68, kUyluk:78, kKalca:55, kBaldir:55 };

// Varsayılandan başlar; ağ ayrıntısı ve nokta düzenlemeleri korunur
export function tipUygula(eski, tip) {
  const yeni = varsayilan();
  cinsiyetSec(yeni, tip.cinsiyet);
  return Object.assign(yeni, tip.ayar, { ayrinti: eski.ayrinti, duzen: eski.duzen });
}
