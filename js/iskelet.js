// Ek kemikler: köprücük, ayak ucu, ön kol burulma ve eklemlerde yarım dönen ara kemikler.
// Kalça ve eklem çevrelerinde ağırlıklar yeniden yayılır.
// Doğrusal deri bağlamada iki kemik arasındaki büküm büyüdükçe yüzey içe çöker;
// ara kemik dönüşün yarısını aldığı için omuz, bel, göğüs ve boyunda çökme azalır.
// Ağırlıklar var olan ağırlıklardan hesaplanır: ten, düşük ağ ve giysiler aynı kuralla bükülür.
// Eskiyle karşılaştırma: adrese ?iskelet=eski
import * as THREE from 'three';
import { kopruAyari } from './k31.js?v=1';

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
    const bilek = yer('el'+t), dirsek = yer('onKol'+t);
    ekle('onKolBur'+t, 'onKol'+t, dirsek.clone().lerp(bilek, .75));
    const ayak = yer('ayak'+t);
    ekle('ayakUc'+t, 'ayak'+t, V().set(ayak.x, .022*s, ayak.z + (onZ - ayak.z)*.66));
  }
  for (const [ad, ana] of [['bel','kalca'], ['gogus','bel'], ['boyun','gogus']]) ekle(ad+'Yari', ana, yer(ad));

  const sira = Object.fromEntries(liste.map((b,i) => [b.name, i]));
  // Yumuşatma bölgeleri: [eklem, etki yarıçapı (m), deri boyunca yayma genişliği (m), gövde mi]
  // Değerler her eklemde ezilen üçgen sayısı ölçülerek seçildi; dirsek ve dize çift kuaterniyon bakar (eklem.js)
  const bolgeler = [];
  for (const t of YAN) bolgeler.push([yer('ustKol'+t), .15*s, .07*s, false], [yer('ayak'+t), .07*s, .024*s, false]);
  for (const ad of ['bel','gogus']) bolgeler.push([yer(ad), .09*s, .048*s, true]);
  const kalcaYer = Object.fromEntries(YAN.map(t => [t, yer('uyluk'+t)]));
  const omuzlar = YAN.map(t => [t, yer('kopru'+t), yer('ustKol'+t), yer('onKol'+t), yer('el'+t), yer('ayakUc'+t)]);
  const iskelet = new THREE.Skeleton(liste);

  karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
    const [I2, W2] = agirlikYumusat(P, g.index.array, I, W, liste.length, bolgeler, m.name);
    const si = new Uint16Array(P.count*4), sw = new Float32Array(P.count*4), v = V(), r = V();
    for (let i=0;i<P.count;i++) {
      const a = new Map();
      for (let j=0;j<4;j++) { const w = W2.getComponent(i,j); if (w) { const k = I2.getComponent(i,j); a.set(k, (a.get(k) ?? 0) + w); } }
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
        // Kalça: kalça–uyluk geçişi eklem çevresinde geniş ve yumuşak olur (ara kemik burada çökmeyi artırdı)
        const J = kalcaYer[t], top2 = al('kalca') + al('uyluk'+t);
        if (top2 > 0 && v.x*J.x > 0) {
          const hesap = yumusak(J.y - v.y, -.05*s, .05*s), simdi = al('uyluk'+t)/top2;
          const pay = simdi + (hesap - simdi) * .6 * Math.min(1, Math.abs(v.x)/.04); // orta çizgide değişmez
          a.set(sira['kalca'], top2*(1-pay)); a.set(sira['uyluk'+t], top2*pay);
        }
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

// Keskin ağırlık sınırı bükülünce katlanır ve çöker: eklem çevresinde ağırlıklar komşu köşelere yayılır.
// Aynı yerdeki köşeler (doku dikişi) birlikte hesaplanır; yinelenme sayısı ağın sıklığına göre seçilir.
function agirlikYumusat(P, ix, I, W, nb, bolgeler, ad) {
  if (!(ad === 'govde' || ad.startsWith('giysi'))) return [I, W];
  const no = new Map(), es = new Int32Array(P.count), konum = [];
  for (let i=0;i<P.count;i++) {
    const a = `${Math.round(P.getX(i)*2000)},${Math.round(P.getY(i)*2000)},${Math.round(P.getZ(i)*2000)}`;
    let n = no.get(a); if (n === undefined) { n = no.size; no.set(a, n); konum.push(V().fromBufferAttribute(P,i)); }
    es[i] = n;
  }
  const n = no.size, komsu = Array.from({length:n}, () => new Set());
  let boy = 0, say = 0;
  for (let t=0;t<ix.length;t+=3) for (let e=0;e<3;e++) {
    const a = es[ix[t+e]], b = es[ix[t+(e+1)%3]]; if (a === b) continue;
    komsu[a].add(b); komsu[b].add(a); boy += konum[a].distanceTo(konum[b]); say++;
  }
  const A = new Float32Array(n*nb);
  for (let i=0;i<P.count;i++) for (let j=0;j<4;j++) { const w = W.getComponent(i,j); if (w) A[es[i]*nb + I.getComponent(i,j)] = w; }
  const tur = new Uint8Array(n); let enCok = 0;
  for (let v=0;v<n;v++) for (const [J, r, h, govde] of bolgeler) {
    // gövde bölgesi yatay bir kuşaktır; aynı yükseklikteki kollar katılmaz
    const d = !govde ? konum[v].distanceTo(J) : Math.abs(konum[v].x - J.x) < .2 ? Math.abs(konum[v].y - J.y) : Infinity;
    if (d >= r) continue;
    const k = Math.min(60, Math.round(2*(h*say/boy)**2)); if (k > tur[v]) tur[v] = k; if (k > enCok) enCok = k;
  }
  const etkin = []; for (let v=0;v<n;v++) if (tur[v] && komsu[v].size) etkin.push(v);
  const toplam = new Float32Array(nb), B = A.slice();
  for (let adim=0;adim<enCok;adim++) {
    for (const v of etkin) {
      if (tur[v] <= adim) continue;
      toplam.fill(0);
      for (const u of komsu[v]) for (let k=0;k<nb;k++) toplam[k] += A[u*nb+k];
      for (let k=0;k<nb;k++) B[v*nb+k] = .5*A[v*nb+k] + .5*toplam[k]/komsu[v].size;
    }
    for (const v of etkin) A.set(B.subarray(v*nb, v*nb+nb), v*nb);
  }
  const si = new Uint16Array(P.count*4), sw = new Float32Array(P.count*4);
  for (let i=0;i<P.count;i++) {
    const en = []; for (let k=0;k<nb;k++) { const w = A[es[i]*nb+k]; if (w > 1e-4) en.push([k,w]); }
    en.sort((a,b) => b[1]-a[1]); en.length = Math.min(4, en.length);
    const top = en.reduce((t,x) => t+x[1], 0) || 1;
    en.forEach(([k,w], j) => { si[i*4+j] = k; sw[i*4+j] = w/top; });
  }
  return [new THREE.BufferAttribute(si,4), new THREE.BufferAttribute(sw,4)];
}

// Her karede ve poz değişince: ara kemikler ana kemiklerin dönüşünü izler
export function iskeletGuncelle(karakter, durum) {
  if (!karakter.ekKemik) return;
  const k = karakter.kemik, bir = Q(), [oran, enCok] = kopruAyari();
  const fk = ad => { const a = durum.fk[ad]; return a ? Q().setFromEuler(new THREE.Euler(...a.map(THREE.MathUtils.degToRad))) : Q(); };
  const yarim = (ad, hedef) => k(hedef).quaternion.copy(bir).slerp(k(ad).quaternion, .5);
  for (const [t, y] of [['Sol',1], ['Sag',-1]]) {
    const kol = k('ustKol'+t), kopru = k('kopru'+t);
    // Köprücük: kol yataya yaklaşıp yukarı çıktıkça omuz da yükselir (IK'de hedef kaymasın diye kapalı)
    const yon = k('onKol'+t).position.clone().normalize(), simdi = yon.clone().applyQuaternion(kol.quaternion);
    const asagi = V().set(0,-1,0), yukselis = simdi.angleTo(asagi), taban = Math.max(yon.angleTo(asagi), 1.05);
    const kalk = durum.ik ? 0 : THREE.MathUtils.clamp((yukselis - taban)*oran, 0, enCok);
    kopru.quaternion.setFromAxisAngle(V().set(0,0,1), y*kalk).premultiply(fk('kopru'+t));
    // Kolun yönü değişmesin: köprücüğün dönüşü üst koldan geri alınır (art arda çağrıda birikmez)
    const u = kol.userData;
    if (!u.son || !kol.quaternion.equals(u.son)) u.asil = kol.quaternion.clone();
    kol.quaternion.copy(kopru.quaternion).invert().multiply(u.asil); u.son = kol.quaternion.clone();
    k('ustKolYari'+t).position.copy(kol.position);
    yarim('ustKol'+t, 'ustKolYari'+t);
    // Burulma: elin ön kol ekseni çevresindeki dönüşünün yarısı
    const el = k('el'+t), eksen = el.position.clone().normalize(), q = el.quaternion;
    const izd = eksen.clone().multiplyScalar(q.x*eksen.x + q.y*eksen.y + q.z*eksen.z);
    const don = Q().set(izd.x, izd.y, izd.z, q.w);
    if (don.lengthSq() < 1e-6) don.identity(); else don.normalize();
    k('onKolBur'+t).quaternion.copy(bir).slerp(don, .5);
  }
  for (const ad of ['bel','gogus','boyun']) yarim(ad, ad+'Yari');
}
