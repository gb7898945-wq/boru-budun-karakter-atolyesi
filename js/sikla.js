// Üçgen sıklaştırma: her üçgen 4 parçaya bölünür, yeni noktalar normale göre yumuşatılır.
import * as THREE from 'three';

function bol(g) {
  const A = g.attributes, P = A.position, N = A.normal, say = P.count;
  const ix = g.index ? Array.from(g.index.array) : Array.from({length:say}, (_,i) => i);
  const veri = Object.entries(A).map(([ad,a]) => ({ ad, n: a.itemSize, L: Array.from({length:say*a.itemSize}, (_,i) => a.getComponent(Math.floor(i/a.itemSize), i%a.itemSize)) }));
  const D = Object.fromEntries(veri.map(v => [v.ad, v])), orta = new Map();
  let yeni = say;
  const ara = (a,b) => {
    const anahtar = a < b ? a+'_'+b : b+'_'+a;
    if (orta.has(anahtar)) return orta.get(anahtar);
    for (const {ad,n,L} of veri) {
      if (ad === 'skinIndex' || ad === 'skinWeight') continue;
      for (let e=0;e<n;e++) L.push((L[a*n+e]+L[b*n+e])/2);
    }
    if (D.skinIndex) { // iki ucun kemik ağırlıkları birleşir, en büyük 4'ü kalır
      const t = new Map();
      for (const i of [a,b]) for (let e=0;e<4;e++) { const k = D.skinIndex.L[i*4+e]; t.set(k, (t.get(k)||0) + D.skinWeight.L[i*4+e]/2); }
      const en = [...t].sort((x,y) => y[1]-x[1]).slice(0,4), top = en.reduce((x,y) => x+y[1], 0) || 1;
      for (let e=0;e<4;e++) { D.skinIndex.L.push(en[e]?.[0] ?? 0); D.skinWeight.L.push((en[e]?.[1] ?? 0)/top); }
    }
    if (N) { // Phong yumuşatma
      const L = D.position.L, fark = [a,b].map(i => [0,1,2].reduce((t,e) => t + (L[yeni*3+e]-L[i*3+e])*D.normal.L[i*3+e], 0));
      for (let e=0;e<3;e++) L[yeni*3+e] -= .3*(fark[0]*D.normal.L[a*3+e] + fark[1]*D.normal.L[b*3+e]);
    }
    orta.set(anahtar, yeni); return yeni++;
  };
  const son = [];
  for (let t=0;t<ix.length;t+=3) { const [a,b,c] = ix.slice(t,t+3), x = ara(a,b), y = ara(b,c), z = ara(c,a); son.push(a,x,z, x,b,y, z,y,c, x,y,z); }
  const h = new THREE.BufferGeometry();
  for (const {ad,n,L} of veri) h.setAttribute(ad, new THREE.BufferAttribute(ad === 'skinIndex' ? new Uint16Array(L) : new Float32Array(L), n));
  h.setIndex(son); return h;
}

export function sikla(karakter, kat) {
  if (!kat) return;
  karakter.grup.updateMatrixWorld(true);
  const aglar = []; karakter.kemik('kalca').parent.traverse(m => m.isMesh && aglar.push(m));
  for (const m of aglar) {
    for (let k=0;k<kat;k++) { const eski = m.geometry; m.geometry = bol(eski); eski.dispose(); }
    if (m.name === 'govde') { // ağ çizgileri yeni kenarlardan çizilir; nokta düzenleme temel köşelerden
      const i = m.geometry.index.array, K = [];
      for (let t=0;t<i.length;t+=3) K.push(i[t],i[t+1], i[t+1],i[t+2], i[t+2],i[t]);
      karakter.kenar = K; // temel köşeler yerinde kalır, nokta düzenleme sürer
    }
  }
}
