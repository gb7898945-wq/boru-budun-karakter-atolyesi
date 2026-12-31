// K3.1 — omuz ve kalça için poza bağlı düzeltme. Eskiyle karşılaştırma: Poz sekmesindeki düğme ya da ?k31=eski
// Düzeltme morph'ları bir kez hazırlanır; her karede yalnız iki ağırlık güncellenir.
import * as THREE from 'three';

// surum: 0 eski sistem, 1 K3.1, 2 K3.2 (varsayılan). Adres: ?k31=eski (0) ya da ?k32=eski (1)
const ARA = globalThis.location?.search ?? '';
export const K31 = { surum: /[?&]k31=eski/.test(ARA) ? 0 : /[?&]k32=eski/.test(ARA) ? 1 : 2 };
export const SURUM_ADI = ['ESKİ', 'K3.1', 'K3.2'];
// Köprücük + kürek kemiği ritmi: kol kalktıkça omuz kuşağının payı (oran, en çok radyan)
export const kopruAyari = () => K31.surum ? [.22, .27] : [.125, .16];

const YAN = [['Sol',1], ['Sag',-1]];
const V = () => new THREE.Vector3();
const yumusak = THREE.MathUtils.smoothstep;
// ad, kemik, uç kemik, etki yarıçapı (m), hacim payı, referans dönüş (derece, öne)
const KALCA = { ad: 'kalca', kemik: 'uyluk', uc: 'baldir', R: .24, hacim: .8, don: ['x', -90] };
// K3.2: kalça ve omuzda kenar boyu gevşetmesi (tur: yineleme, guc: adım)
export const AYAR = { kalca: { ...KALCA, R: .26, hacim: 1.2, tur: 12, guc: .5 }, omuz: { ad: 'omuz', kemik: 'ustKol', uc: 'onKol', R: .22, hacim: 0, don: ['z', 115], tur: 30, guc: .5 } };
const duzeltmeler = () => K31.surum === 2 ? [AYAR.kalca, AYAR.omuz] : [KALCA];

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

// Aynı yerdeki köşeler tek sayılır; komşuluk ağ başına bir kez kurulur
function dikis(g) {
  if (g.userData.dikis) return g.userData.dikis;
  const P = g.attributes.position, ix = g.userData.tamIx ?? g.index.array, no = new Map(), es = new Int32Array(P.count), ilk = [], v = V();
  for (let i=0;i<P.count;i++) {
    v.fromBufferAttribute(P,i); const a = `${Math.round(v.x*2000)},${Math.round(v.y*2000)},${Math.round(v.z*2000)}`;
    let n = no.get(a); if (n === undefined) { n = ilk.length; no.set(a, n); ilk.push(i); } es[i] = n;
  }
  const komsu = ilk.map(() => new Set());
  for (let t=0;t<ix.length;t+=3) for (let e=0;e<3;e++) { const a = es[ix[t+e]], b = es[ix[t+(e+1)%3]]; if (a !== b) { komsu[a].add(b); komsu[b].add(a); } }
  return g.userData.dikis = { es, ilk, komsu: komsu.map(x => [...x]) };
}

// Dünya uzayındaki köşe farkını ağın dinlenme duruşuna çevirir
function geriCevir(m, i, e, M, T, N) {
  const I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight;
  T.elements.fill(0);
  for (let j=0;j<4;j++) { const w = W.getComponent(i,j), x = M[I.getComponent(i,j)].elements; for (let k=0;k<16;k++) T.elements[k] += w*x[k]; }
  T.premultiply(m.bindMatrixInverse).multiply(m.bindMatrix); N.setFromMatrix4(T);
  if (Math.abs(N.determinant()) < .15) return e.set(0,0,0);
  return e.applyMatrix3(N.invert());
}
const matrisler = m => m.skeleton.bones.map((b,i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, m.skeleton.boneInverses[i]));

// K3.2: referans pozda ten kenarlarını dinlenme boyuna yaklaştırır (ezilme ve gerilme azalır), sonra hacim payını ekler.
// Ten farkı hesaplanır; giysiler en yakın ten köşelerinin farkını alır, böylece tenle birlikte hareket eder.
function gevset(govde, aglar, merkez, eksenA, eksenB, d, s) {
  const g = govde.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
  const B = govde.skeleton.bones, { es, ilk, komsu } = dikis(g), v = V();
  const n = ilk.length, etki = new Float32Array(n), dur = [], q = [], poz = [];
  const yon = eksenB.clone().sub(eksenA).normalize(), r = V();
  for (let k=0;k<n;k++) {
    dur.push(V().fromBufferAttribute(P,ilk[k]));
    if (dur[k].x*merkez.x > 0) etki[k] = 1 - yumusak(dur[k].distanceTo(merkez), d.R*s*.5, d.R*s);
  }
  // poz yalnız etki alanı ve komşuları için hesaplanır
  const koy = k => { if (!q[k]) { q[k] = govde.applyBoneTransform(ilk[k], dur[k].clone()); poz[k] = q[k].clone(); } };
  for (let k=0;k<n;k++) {
    const i = ilk[k];
    if (!etki[k]) continue;
    koy(k); komsu[k].forEach(koy);
    let c = 0; for (let j=0;j<4;j++) if (B[I.getComponent(i,j)].name.startsWith(d.kemik)) c += W.getComponent(i,j);
    if (d.hacim && etki[k]) {
      r.copy(q[k]).sub(eksenA); r.addScaledVector(yon, -r.dot(yon)); if (r.length() > .12*s) r.setLength(.12*s);
      q[k].addScaledVector(r, d.hacim * 4*c*(1-c) * .35 * etki[k]);
    }
  }
  const etkin = [...etki.keys()].filter(k => etki[k] > 0 && komsu[k].length), e = V();
  for (let t=0;t<d.tur;t++) {
    const adim = etkin.map(k => {
      const top = V();
      for (const u of komsu[k]) { e.subVectors(q[u], q[k]); const boy = e.length(); if (boy > 1e-7) top.addScaledVector(e, (boy - dur[k].distanceTo(dur[u]))/boy); }
      return top.multiplyScalar(d.guc*etki[k]/komsu[k].length);
    });
    etkin.forEach((k,j) => q[k].add(adim[j]));
  }
  const farklar = etkin.map(k => ({ p: dur[k], f: q[k].clone().sub(poz[k]).clampLength(0, .05*s) }));
  const tenFarki = new Map(etkin.map((k,j) => [k, farklar[j].f]));
  // uzaydaki komşuluk ızgarası (giysi aktarımı)
  const H = .04*s, izgara = new Map(), goz = (a,b,c) => `${a},${b},${c}`;
  for (let k=0;k<n;k++) { const p = dur[k], a = goz(Math.floor(p.x/H), Math.floor(p.y/H), Math.floor(p.z/H)); (izgara.get(a) ?? izgara.set(a, []).get(a)).push(k); }
  return aglar.map(m => {
    const Q = m.geometry.attributes.position, sonuc = new Float32Array(Q.count*3), M = matrisler(m), T = new THREE.Matrix4(), N = new THREE.Matrix3();
    for (let i=0;i<Q.count;i++) {
      const f = V();
      if (m === govde) { const h = tenFarki.get(es[i]); if (!h) continue; f.copy(h); }
      else {
        v.fromBufferAttribute(Q,i); let top = 0; const c = [Math.floor(v.x/H), Math.floor(v.y/H), Math.floor(v.z/H)];
        for (let a=-1;a<=1;a++) for (let b=-1;b<=1;b++) for (let z=-1;z<=1;z++) for (const k of izgara.get(goz(c[0]+a,c[1]+b,c[2]+z)) ?? []) {
          const w = 1/(v.distanceToSquared(dur[k]) + 1e-5)**2; top += w; const h = tenFarki.get(k); if (h) f.addScaledVector(h, w);
        }
        if (!top) continue; f.divideScalar(top);
      }
      if (f.lengthSq() < 1e-10) continue;
      geriCevir(m, i, f, M, T, N).toArray(sonuc, i*3);
    }
    return sonuc;
  });
}

// Dinlenme duruşunda çağrılır. guncelle: ara kemikleri referans pozda yerleştiren işlev
export function k31Hazirla(karakter, guncelle) {
  if (karakter.k31 || karakter.cocuk || !karakter.ekKemik) return;
  const K = karakter.kemik, B = karakter.iskelet.bones, s = karakter.boy/1.75;
  const kok = karakter.grup, y = kok.position.y; kok.position.y = 0;
  const sakla = B.map(b => b.quaternion.clone()), dinlen = () => B.forEach(b => { if (!/^goz/.test(b.name)) b.quaternion.identity(); });
  dinlen(); guncelle(); kok.updateMatrixWorld(true);
  const DUZELT = duzeltmeler(), govde = kok.getObjectByName('govde');
  const merkez = d => YAN.map(([t]) => K(d.kemik+t).getWorldPosition(V()));
  const yerler = DUZELT.map(merkez);
  const aglar = []; kok.traverse(m => { if (m.isSkinnedMesh && /^(govde|giysi)/.test(m.name)) aglar.push(m); });
  const hedefler = new Map(aglar.map(m => [m, []]));
  DUZELT.forEach((d, sira) => YAN.forEach(([t], j) => {
    dinlen();
    K(d.kemik+t).rotation[d.don[0]] = THREE.MathUtils.degToRad(d.don[1]) * (d.don[0] === 'z' ? (t === 'Sol' ? 1 : -1) : 1);
    guncelle(); kok.updateMatrixWorld(true);
    const A = K(d.kemik+t).getWorldPosition(V()), C = K(d.uc+t).getWorldPosition(V());
    if (K31.surum === 2) gevset(govde, aglar, yerler[sira][j], A, C, d, s).forEach((f,i) => hedefler.get(aglar[i]).push(f));
    else for (const m of aglar) hedefler.get(m).push(fark(m, yerler[sira][j], A, C, d, s));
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
  karakter.k31 = aglar; karakter.k31Liste = DUZELT;
}

// Kemiklerin o anki duruşundan düzeltme ağırlığı (FK, IK ve animasyonda da çalışır); dinlenmede 0
export function k31Agirlik(karakter) {
  const K = karakter.kemik;
  return (karakter.k31Liste ?? duzeltmeler()).flatMap(d => YAN.map(([t]) => {
    const dur = K(d.uc+t).position, yon = dur.clone().applyQuaternion(K(d.kemik+t).quaternion);
    if (d.ad === 'omuz') { // yükseliş: köprücük + üst kol, dinlenmede 0
      yon.applyQuaternion(K('kopru'+t).quaternion);
      const aci = x => Math.acos(THREE.MathUtils.clamp(-x.y/x.length(), -1, 1));
      return yumusak(aci(yon), Math.max(1.1, aci(dur)), 2.7);
    }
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
