// İç içe geçmeyi önleme: kalçada asılı parçalar (kın, yay, sadak) bacağa ya da eteğe değince dışa açılır.
// Kılıç kabzasından sapar, kalkan ön koldan dışa kayar.
// Poz uygulanmış ten ve giysi köşeleri ölçülür; poz değişmediyse yeniden hesaplanmaz.
import * as THREE from 'three';
import { SOKETLER } from './soket.js?v=36';

const ADLAR = ['onSolKalca', 'solKalca', 'sagKalca'];
const DILIM = .05, PAY = .008, EN_COK = .9; // dilim yüksekliği, boşluk, en büyük açılma (radyan)
const hazir = new WeakMap();
const v3 = () => new THREE.Vector3();

// Parçanın biçimi: her yükseklik diliminde iç yüzü ve genişliği (üst noktaya göre)
function bicim(g, n, yan) {
  const q0 = g.quaternion.clone(), p0 = g.position.clone(), noktalar = [];
  g.children.forEach(m => {
    if (!m.isMesh) return;
    m.updateMatrix();
    const P = m.geometry.attributes.position, ix = m.geometry.index;
    const al = i => v3().fromBufferAttribute(P, ix ? ix.getX(i) : i).applyMatrix4(m.matrix).applyQuaternion(q0);
    for (let t=0; t<(ix ? ix.count : P.count); t+=3) {
      const a = al(t), b = al(t+1), c = al(t+2);
      const k = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / .025));
      for (let i=0;i<=k;i++) for (let j=0;j<=k-i;j++)
        noktalar.push(a.clone().addScaledVector(b.clone().sub(a), i/k).addScaledVector(c.clone().sub(a), j/k));
    }
  });
  const tepe = Math.max(...noktalar.map(p => p.y)), ust = v3().set(0, tepe, 0), dilim = [];
  for (const p of noktalar) {
    const i = Math.floor((tepe - p.y) / DILIM), o = p.dot(n), t = p.dot(yan);
    const d = dilim[i] ??= { ic: Infinity, t0: Infinity, t1: -Infinity };
    d.ic = Math.min(d.ic, o); d.t0 = Math.min(d.t0, t); d.t1 = Math.max(d.t1, t);
  }
  return { g, q0, p0, ust, dilim, n, yan, aci: 0 };
}

function hazirla(karakter) {
  const parcalar = [];
  for (const ad of ADLAR) {
    const g = karakter.grup.getObjectByName('soket-' + ad); if (!g) continue;
    const a = SOKETLER[ad].aci;
    parcalar.push(bicim(g, v3().set(Math.sin(a), 0, Math.cos(a)), v3().set(Math.cos(a), 0, -Math.sin(a))));
  }
  // Ölçülecek köşeler: ten ve giysi; kollar ve üst beden sayılmaz
  const kaynak = [], kemikler = karakter.iskelet.bones, sinir = karakter.olcu.bel.y + .05;
  const eldekiler = {};
  for (const ad of ['sagEl', 'solOnKol']) { const g = karakter.grup.getObjectByName('soket-' + ad); if (g?.children.length) eldekiler[ad] = { g, p0: g.position.clone(), q0: g.quaternion.clone() }; }
  if (parcalar.length || eldekiler.sagEl || eldekiler.solOnKol) karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh || !(m.name === 'govde' || m.name.startsWith('giysi'))) return;
    const P = m.geometry.attributes.position, I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight;
    const tum = [...new Set(m.geometry.index.array)];
    const adim = Math.max(1, Math.floor(tum.length / 3500)); // yoğun ağda seyreltilir
    const ix = tum.filter((_, i) => i % adim === 0), bilgi = ix.map(i => {
      let k = 0; for (let j=1;j<4;j++) if (W.getComponent(i,j) > W.getComponent(i,k)) k = j;
      const ad = kemikler[I.getComponent(i,k)].name, kol = /^(ustKol|onKol|el)/.test(ad);
      return { sagKol: kol && ad.endsWith('Sag'), solKol: kol && ad.endsWith('Sol'), asili: !kol && P.getY(i) <= sinir };
    });
    kaynak.push({ m, ix, bilgi });
  });
  return { parcalar, eldekiler, kaynak, imza: null };
}

// Kılıç: namlu (kabzadan uca bir doğru) köşelere değiyorsa kabza çevresinde uzaklaşır
function kilicSaptir({ g, p0, q0 }, koseler) {
  const BOY = .8, KALIN = .025, q = q0.clone(), yon = v3(), fark = v3(), eksen = v3();
  const degen = () => { // en derine giren köşe
    yon.set(0,0,1).applyQuaternion(q);
    let en = null, say = 0;
    for (const k of koseler) {
      fark.subVectors(k, p0);
      const s = fark.dot(yon); if (s < .12 || s > BOY) continue;
      const uzak = fark.addScaledVector(yon, -s).length(); // eksenden köşeye
      if (uzak < KALIN) { say++; if (!en || (KALIN - uzak) / s > en.aci) en = { aci: (KALIN - uzak) / s, it: fark.clone().negate() }; }
    }
    return { en, say };
  };
  const once = degen().say; let son = once, toplam = 0;
  for (let n=0; n<12 && son && toplam < 1; n++) {
    const { en } = degen(); if (!en) break;
    if (en.it.lengthSq() < 1e-8) en.it.set(0,1,0);
    const aci = Math.max(.05, en.aci); toplam += aci;
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(eksen.crossVectors(yon, en.it).normalize(), aci));
    son = degen().say;
  }
  if (son > once) { q.copy(q0); son = once; }
  g.quaternion.copy(q);
  return [once, son];
}

// Kalkan: yassı diske giren köşe varsa disk kendi dış yüzü yönünde kayar
function kalkanKaydir({ g, p0, q0 }, koseler) {
  const disk = g.children[0].geometry.parameters.radiusTop, ters = q0.clone().invert();
  const yerel = koseler.map(k => k.clone().sub(p0).applyQuaternion(ters)).filter(k => Math.hypot(k.x, k.z) < disk);
  const say = kay => yerel.filter(k => k.y + kay > -.02 && k.y + kay < .012).length;
  let kay = 0, enAz = say(0);
  const once = enAz;
  for (let d=.01; d<=.121 && enAz; d+=.01) { const n = say(d); if (n < enAz) { enAz = n; kay = d; } }
  g.position.copy(p0).add(v3().set(0, -kay, 0).applyQuaternion(q0));
  return [once, enAz];
}

export function carpismaUygula(karakter) {
  if (!hazir.has(karakter)) hazir.set(karakter, hazirla(karakter));
  const h = hazir.get(karakter); if (!h.parcalar.length && !h.eldekiler.sagEl && !h.eldekiler.solOnKol) return;
  const imza = karakter.iskelet.bones.map(b => b.quaternion.toArray().map(x => x.toFixed(3)).join()).join();
  if (imza === h.imza) return;
  h.imza = imza;
  karakter.grup.updateMatrixWorld(true);
  const ters = karakter.kemik('kalca').matrixWorld.clone().invert(), v = v3(), noktalar = [];
  const dunya = [];
  for (const { m, ix, bilgi } of h.kaynak) ix.forEach((i, n) => {
    v.fromBufferAttribute(m.geometry.attributes.position, i); m.applyBoneTransform(i, v);
    const p = v.clone().applyMatrix4(m.matrixWorld); dunya.push({ p, ...bilgi[n] });
    if (bilgi[n].asili) noktalar.push(p.clone().applyMatrix4(ters));
  });
  // Bir soketin kemiğine göre köşeler (o elin kendi kolu hariç)
  const yerel = (g, haric) => { const t = g.parent.matrixWorld.clone().invert(); return dunya.filter(d => !d[haric]).map(d => d.p.clone().applyMatrix4(t)); };
  const sonuc = {};
  if (h.eldekiler.sagEl) sonuc.kilic = kilicSaptir(h.eldekiler.sagEl, yerel(h.eldekiler.sagEl.g, 'sagKol'));
  if (h.eldekiler.solOnKol) sonuc.kalkan = kalkanKaydir(h.eldekiler.solOnKol, yerel(h.eldekiler.solOnKol.g, 'solKol'));
  const r = v3();
  for (const p of h.parcalar) {
    const tepe = p.p0.clone().add(p.ust);
    let egim = 0;
    for (const nokta of noktalar) {
      r.subVectors(nokta, tepe);
      const derin = -r.y; if (derin < .1) continue;
      const d = p.dilim[Math.floor(derin / DILIM)]; if (!d) continue;
      const t = r.dot(p.yan); if (t < d.t0 - .015 || t > d.t1 + .015) continue;
      const tasma = r.dot(p.n) + PAY - d.ic;
      if (tasma > 0) egim = Math.max(egim, tasma / derin);
    }
    // Parça üst ucundan dışa döner
    const q = new THREE.Quaternion().setFromAxisAngle(v3().set(0,-1,0).cross(p.n).normalize(), Math.min(EN_COK, Math.atan(egim)));
    p.g.quaternion.copy(q).multiply(p.q0);
    p.g.position.copy(p.p0).sub(tepe).applyQuaternion(q).add(tepe);
    p.aci = Math.min(EN_COK, Math.atan(egim));
  }
  sonuc.asili = h.parcalar.map(p => Math.round(p.aci * 180 / Math.PI));
  return sonuc;
}
