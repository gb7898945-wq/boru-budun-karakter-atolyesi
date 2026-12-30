// Harekete bağlı anatomik kas şişmesi: eklem büküldükçe ilgili kasın karnı kabarır.
import * as THREE from 'three';

// ad, kemik, uç kemik, yön (+1 ön, -1 arka, 0 çevre), kas karnının yeri ve boyu (kemik boyunca 0–1), yükseklik (m)
const KASLAR = [
  ['pazu','ustKol','onKol', 1, .58,.34, .022],
  ['onkol','onKol','el', 0, .28,.30, .008],
  ['omuz','ustKol','onKol', 0, .10,.28, .014],
  ['onUyluk','uyluk','baldir', 1, .48,.40, .018],
  ['baldir','baldir','ayak', -1, .28,.26, .022]
];
const TARAF = ['Sol','Sag'];

export function kasHazirla(karakter) {
  const { s } = karakter.olcu, kemikler = karakter.iskelet.bones;
  const yer = ad => karakter.kemik(ad).getWorldPosition(new THREE.Vector3());
  karakter.grup.updateMatrixWorld(true);
  karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh || !['govde','giysi'].includes(m.name)) return;
    const g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
    const duz = g.clone(); duz.morphAttributes = {}; duz.computeVertexNormals();
    const konumlar = [], normaller = [], adlar = [];
    for (const [kas, kem, uc, yon, orta, yari, h] of KASLAR) for (const t of TARAF) {
      const A = yer(kem+t), AB = yer(uc+t).sub(A), k = kemikler.findIndex(b => b.name === kem+t);
      const d = new Float32Array(P.count*3), v = new THREE.Vector3(), r = new THREE.Vector3();
      for (let i=0;i<P.count;i++) {
        let w = 0; for (let j=0;j<4;j++) if (I.getComponent(i,j) === k) w += W.getComponent(i,j);
        if (!w) continue;
        v.fromBufferAttribute(P,i);
        const boy = r.copy(v).sub(A).dot(AB) / AB.lengthSq(), u = (boy-orta)/yari;
        if (Math.abs(u) >= 1) continue;
        r.copy(v).sub(A).addScaledVector(AB,-boy).normalize();
        const yan = yon ? Math.max(0, r.z*yon) : 1;
        r.multiplyScalar(h*s*w*yan*Math.cos(u*Math.PI/2)**2).toArray(d, i*3);
      }
      const sis = duz.clone(), S = sis.attributes.position;
      for (let i=0;i<d.length;i++) S.array[i] += d[i];
      sis.computeVertexNormals();
      const n = sis.attributes.normal.array.map((x,i) => x - duz.attributes.normal.array[i]);
      konumlar.push(new THREE.BufferAttribute(d,3)); normaller.push(new THREE.BufferAttribute(n,3)); adlar.push(kas+t);
      sis.dispose();
    }
    duz.dispose();
    g.morphAttributes = { position: konumlar, normal: normaller }; g.morphTargetsRelative = true;
    m.updateMorphTargets(); m.userData.kaslar = adlar;
  });
}

export function kasUygula(karakter, poz) {
  const oran = (a, en) => THREE.MathUtils.clamp(a/en, 0, 1), guc = poz.kasSis/50;
  const dirsek = oran(poz.dirsek,135), diz = oran(poz.diz,120);
  const deger = { pazu: dirsek, onkol: dirsek, omuz: oran(poz.kolKaldir,130), onUyluk: Math.max(oran(poz.kalcaB,90), diz*.5), baldir: diz };
  karakter.grup.traverse(m => m.userData.kaslar?.forEach((ad,i) => { m.morphTargetInfluences[i] = guc * deger[ad.replace(/(Sol|Sag)$/,'')]; }));
}
