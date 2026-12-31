// Ağ (topoloji) görünümü ve nokta düzenleme
import * as THREE from 'three';

const yanit = await fetch('./model/ag.bin?v=11');
if (!yanit.ok) throw new Error('model/ag.bin bulunamadı');
const KENAR = new Uint16Array(await yanit.arrayBuffer()); // dörtgen kenarları (temel köşe çiftleri)

export function agKur(sahne) {
  const cizgi = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x101014, transparent: true, opacity: .5 }));
  const isaret = new THREE.Mesh(new THREE.SphereGeometry(.006, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb020, depthTest: false }));
  cizgi.visible = isaret.visible = false; cizgi.frustumCulled = false; isaret.renderOrder = 10;
  sahne.add(cizgi, isaret);
  let govde, kopya; // kopya[temel köşe] = çizim köşesi

  const yer = (i, hedef) => govde.localToWorld(govde.getVertexPosition(i, hedef));

  return {
    // seçili nokta işareti yakınlaşınca küçülür
    olcekle(kamera) { if (isaret.visible) isaret.scale.setScalar(Math.min(1, kamera.position.distanceTo(isaret.position) / .8)); },
    // karakter veya poz değişince çağrılır
    guncelle(karakter, secili, goster) {
      karakter.grup.updateMatrixWorld(true); karakter.iskelet.update();
      govde = karakter.grup.getObjectByName('govde');
      kopya = new Map(); karakter.koseler?.forEach((v, i) => { if (!kopya.has(v)) kopya.set(v, i); });
      if (!karakter.koseler) secili = null; // düşük ayrıntıda nokta seçilmez
      cizgi.visible = goster;
      if (goster) {
        const kose = karakter.kenar ?? Array.from(KENAR, v => kopya.get(v));
        const yeni = new Map(), nok = [], ix = [], gorulen = new Set(), a = new THREE.Vector3();
        const al = i => { let n = yeni.get(i); if (n === undefined) { n = yeni.size; yeni.set(i, n); yer(i, a); nok.push(a.x, a.y, a.z); } return n; };
        for (let k=0;k<kose.length;k+=2) {
          const x = al(kose[k]), y = al(kose[k+1]), anahtar = x < y ? x*1e7+y : y*1e7+x;
          if (!gorulen.has(anahtar)) { gorulen.add(anahtar); ix.push(x, y); }
        }
        cizgi.material.opacity = gorulen.size > 200000 ? .2 : gorulen.size > 50000 ? .3 : .5;
        cizgi.geometry.dispose();
        cizgi.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(nok, 3));
        cizgi.geometry.setIndex(ix);
      }
      isaret.visible = secili !== null;
      if (secili !== null) yer(kopya.get(secili), isaret.position);
    },
    // dokunulan yerdeki en yakın temel köşe; boşluğa dokunulursa null
    sec(karakter, isin) {
      if (!karakter.koseler) return null;
      govde.computeBoundingSphere(); govde.computeBoundingBox();
      const vurus = isin.intersectObject(govde)[0];
      if (!vurus) return null;
      const a = new THREE.Vector3(); let en = null, uzak = Infinity;
      karakter.koseler.forEach((v, i) => { const u = yer(i, a).distanceToSquared(vurus.point); if (u < uzak) { uzak = u; en = v; } });
      return en;
    }
  };
}
