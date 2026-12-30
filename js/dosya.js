// Kaydetme, yükleme, dışa aktarma
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { AYARLAR, varsayilan } from './govde.js?v=8';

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
  return { ayar, ekipman: { kilic: !!v?.ekipman?.kilic, kalkan: !!v?.ekipman?.kalkan } };
}
export const kaydet = (a, e) => localStorage.setItem(KAYIT, paket(a, e));
export const kayitOku = () => JSON.parse(localStorage.getItem(KAYIT));
export const jsonIndir = (a, e) => indir(paket(a, e), 'karakter.json', 'application/json');
export const glbIndir = (grup, hata) => new GLTFExporter().parse(grup, v => indir(v, 'karakter.glb', 'model/gltf-binary'), hata, { binary: true });
