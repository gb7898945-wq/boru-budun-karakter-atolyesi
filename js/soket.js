// Ekipman bağlantı noktaları. Her donanım parçası buradaki adlardan birine takılır.
// Bel çevresindeki noktalar giyilen kıyafeti ölçer ve parçayı kıyafetin dışında tutar.
import * as THREE from 'three';

// aci: bel çevresindeki yer (0 = ön, +90° = karakterin solu). pay: tenden uzaklık.
// kalinlik: parçanın yarı kalınlığı. sarkma: parçanın belden aşağı indiği, kıyafeti ölçülen yükseklik.
export const SOKETLER = {
  sagEl:     { kemik: 'elSag' },
  solOnKol:  { kemik: 'onKolSol' },
  bas:       { kemik: 'bas' },
  sirt:      { kemik: 'gogus' }, // şimdilik boş; sırtta taşınan parçalar için
  belOn:     { kemik: 'kalca', aci: 0,             pay: .006, kalinlik: .006, sarkma: 0,   y: 0,    z: 0 },
  onSolKalca:{ kemik: 'kalca', aci: Math.PI * .3,  pay: .06,  kalinlik: .028, sarkma: .22, y: -.14, z: 0 },   // kın
  solKalca:  { kemik: 'kalca', aci: Math.PI / 2,   pay: .08,  kalinlik: .04,  sarkma: .22, y: -.08, z: -.05 }, // yay
  sagKalca:  { kemik: 'kalca', aci: -Math.PI / 2,  pay: .11,  kalinlik: .07,  sarkma: .3,  y: -.17, z: -.03 }  // sadak
};

const v3 = (x,y,z) => new THREE.Vector3(x,y,z);
const ADIM = .02;

// Kıyafet ağlarını yatay düzlemlerle keser; her yükseklikte 48 yöndeki en dış yarıçapı bulur
function kumasOlc(karakter, yUst, yAlt, merkezZ) {
  const katlar = [];
  for (let y = yUst; y >= yAlt - 1e-6; y -= ADIM) katlar.push({ y, r: new Float32Array(48) });
  const kemikler = karakter.iskelet.bones;
  karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh || !m.name.startsWith('giysi')) return;
    const G = m.geometry, P = G.attributes.position, I = G.attributes.skinIndex, W = G.attributes.skinWeight, ix = G.index;
    // Kol köşeleri sayılmaz (kol yeni bel hizasında durabilir)
    const kol = Array.from({ length: P.count }, (_, i) => {
      let k = 0; for (let j=1;j<4;j++) if (W.getComponent(i,j) > W.getComponent(i,k)) k = j;
      return /^(ustKol|onKol|el)/.test(kemikler[I.getComponent(i,k)].name);
    });
    for (let t=0;t<ix.count;t+=3) {
      const u = [ix.getX(t), ix.getX(t+1), ix.getX(t+2)];
      if (u.some(i => kol[i])) continue;
      const q = u.map(i => v3().fromBufferAttribute(P, i));
      const enAz = Math.min(q[0].y, q[1].y, q[2].y), enCok = Math.max(q[0].y, q[1].y, q[2].y);
      for (const kat of katlar) {
        if (kat.y < enAz || kat.y > enCok) continue;
        const kesen = [];
        for (let e=0;e<3;e++) { const a = q[e], b = q[(e+1)%3]; if ((a.y - kat.y) * (b.y - kat.y) <= 0 && a.y !== b.y) kesen.push(a.clone().lerp(b, (kat.y - a.y) / (b.y - a.y))); }
        if (kesen.length < 2) continue;
        for (let n=0;n<=6;n++) {
          const p = kesen[0].clone().lerp(kesen[1], n/6), i = (Math.round(Math.atan2(p.x, p.z - merkezZ) / (Math.PI*2) * 48) + 48) % 48;
          kat.r[i] = Math.max(kat.r[i], Math.hypot(p.x, p.z - merkezZ));
        }
      }
    }
  });
  return katlar;
}

// Kıyafet eklendikten SONRA kurulur
export function soketKur(karakter) {
  const { bas, bel, s } = karakter.olcu;
  const katlar = kumasOlc(karakter, bel.y + ADIM, bel.y - .3*s - ADIM, bel.z);
  const sira = q => ((Math.round(q / (Math.PI*2) * 48) % 48) + 48) % 48;
  // q yönünde, belden "sarkma" kadar aşağıya dek kıyafetin en dış yarıçapı (kıyafet yoksa 0)
  const kumas = (q, sarkma, genislik) => {
    let r = 0;
    for (const k of katlar) {
      if (k.y < bel.y - sarkma*s - ADIM) continue;
      for (let d=-genislik; d<=genislik; d++) r = Math.max(r, k.r[(sira(q) + d + 48) % 48]);
    }
    return r;
  };
  // Bel çevresinde nokta. taban: parçanın merkez yarıçapı hiçbir zaman kıyafetin altında kalmaz
  const belde = (q, pay = .006, kalinlik = .006, sarkma = 0, genislik = 1) => {
    const u = Math.max(bel.yari[sira(q)] + pay, kumas(q, sarkma, genislik) + kalinlik);
    return v3(Math.sin(q)*u, bel.y, bel.z + Math.cos(q)*u);
  };
  // Bağlantı noktasına, kemiğe bağlı boş grup açar
  const tak = ad => {
    const t = SOKETLER[ad], kemik = karakter.kemik(t.kemik), g = new THREE.Group();
    g.name = 'soket-' + ad; kemik.add(g);
    let yer = null;
    if (ad === 'sagEl') g.position.copy(karakter.avuc);
    else if (ad === 'solOnKol') g.position.copy(karakter.onKol);
    else if (ad === 'bas') yer = v3(0, bas.y, bas.z);
    else if (ad === 'sirt') { const k = kemik.getWorldPosition(v3()); yer = v3(0, k.y, bel.z - bel.yari[24] - .03); }
    else { const p = belde(t.aci, t.pay, t.kalinlik, t.sarkma, 2); yer = v3(p.x, p.y + t.y*s, p.z + t.z); }
    if (yer) g.position.copy(yer).sub(kemik.getWorldPosition(v3()));
    return g;
  };
  return { tak, belde };
}
