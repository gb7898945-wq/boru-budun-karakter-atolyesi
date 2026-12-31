// Ek kemikler: köprücük, ayak ucu, ön kol burulma ve eklemlerde yarım dönen ara kemikler.
// Doğrusal deri bağlamada iki kemik arasındaki büküm büyüdükçe yüzey içe çöker;
// ara kemik dönüşün yarısını aldığı için omuz, kalça, bel, göğüs ve boyunda çökme azalır.
// Ağırlıklar var olan ağırlıklardan hesaplanır: ten, düşük ağ ve giysiler aynı kuralla bükülür.
// Eskiyle karşılaştırma: adrese ?iskelet=eski
import * as THREE from 'three';

export const YENI_ISKELET = !/[?&]iskelet=eski/.test(location.search);

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const yumusak = THREE.MathUtils.smoothstep;
const YAN = ['Sol', 'Sag'];

export function iskeletHazirla(karakter) {
  if (!YENI_ISKELET) return;
  karakter.grup.updateMatrixWorld(true);
  const eski = karakter.kemik, liste = [...karakter.iskelet.bones], ek = {};
  const kemik = ad => ek[ad] ?? eski(ad);
  const yer = ad => kemik(ad).getWorldPosition(V());
  const ekle = (ad, ana, dunya) => {
    const b = new THREE.Bone(); b.name = ad;
    b.position.copy(kemik(ana).worldToLocal(dunya.clone()));
    kemik(ana).add(b); b.updateMatrixWorld(true); ek[ad] = b; liste.push(b); return b;
  };

  // Ayak ucunun eklemi: bilekten en öndeki noktaya giden yolun üçte ikisi
  const govde = karakter.grup.getObjectByName('govde'), P = govde.geometry.attributes.position;
  let onZ = -Infinity; for (let i=0;i<P.count;i++) if (P.getY(i) < karakter.ayakY) onZ = Math.max(onZ, P.getZ(i));
  const s = karakter.boy / 1.75;

  for (const t of YAN) {
    const omuz = yer('ustKol'+t);
    const kopru = ekle('kopru'+t, 'gogus', V().set(omuz.x*.18, omuz.y, omuz.z));
    const kol = eski('ustKol'+t); kol.position.sub(kopru.position); kopru.add(kol); kopru.updateMatrixWorld(true);
    ekle('ustKolYari'+t, 'kopru'+t, yer('ustKol'+t));
    ekle('uylukYari'+t, 'kalca', yer('uyluk'+t));
    const bilek = yer('el'+t), dirsek = yer('onKol'+t);
    ekle('onKolBur'+t, 'onKol'+t, dirsek.clone().lerp(bilek, .75));
    const ayak = yer('ayak'+t);
    ekle('ayakUc'+t, 'ayak'+t, V().set(ayak.x, .022*s, ayak.z + (onZ - ayak.z)*.66));
  }
  for (const [ad, ana] of [['bel','kalca'], ['gogus','bel'], ['boyun','gogus']]) ekle(ad+'Yari', ana, yer(ad));

  const sira = Object.fromEntries(liste.map((b,i) => [b.name, i]));
  const omuzlar = YAN.map(t => [t, yer('kopru'+t), yer('ustKol'+t), yer('onKol'+t), yer('el'+t), yer('ayakUc'+t)]);
  const iskelet = new THREE.Skeleton(liste);

  karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
    const si = new Uint16Array(P.count*4), sw = new Float32Array(P.count*4), v = V(), r = V();
    for (let i=0;i<P.count;i++) {
      const a = new Map();
      for (let j=0;j<4;j++) { const w = W.getComponent(i,j); if (w) { const k = I.getComponent(i,j); a.set(k, (a.get(k) ?? 0) + w); } }
      v.fromBufferAttribute(P,i);
      const al = ad => a.get(sira[ad]) ?? 0;
      const aktar = (kaynak, hedef, miktar) => {
        if (miktar <= 0) return;
        a.set(sira[kaynak], al(kaynak) - miktar); a.set(sira[hedef], al(hedef) + miktar);
      };
      // Yarım kemik: ana (bir ya da iki kemik) ve çocuk arasında paylaşılan köşeler
      const yari = (analar, cocuk, hedef) => {
        const top = analar.reduce((n,k) => n + al(k), 0), m2 = Math.min(top, al(cocuk));
        if (m2 <= 0) return;
        for (const k of analar) aktar(k, hedef, m2*al(k)/top);
        aktar(cocuk, hedef, m2);
      };
      for (const [t, kopru, omuz, dirsek, bilek, uc] of omuzlar) {
        if (v.x*omuz.x > 0) { // köprücük: göğsün omuza yakın üst kısmı
          const dis = THREE.MathUtils.clamp((v.x-kopru.x)/(omuz.x-kopru.x), 0, 1);
          aktar('gogus', 'kopru'+t, al('gogus') * dis * yumusak(v.y, omuz.y-.2*s, omuz.y+.01*s));
        }
        if (al('onKol'+t)) { // burulma: ön kolun bileğe yakın yarısı
          const boy = r.copy(v).sub(dirsek).dot(bilek.clone().sub(dirsek)) / bilek.distanceToSquared(dirsek);
          aktar('onKol'+t, 'onKolBur'+t, al('onKol'+t) * yumusak(boy, .35, 1));
        }
        if (al('ayak'+t)) aktar('ayak'+t, 'ayakUc'+t, al('ayak'+t) * yumusak(v.z, uc.z-.014*s, uc.z+.014*s));
        yari(['gogus', 'kopru'+t], 'ustKol'+t, 'ustKolYari'+t);
        yari(['kalca'], 'uyluk'+t, 'uylukYari'+t);
      }
      yari(['kalca'], 'bel', 'belYari'); yari(['bel'], 'gogus', 'gogusYari'); yari(['gogus'], 'boyun', 'boyunYari');
      const en = [...a].filter(x => x[1] > 1e-5).sort((x,y) => y[1]-x[1]).slice(0,4), top = en.reduce((n,x) => n+x[1], 0) || 1;
      en.forEach(([k,w], j) => { si[i*4+j] = k; sw[i*4+j] = w/top; });
    }
    // Kas hesabı asıl (ara kemiksiz) ağırlıkları kullanır
    m.userData.ham = { I, W };
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si,4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw,4));
    m.bind(iskelet, m.bindMatrix);
  });
  karakter.iskelet.dispose(); karakter.iskelet = iskelet; karakter.kemik = kemik; karakter.ekKemik = true;
}

// Her karede ve poz değişince: ara kemikler ana kemiklerin dönüşünü izler
export function iskeletGuncelle(karakter, durum) {
  if (!karakter.ekKemik) return;
  const k = karakter.kemik, bir = Q();
  const fk = ad => { const a = durum.fk[ad]; return a ? Q().setFromEuler(new THREE.Euler(...a.map(THREE.MathUtils.degToRad))) : Q(); };
  const yarim = (ad, hedef) => k(hedef).quaternion.copy(bir).slerp(k(ad).quaternion, .5);
  for (const [t, y] of [['Sol',1], ['Sag',-1]]) {
    const kol = k('ustKol'+t), kopru = k('kopru'+t);
    // Köprücük: kol yataya yaklaşıp yukarı çıktıkça omuz da yükselir (IK'de hedef kaymasın diye kapalı)
    const yon = k('onKol'+t).position.clone().normalize(), simdi = yon.clone().applyQuaternion(kol.quaternion);
    const asagi = V().set(0,-1,0), yukselis = simdi.angleTo(asagi), taban = Math.max(yon.angleTo(asagi), 1.05);
    const kalk = durum.ik ? 0 : THREE.MathUtils.clamp((yukselis - taban)*.25, 0, .32);
    kopru.quaternion.setFromAxisAngle(V().set(0,0,1), y*kalk).premultiply(fk('kopru'+t));
    // Kolun yönü değişmesin: köprücüğün dönüşü üst koldan geri alınır (art arda çağrıda birikmez)
    const u = kol.userData;
    if (!u.son || !kol.quaternion.equals(u.son)) u.asil = kol.quaternion.clone();
    kol.quaternion.copy(kopru.quaternion).invert().multiply(u.asil); u.son = kol.quaternion.clone();
    k('ustKolYari'+t).position.copy(kol.position);
    yarim('ustKol'+t, 'ustKolYari'+t);
    yarim('uyluk'+t, 'uylukYari'+t);
    // Burulma: elin ön kol ekseni çevresindeki dönüşünün yarısı
    const el = k('el'+t), eksen = el.position.clone().normalize(), q = el.quaternion;
    const izd = eksen.clone().multiplyScalar(q.x*eksen.x + q.y*eksen.y + q.z*eksen.z);
    const don = Q().set(izd.x, izd.y, izd.z, q.w);
    if (don.lengthSq() < 1e-6) don.identity(); else don.normalize();
    k('onKolBur'+t).quaternion.copy(bir).slerp(don, .5);
  }
  for (const ad of ['bel','gogus','boyun']) yarim(ad, ad+'Yari');
}
