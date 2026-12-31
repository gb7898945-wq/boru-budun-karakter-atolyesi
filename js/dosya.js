// Kaydetme, yükleme, dışa aktarma
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import * as TextureUtils from 'three/addons/utils/WebGLTextureUtils.js';
import { PARCALAR } from './ekipman.js?v=36';
import { AYARLAR, varsayilan, KOSE_SAYISI } from './govde.js?v=33';

const KAYIT = 'boru-budun-karakter';
const paket = (ayar, ekipman) => JSON.stringify({ surum: 1, ayar, ekipman }, null, 1);

function indir(veri, ad, tur) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([veri], { type: tur })); a.download = ad; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// Dışarıdan gelen veriyi sınırlar içinde çözer
export function coz(v) {
  const ayar = varsayilan();
  for (const [ad,,min,max] of Object.values(AYARLAR).flat()) {
    const n = Number(v?.ayar?.[ad]);
    if (Number.isFinite(n)) ayar[ad] = Math.min(max, Math.max(min, n));
  }
  ayar.cinsiyet = Number(v?.ayar?.cinsiyet) === 1 ? 1 : 0;
  const sinir = (x, a, b) => Math.min(b, Math.max(a, Number(x) || 0));
  if (Array.isArray(v?.ayar?.boya)) ayar.boya = v.ayar.boya.slice(0, 100).filter(d => Number.isInteger(d?.v) && d.v >= 0 && d.v < 19158 && typeof d.k === 'string' && [d.r, d.m].every(Number.isFinite)).map(d => ({ v: d.v, k: d.k, r: d.r, m: d.m, a: !!d.a }));
  if (Array.isArray(v?.ayar?.duzen)) ayar.duzen = v.ayar.duzen.slice(0, 100)
    .filter(d => Number.isInteger(d?.v) && d.v >= 0 && d.v < KOSE_SAYISI)
    .map(d => ({ v: d.v, r: sinir(d.r, .15, 2), m: sinir(d.m, -.6, .6), a: !!d.a }));
  if ([0, 1, 2].includes(v?.ayar?.ayrinti)) ayar.ayrinti = v.ayar.ayrinti; // yoksa varsayılan (Düşük)
  ayar.siklik = [1, 2].includes(v?.ayar?.siklik) ? v.ayar.siklik : 0;
  return { ayar, ekipman: { tohum: sinir(v?.ekipman?.tohum, 1, 999999), ...Object.fromEntries(PARCALAR.map(([ad]) => [ad, !!v?.ekipman?.[ad]])) } };
}
export const kaydet = (a, e) => localStorage.setItem(KAYIT, paket(a, e));
export const kayitOku = () => JSON.parse(localStorage.getItem(KAYIT));
export const jsonIndir = (a, e) => indir(paket(a, e), 'karakter.json', 'application/json');
export const glbIndir = (grup, hata) => new GLTFExporter().setTextureUtils(TextureUtils).parse(grup, v => indir(v, 'karakter.glb', 'model/gltf-binary'), hata, { binary: true });
