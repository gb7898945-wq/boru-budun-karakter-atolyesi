// Çocuk ve bebek: baş, el ve ayak dışındaki ten üçgenleri kaldırılır; yerine
// anatomik ayrıntısı düzleştirilmiş, mat ve nötr renkli ayrı bir manken ağı konur.
import * as THREE from 'three';

export function mankenYap(karakter) {
  const govde = karakter.grup.getObjectByName('govde'), eskiG = govde.geometry, P = eskiG.attributes.position;
  const I = eskiG.attributes.skinIndex, W = eskiG.attributes.skinWeight, ix = Array.from(eskiG.index.array);
  const kemik = i => { let k = 0; for (let j=1;j<4;j++) if (W.getComponent(i,j) > W.getComponent(i,k)) k = j; return karakter.iskelet.bones[I.getComponent(i,k)].name; };
  const adlar = Array.from({length:P.count}, (_,i) => kemik(i)), ten = [], ortu = [];
  for (let t=0;t<ix.length;t+=3) { const u = ix.slice(t,t+3); (u.every(i => /^(el|bas|ayak)/.test(adlar[i])) ? ten : ortu).push(...u); }

  // Düzleştirme: aynı konumdaki dikiş noktaları tek sayılır, gövde ve üst bacak komşu ortalamasına çekilir
  const anahtar = i => [P.getX(i),P.getY(i),P.getZ(i)].map(x => x.toFixed(4)).join();
  const grupNo = new Map(), no = Array.from({length:P.count}, (_,i) => { const a = anahtar(i); if (!grupNo.has(a)) grupNo.set(a, grupNo.size); return grupNo.get(a); });
  const K = Array.from({length:grupNo.size}, () => new THREE.Vector3()), komsu = K.map(() => new Set()), yumusak = [], kenarda = new Set(ten.map(i => no[i]));
  for (let i=0;i<P.count;i++) { K[no[i]].fromBufferAttribute(P,i); if (/^(kalca|bel|gogus|uyluk)/.test(adlar[i])) yumusak[no[i]] = true; }
  for (let t=0;t<ortu.length;t+=3) for (let j=0;j<3;j++) { const a = no[ortu[t+j]], b = no[ortu[t+(j+1)%3]]; komsu[a].add(b); komsu[b].add(a); }
  for (let tur=0;tur<8;tur++) {
    const yeni = K.map((v,n) => {
      if (!yumusak[n] || kenarda.has(n) || !komsu[n].size) return v;
      const o = new THREE.Vector3(); for (const m of komsu[n]) o.add(K[m]);
      return v.clone().lerp(o.divideScalar(komsu[n].size), .5);
    });
    yeni.forEach((v,n) => K[n] = v);
  }

  // Yalnız kullanılan köşeleri taşıyan yeni ağ (kaldırılan ten GLB dosyasına da girmez)
  const parca = (liste, konum) => {
    const eski = [...new Set(liste)], yer = new Map(eski.map((i,n) => [i,n])), g = new THREE.BufferGeometry();
    for (const [ad,a] of Object.entries(eskiG.attributes)) {
      const D = new a.array.constructor(eski.length*a.itemSize);
      eski.forEach((i,n) => { for (let e=0;e<a.itemSize;e++) D[n*a.itemSize+e] = a.array[i*a.itemSize+e]; });
      g.setAttribute(ad, new THREE.BufferAttribute(D, a.itemSize, a.normalized));
    }
    g.setIndex(liste.map(i => yer.get(i)));
    if (konum) eski.forEach((i,n) => g.attributes.position.setXYZ(n, ...konum(i)));
    return g;
  };
  const N = eskiG.attributes.normal;
  const mankenG = parca(ortu, i => { const v = K[no[i]]; return [v.x+N.getX(i)*.002, v.y+N.getY(i)*.002, v.z+N.getZ(i)*.002]; });
  mankenG.computeVertexNormals();
  govde.geometry = parca(ten); eskiG.dispose();
  const m = new THREE.SkinnedMesh(mankenG, new THREE.MeshStandardMaterial({ color: 0x7d8794, roughness: .9 }));
  m.name = 'manken'; m.frustumCulled = false; karakter.grup.add(m); m.bind(karakter.iskelet, govde.bindMatrix);

  for (const a of Object.keys(mankenG.attributes)) if (a.startsWith('yz_')) mankenG.deleteAttribute(a);
  const g = govde.geometry.index.array, kenar = [];
  for (let t=0;t<g.length;t+=3) kenar.push(g[t],g[t+1], g[t+1],g[t+2], g[t+2],g[t]);
  karakter.kenar = kenar; karakter.koseler = null;
}
