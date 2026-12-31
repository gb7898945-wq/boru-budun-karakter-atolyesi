// İç içe geçmeyi önleme: kalçada asılı parçalar (kın, yay, sadak) bacağa ya da eteğe değince dışa açılır.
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
  if (parcalar.length) karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh || !(m.name === 'govde' || m.name.startsWith('giysi'))) return;
    const P = m.geometry.attributes.position, I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight;
    const secili = [];
    for (const i of new Set(m.geometry.index.array)) {
      if (P.getY(i) > sinir) continue;
      let k = 0; for (let j=1;j<4;j++) if (W.getComponent(i,j) > W.getComponent(i,k)) k = j;
      if (!/^(ustKol|onKol|el)/.test(kemikler[I.getComponent(i,k)].name)) secili.push(i);
    }
    const adim = Math.max(1, Math.floor(secili.length / 2500)); // yoğun ağda seyreltilir
    kaynak.push({ m, ix: secili.filter((_, i) => i % adim === 0) });
  });
  return { parcalar, kaynak, imza: null };
}

export function carpismaUygula(karakter) {
  if (!hazir.has(karakter)) hazir.set(karakter, hazirla(karakter));
  const h = hazir.get(karakter); if (!h.parcalar.length) return;
  const imza = karakter.iskelet.bones.map(b => b.quaternion.toArray().map(x => x.toFixed(3)).join()).join();
  if (imza === h.imza) return;
  h.imza = imza;
  karakter.grup.updateMatrixWorld(true);
  const ters = karakter.kemik('kalca').matrixWorld.clone().invert(), v = v3(), noktalar = [];
  for (const { m, ix } of h.kaynak) for (const i of ix) {
    v.fromBufferAttribute(m.geometry.attributes.position, i); m.applyBoneTransform(i, v);
    noktalar.push(v.clone().applyMatrix4(m.matrixWorld).applyMatrix4(ters));
  }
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
  return h.parcalar.map(p => Math.round(p.aci * 180 / Math.PI));
}
