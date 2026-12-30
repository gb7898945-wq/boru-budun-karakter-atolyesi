// Ağ (topoloji) görünümü ve nokta düzenleme
import * as THREE from 'three';

const yanit = await fetch('./model/ag.bin?v=10');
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
    // karakter veya poz değişince çağrılır
    guncelle(karakter, secili, goster) {
      karakter.grup.updateMatrixWorld(true); karakter.iskelet.update();
      govde = karakter.grup.getObjectByName('govde');
      kopya = new Map(); karakter.koseler?.forEach((v, i) => { if (!kopya.has(v)) kopya.set(v, i); });
      if (!karakter.koseler) secili = null; // düşük ayrıntıda nokta seçilmez
      cizgi.visible = goster;
      if (goster) {
        const kose = karakter.kenar ?? Array.from(KENAR, v => kopya.get(v));
        const p = new Float32Array(kose.length * 3), a = new THREE.Vector3();
        kose.forEach((i, n) => yer(i, a).toArray(p, n * 3));
        cizgi.geometry.dispose();
        cizgi.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3));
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
      const a = new THREE.Vector3(), { a: i, b: j, c: k } = vurus.face;
      const en = [i, j, k].map(n => [yer(n, a).distanceTo(vurus.point), n]).sort((x, y) => x[0] - y[0])[0][1];
      return karakter.koseler[en];
    }
  };
}
