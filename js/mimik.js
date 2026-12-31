// Yüz sistemi: MakeHuman CC0 ifade hedefleri (canlı morph), göz kemikleri, otomatik canlandırma.
// AU numaraları FACS karşılığının yaklaşık eşlemesidir.
import * as THREE from 'three';

// anahtar, etiket, hedefler ("*" sol ve sağ çiftidir)
export const AU = [
  ['au1','AU1 iç kaş kalkar',['eyebrows-*-inner-up']], ['au2','AU2 dış kaş kalkar',['eyebrows-*-extern-up']],
  ['au4','AU4 kaş çatılır',['eyebrows-*-down']], ['kas','Kaşın tümü kalkar',['eyebrows-*-up']],
  ['au5','AU5 üst kapak açılır',['eye-*-opened-up']], ['au7','AU7 göz kısılır',['eye-*-slit']], ['au45','AU45 göz kapanır',['eye-*-closure']],
  ['au9','AU9 burun kırışır',['nose-compression']], ['au9b','Burun kalkar',['nose-*-elevation']], ['burunAsagi','Burun iner',['nose-depression']], ['au38','AU38 burun kanadı açılır',['nose-*-dilatation']],
  ['au10','AU10 üst dudak kalkar',['mouth-elevation']], ['au12','AU12 gülümseme',['mouth-corner-puller']], ['au14','AU14 köşe yukarı gerilir',['mouth-upward-retraction']],
  ['au15','AU15 köşe iner',['mouth-depression-retraction']], ['au16','AU16 alt dudak iner',['mouth-depression']], ['au20','AU20 dudak yana gerilir',['mouth-retraction']],
  ['au18','AU18 dudak büzülür',['mouth-pursing']], ['au22','AU22 dudak öne çıkar',['mouth-protusion']], ['disa','Dudak dışa döner',['mouth-eversion']],
  ['au24','AU24 dudak bastırılır',['mouth-compression']], ['au25','AU25 dudak aralanır',['mouth-parling']], ['yanAra','Dudak yandan aralanır',['mouth-part-later']],
  ['au26','AU26 çene açılır',['mouth-open']], ['au21','AU21 boyun gerilir',['neck-platysma']]
];
export const IFADELER = {
  'Nötr': {}, 'Mutlu': { au12:85, au7:35, au25:25 }, 'Üzgün': { au1:80, au4:30, au15:70 }, 'Kızgın': { au4:90, au7:60, au24:60, au38:50 },
  'Şaşkın': { au1:75, au2:75, au5:70, au26:60 }, 'Korku': { au1:70, au4:40, au5:80, au20:60, au26:25 }, 'Tiksinti': { au9:80, au10:70, au4:35 }, 'Küçümseme': { au14:60, fark:100 }
};
export const EK_SURGULER = [['bakisX','Bakış (sağ ↔ sol)',-100,100],['bakisY','Bakış (aşağı ↔ yukarı)',-100,100],['fark','İfade simetrisi (yalnız sağ ↔ yalnız sol)',-100,100]];
export const yeniMimik = () => ({ kirp: false, gez: false, konus: false, ...Object.fromEntries([...AU, ...EK_SURGULER].map(a => [a[0], 0])) });

// Ağlardaki geçici "yz_" öznitelikleri morph hedefine çevrilir (kas hedeflerinin arkasına eklenir)
export function yuzHazirla(karakter, normalli) {
  karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, adlar = Object.keys(g.attributes).filter(a => a.startsWith('yz_'));
    if (!adlar.length) return;
    const eski = g.morphAttributes.position ?? [], eskiN = g.morphAttributes.normal ?? eski.map(() => new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3), 3));
    const duz = new THREE.BufferGeometry().setAttribute('position', g.attributes.position.clone()); duz.setIndex(g.index); if (normalli) duz.computeVertexNormals();
    const P = [], N = [];
    for (const ad of adlar) {
      const d = g.attributes[ad]; g.deleteAttribute(ad); P.push(d);
      const n = new Float32Array(d.count*3);
      if (normalli) {
        const s = duz.clone(); for (let i=0;i<n.length;i++) s.attributes.position.array[i] += d.array[i];
        s.computeVertexNormals(); for (let i=0;i<n.length;i++) n[i] = s.attributes.normal.array[i] - duz.attributes.normal.array[i]; s.dispose();
      }
      N.push(new THREE.BufferAttribute(n,3));
    }
    g.morphAttributes = { position: [...eski, ...P], normal: [...eskiN, ...N] }; g.morphTargetsRelative = true;
    m.updateMorphTargets(); m.userData.yuz = { bas: eski.length, adlar: adlar.map(a => a.slice(3)) };
  });
}

export function yuzUygula(karakter, m, t) {
  const v = {}, fark = m.fark/100;
  // göz kırpma: yaklaşık 4 saniyede bir, kısa
  const kirp = m.kirp ? Math.max(0, 1 - Math.abs((t % 4.2) - .12)/.12) : 0;
  const konus = m.konus ? Math.max(0, Math.sin(t*9)*.6 + Math.sin(t*5.3)*.4) : 0;
  for (const [k,, hedefler] of AU) {
    let d = m[k]/100;
    if (k === 'au45') d = Math.max(d, kirp);
    if (k === 'au26') d = Math.max(d, konus*.45);
    if (k === 'au25') d = Math.max(d, konus*.5);
    for (const h of hedefler) {
      if (!h.includes('*')) { v[h] = d; continue; }
      v[h.replace('*','left')] = k === 'au45' && kirp ? d : d*(1 - Math.max(0,-fark));
      v[h.replace('*','right')] = k === 'au45' && kirp ? d : d*(1 - Math.max(0,fark));
    }
  }
  karakter.grup.traverse(o => o.userData.yuz?.adlar.forEach((ad,i) => { o.morphTargetInfluences[o.userData.yuz.bas+i] = v[ad] ?? 0; }));
  const x = m.bakisX/100 + (m.gez ? Math.sin(t*.7)*.5 : 0), y = m.bakisY/100 + (m.gez ? Math.sin(t*1.1)*.2 : 0);
  for (const ad of ['gozSol','gozSag']) karakter.kemik(ad)?.rotation.set(-y*.35, x*.5, 0);
}
