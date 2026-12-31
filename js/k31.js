// K3.1 — omuz ve kalça için poza bağlı düzeltme. Eskiyle karşılaştırma: Poz sekmesindeki düğme ya da ?k31=eski
// Düzeltme morph'ları bir kez hazırlanır; her karede yalnız iki ağırlık güncellenir.
import * as THREE from 'three';

export const K31 = { acik: !/[?&]k31=eski/.test(globalThis.location?.search ?? '') };
// Köprücük + kürek kemiği ritmi: kol kalktıkça omuz kuşağının payı (oran, en çok radyan)
export const kopruAyari = () => K31.acik ? [.22, .27] : [.125, .16];

const YAN = [['Sol',1], ['Sag',-1]];
const V = () => new THREE.Vector3();
const yumusak = THREE.MathUtils.smoothstep;
// ad, kemik, uç kemik, etki yarıçapı (m), hacim payı, referans dönüş (derece, öne)
const DUZELT = [{ ad: 'kalca', kemik: 'uyluk', uc: 'baldir', R: .24, hacim: .8, don: -90 }];
// Not: omuz için morph ölçümde yarar sağlamadığından eklenmedi; omuz düzeltmesi köprücük ritmidir.

// Referans pozda, iki kemik arasında kalan köşeleri uç kemik ekseninden dışa iter; farkı dinlenme duruşuna çevirir
function fark(m, merkez, eksenA, eksenB, d, s) {
  const g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
  const B = m.skeleton.bones, v = V(), r = V(), yon = eksenB.clone().sub(eksenA).normalize();
  const M = B.map((b,i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, m.skeleton.boneInverses[i]));
  const sonuc = new Float32Array(P.count*3), T = new THREE.Matrix4(), N = new THREE.Matrix3();
  for (let i=0;i<P.count;i++) {
    v.fromBufferAttribute(P,i);
    if (v.x*merkez.x <= 0) continue;
    let c = 0; for (let j=0;j<4;j++) if (B[I.getComponent(i,j)].name.startsWith(d.kemik)) c += W.getComponent(i,j);
    const etki = 4*c*(1-c) * (1 - yumusak(v.distanceTo(merkez), d.R*s*.55, d.R*s));
    if (etki < 1e-4) continue;
    r.copy(m.applyBoneTransform(i, v)).sub(eksenA); r.addScaledVector(yon, -r.dot(yon));
    if (r.length() > .12*s) r.setLength(.12*s);
    r.multiplyScalar(d.hacim * etki * .35);
    if (r.length() > .04*s) r.setLength(.04*s);
    T.elements.fill(0);
    for (let j=0;j<4;j++) { const w = W.getComponent(i,j), x = M[I.getComponent(i,j)].elements; for (let k=0;k<16;k++) T.elements[k] += w*x[k]; }
    T.premultiply(m.bindMatrixInverse).multiply(m.bindMatrix); N.setFromMatrix4(T);
    if (Math.abs(N.determinant()) < .15) continue;
    r.applyMatrix3(N.invert()).toArray(sonuc, i*3);
  }
  return sonuc;
}

// Dinlenme duruşunda çağrılır. guncelle: ara kemikleri referans pozda yerleştiren işlev
export function k31Hazirla(karakter, guncelle) {
  if (karakter.k31 || karakter.cocuk || !karakter.ekKemik) return;
  const K = karakter.kemik, B = karakter.iskelet.bones, s = karakter.boy/1.75;
  const kok = karakter.grup, y = kok.position.y; kok.position.y = 0;
  const sakla = B.map(b => b.quaternion.clone()), dinlen = () => B.forEach(b => { if (!/^goz/.test(b.name)) b.quaternion.identity(); });
  dinlen(); guncelle(); kok.updateMatrixWorld(true);
  const merkez = d => YAN.map(([t]) => K(d.kemik+t).getWorldPosition(V()));
  const yerler = DUZELT.map(merkez);
  const aglar = []; kok.traverse(m => { if (m.isSkinnedMesh && /^(govde|giysi)/.test(m.name)) aglar.push(m); });
  const hedefler = new Map(aglar.map(m => [m, []]));
  DUZELT.forEach((d, sira) => YAN.forEach(([t], j) => {
    dinlen();
    K(d.kemik+t).rotation.x = THREE.MathUtils.degToRad(d.don);
    guncelle(); kok.updateMatrixWorld(true);
    const A = K(d.kemik+t).getWorldPosition(V()), C = K(d.uc+t).getWorldPosition(V());
    for (const m of aglar) hedefler.get(m).push(fark(m, yerler[sira][j], A, C, d, s));
  }));
  B.forEach((b,i) => b.quaternion.copy(sakla[i])); kok.position.y = y; kok.updateMatrixWorld(true);
  for (const m of aglar) {
    const g = m.geometry, say = g.attributes.position.count;
    const eski = g.morphAttributes.position ?? [], eskiN = g.morphAttributes.normal ?? eski.map(() => new THREE.BufferAttribute(new Float32Array(say*3), 3));
    const duz = new THREE.BufferGeometry().setAttribute('position', g.attributes.position.clone()); duz.setIndex(g.index); duz.computeVertexNormals();
    const P = [], N = [];
    for (const d of hedefler.get(m)) {
      const c = duz.clone(); for (let i=0;i<d.length;i++) c.attributes.position.array[i] += d[i];
      c.computeVertexNormals();
      N.push(new THREE.BufferAttribute(c.attributes.normal.array.map((x,i) => x - duz.attributes.normal.array[i]), 3));
      P.push(new THREE.BufferAttribute(d,3)); c.dispose();
    }
    duz.dispose();
    const onceki = m.morphTargetInfluences?.slice() ?? [];
    g.dispose(); // GPU'daki eski morph dokusu yenilensin
    g.morphAttributes = { position: [...eski, ...P], normal: [...eskiN, ...N] }; g.morphTargetsRelative = true;
    m.updateMorphTargets(); onceki.forEach((x,i) => m.morphTargetInfluences[i] = x);
    m.userData.k31 = eski.length;
  }
  karakter.k31 = aglar;
}

// Kemiklerin o anki duruşundan düzeltme ağırlığı (FK, IK ve animasyonda da çalışır); dinlenmede 0
export function k31Agirlik(karakter) {
  const K = karakter.kemik;
  return DUZELT.flatMap(d => YAN.map(([t]) => {
    const dur = K(d.uc+t).position, yon = dur.clone().applyQuaternion(K(d.kemik+t).quaternion);
    return THREE.MathUtils.clamp((Math.atan2(yon.z, -yon.y) - Math.atan2(dur.z, -dur.y)) / (Math.PI/2), 0, 1.15);
  }));
}
export function k31Guncelle(karakter) {
  if (!karakter.k31) return;
  const a = k31Agirlik(karakter);
  for (const m of karakter.k31) a.forEach((x,i) => m.morphTargetInfluences[m.userData.k31+i] = x);
}

// Karşılaştırma pozları: [ad, poz sürgüleri, FK açıları, ayaklar zemine]
export const K31_POZ = [
  ['A Kollar aşağı', { kolKaldir: -30 }], ['B Kollar yatay', { kolKaldir: 42 }], ['C Kollar yukarı', { kolKaldir: 130 }],
  ['D Dirsek bükülü', { dirsek: 135 }], ['E Çömelme', { kalcaB: 80, diz: 110, belE: 20 }, {}, true],
  ['F Tek bacak', {}, { uylukSol: [-90,0,0], baldirSol: [70,0,0] }]
];
