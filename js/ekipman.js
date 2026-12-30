// Ekipmanı karakterin kemiklerine bağlar
import * as THREE from 'three';

export function ekipmanEkle(karakter, ekipman) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .6, roughness: .35 });
  const parca = (kem, geo, x,y,z) => { const m = new THREE.Mesh(geo, metal); m.position.set(x,y,z); karakter.kemik(kem).add(m); return m; };
  if (ekipman.kilic) { // kılıç sağ ele sabitlenir (parmak kavraması yok)
    parca('elSag', new THREE.BoxGeometry(.035,.04,.75), -.03,-.07,.43);
    parca('elSag', new THREE.BoxGeometry(.16,.03,.03), -.03,-.07,.055);
    parca('elSag', new THREE.BoxGeometry(.028,.028,.14), -.03,-.07,-.01);
  }
  if (ekipman.kalkan) parca('onKolSol', new THREE.CylinderGeometry(.24,.24,.03,28), .11,-.14,0).rotation.z = Math.PI/2 + .41;
}
