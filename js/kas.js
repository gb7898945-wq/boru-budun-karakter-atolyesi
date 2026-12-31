// Harekete bağlı anatomik kas şişmesi: eklem büküldükçe ilgili kasın karnı kabarır.
import * as THREE from 'three';
import { YENI_EKLEM } from './eklem.js?v=40';

// ad, kemik, uç kemik, yön (+1 ön, -1 arka, 0 çevre), kas karnının yeri ve boyu (kemik boyunca 0–1), yükseklik (m)
const KASLAR = [
  ['pazu','ustKol','onKol', 1, .58,.34, .022],
  ['onkol','onKol','el', 0, .28,.30, .008],
  ['omuz','ustKol','onKol', 0, .10,.28, .014],
  ['onUyluk','uyluk','baldir', 1, .48,.40, .018],
  ['baldir','baldir','ayak', -1, .28,.26, .022]
];
const TARAF = ['Sol','Sag'];
// ad, üst kemik, bükülen kemik, düzeltmenin hazırlandığı açı
const EKLEMLER = [['hDirsek','ustKol','onKol',1.75], ['hDiz','uyluk','baldir',1.75], ['hOmuz','gogus','ustKol',1.4], ['hKalca','kalca','uyluk',1.4]];

export function kasHazirla(karakter) {
  const { s } = karakter.olcu, kemikler = karakter.iskelet.bones;
  const yer = ad => karakter.kemik(ad).getWorldPosition(new THREE.Vector3());
  karakter.grup.updateMatrixWorld(true);
  karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh || !['govde','giysi'].includes(m.name)) return;
    const g = m.geometry, P = g.attributes.position, I = m.userData.ham?.I ?? g.attributes.skinIndex, W = m.userData.ham?.W ?? g.attributes.skinWeight;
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
    // Hacim koruma: bükülen eklemde iki kemiğe birden bağlı noktalar içe çöker; eksene dik yönde geri itilir
    for (const [kas, ust, alt, aci] of EKLEMLER) for (const t of TARAF) {
      const ka = kemikler.findIndex(b => b.name === ust+(ust === 'kalca' || ust === 'gogus' ? '' : t)), kb = kemikler.findIndex(b => b.name === alt+t);
      const O = yer(alt+t), eksen = karakter.kemik(alt+t).children.find(c => c.isBone)?.getWorldPosition(new THREE.Vector3()).sub(O).normalize() ?? new THREE.Vector3(0,-1,0);
      const d = new Float32Array(P.count*3), r = new THREE.Vector3();
      for (let i=0;i<P.count;i++) {
        let a = 0, b = 0; for (let j=0;j<4;j++) { const k = I.getComponent(i,j); if (k === ka) a += W.getComponent(i,j); if (k === kb) b += W.getComponent(i,j); }
        if (!a || !b) continue;
        const w = b/(a+b), kuculme = Math.sqrt(1 - 4*w*(1-w)*Math.sin(aci/2)**2);
        r.fromBufferAttribute(P,i).sub(O); r.addScaledVector(eksen, -r.dot(eksen));
        if (r.length() > .2*s) r.setLength(.2*s);
        r.multiplyScalar((1/Math.max(kuculme,.65) - 1)*(a+b)).toArray(d, i*3);
      }
      const n = new Float32Array(P.count*3); // küçük düzeltme: normaller değişmeden kalır
      konumlar.push(new THREE.BufferAttribute(d,3)); normaller.push(new THREE.BufferAttribute(n,3)); adlar.push(kas+t);
    }
    duz.dispose();
    const eski = g.morphAttributes.position ?? [], eskiN = g.morphAttributes.normal ?? [];
    g.morphAttributes = { position: [...eski, ...konumlar], normal: [...eskiN, ...normaller] }; g.morphTargetsRelative = true;
    m.updateMorphTargets(); m.userData.kaslar = adlar; m.userData.kasBas = eski.length;
  });
}

export function kasUygula(karakter, poz) {
  const oran = (a, en) => THREE.MathUtils.clamp(a/en, 0, 1), guc = poz.kasSis/50;
  const dirsek = oran(poz.dirsek,135), diz = oran(poz.diz,120);
  const deger = { pazu: dirsek, onkol: dirsek, omuz: oran(poz.kolKaldir,130), onUyluk: Math.max(oran(poz.kalcaB,90), diz*.5), baldir: diz };
  const koru = (poz.hacim ?? 60)/100,  bukum = (d, en) => THREE.MathUtils.clamp((1 - Math.cos(THREE.MathUtils.degToRad(d))) / (1 - Math.cos(en)), 0, 1.3);
  const duzelt = { hDirsek: bukum(poz.dirsek,1.75), hDiz: bukum(poz.diz,1.75), hOmuz: bukum(poz.kolKaldir,1.4), hKalca: bukum(poz.kalcaB,1.4) };
  karakter.grup.traverse(m => m.userData.kaslar?.forEach((ad,i) => { const k = ad.replace(/(Sol|Sag)$/,''); m.morphTargetInfluences[m.userData.kasBas + i] = k in duzelt ? (YENI_EKLEM && /^h(Dirsek|Diz)$/.test(k) ? 0 : karakter.ekKemik && /^h(Omuz|Kalca)$/.test(k) ? 0 : koru*duzelt[k]) /* omuz-kalça hacmini ara kemikler korur */ /* dirsek-diz hacmini yeni hesap korur */ : guc*deger[k]; }));
}
