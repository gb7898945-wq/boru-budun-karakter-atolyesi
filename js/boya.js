// Ağırlık boyama: seçilen kemiğin deri üzerindeki etkisini artırır ya da azaltır
import * as THREE from 'three';
const ayna = k => k.endsWith('Sol') ? k.slice(0,-3)+'Sag' : k.endsWith('Sag') ? k.slice(0,-3)+'Sol' : k;

export function boyaUygula(govde, gvi, P, idx, liste) {
  if (!liste?.length) return;
  const si = govde.geometry.attributes.skinIndex, sw = govde.geometry.attributes.skinWeight;
  for (const d of liste) for (const [yan, kemik] of d.a ? [[1,d.k],[-1,ayna(d.k)]] : [[1,d.k]]) {
    const k = idx[kemik], x = P[d.v*3]*yan, y = P[d.v*3+1], z = P[d.v*3+2];
    if (k === undefined) continue;
    gvi.forEach((v,i) => {
      const u = Math.hypot(P[v*3]-x, P[v*3+1]-y, P[v*3+2]-z) / d.r;
      if (u >= 1) return;
      const t = new Map(); for (let j=0;j<4;j++) t.set(si.getComponent(i,j), (t.get(si.getComponent(i,j))||0) + sw.getComponent(i,j));
      t.set(k, THREE.MathUtils.clamp((t.get(k)||0) + d.m*(1-u*u), 0, 1));
      const en = [...t].sort((a,b) => b[1]-a[1]).slice(0,4), top = en.reduce((a,b) => a+b[1], 0) || 1;
      for (let j=0;j<4;j++) { si.setComponent(i,j, en[j]?.[0] ?? 0); sw.setComponent(i,j, (en[j]?.[1] ?? 0)/top); }
    });
  }
}

// Isı haritası: mavi = etki yok, kırmızı = tam etki
let ortu = null;
export function isiHaritasi(karakter, kemikAdi) {
  if (ortu) { ortu.removeFromParent(); ortu.geometry.dispose(); ortu = null; }
  if (!kemikAdi) return;
  const govde = karakter.grup.getObjectByName('govde'), g = govde.geometry.clone(), k = karakter.iskelet.bones.findIndex(b => b.name === kemikAdi);
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, renk = new Float32Array(g.attributes.position.count*3), c = new THREE.Color();
  for (let i=0;i<g.attributes.position.count;i++) { let w = 0; for (let j=0;j<4;j++) if (si.getComponent(i,j) === k) w += sw.getComponent(i,j); c.setHSL(.66*(1-Math.min(1,w)), 1, .5).toArray(renk, i*3); }
  g.setAttribute('color', new THREE.BufferAttribute(renk,3));
  ortu = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  ortu.frustumCulled = false; govde.parent.add(ortu); ortu.bind(govde.skeleton, govde.bindMatrix);
}
