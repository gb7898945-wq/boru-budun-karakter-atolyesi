// Ekipmanı karakterin kemiklerine bağlar
import * as THREE from 'three';

export function ekipmanEkle(karakter, ekipman) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .6, roughness: .35 });
  const parca = (kem, geo, x,y,z) => { const m = new THREE.Mesh(geo, metal); m.position.set(x,y,z); karakter.kemik(kem).add(m); return m; };
  if (ekipman.kilic) { // kılıç sağ ele sabitlenir (parmak kavraması yok)
    const {x,y,z} = karakter.avuc;
    parca('elSag', new THREE.BoxGeometry(.035,.012,.75), x,y,z+.44);
    parca('elSag', new THREE.BoxGeometry(.16,.03,.03), x,y,z+.065);
    parca('elSag', new THREE.BoxGeometry(.028,.028,.14), x,y,z);
  }
  if (ekipman.kalkan) { const {x,y,z} = karakter.onKol; parca('onKolSol', new THREE.CylinderGeometry(.24,.24,.03,32), x+.07,y,z).rotation.z = Math.PI/2 + .75; }
}
