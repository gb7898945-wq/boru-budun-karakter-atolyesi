// Kodla üretilen Göktürk donanımı (three.js geometrileri; hazır model dosyası yok).
// Aynı "tohum" sayısı hep aynı parçaları üretir. Biçimler tasarım yorumudur.
import * as THREE from 'three';

export const PARCALAR = [['kilic','Kılıç'],['kalkan','Kalkan'],['yay','Yay ve yaylık'],['sadak','Sadak ve oklar'],['migfer','Miğfer'],['kemer','Plakalı kemer']];

// Tohumlu rastgele sayı
const uretec = t => () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x ^= x + Math.imul(x ^ x >>> 7, 61 | x); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const v3 = (x,y,z) => new THREE.Vector3(x,y,z);

export function ekipmanEkle(karakter, ekipman) {
  const r = uretec(ekipman.tohum || 1), sec = L => L[Math.floor(r()*L.length)], ara = (a,b) => a + (b-a)*r();
  const mad = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide });
  const demir = mad(0x8d949c,.65,.4), susMetali = mad(sec([0xb08d46,0xc7c9cc,0x9c6b3f]),.7,.35);
  const deri = mad(sec([0x5a3a24,0x6e2f22,0x3b2a1e,0x2f3a2c]),0,.8), ahsap = mad(sec([0x7a5232,0x8c6239,0x5e3d26]),0,.7), tuy = mad(sec([0xd8d2c2,0x7d2a22,0x333333]),0,.9);
  const ekle = (ana, geo, m, x=0,y=0,z=0) => { const o = new THREE.Mesh(geo, m); o.position.set(x,y,z); ana.add(o); return o; };
  const kutu = (a,b,c) => new THREE.BoxGeometry(a,b,c), silindir = (a,b,h,n=12) => new THREE.CylinderGeometry(a,b,h,n), kure = a => new THREE.SphereGeometry(a,12,8);
  const boru = (noktalar, kalin) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar), 32, kalin, 7);
  const grup = kem => { const g = new THREE.Group(); karakter.kemik(kem).add(g); return g; };
  // Karakter koordinatında verilen yere, kemiğe bağlı grup
  const yerlestir = (kem, x,y,z) => { const g = grup(kem); g.position.set(x,y,z).sub(karakter.kemik(kem).getWorldPosition(v3())); return g; };
  karakter.grup.updateMatrixWorld(true);
  const { bas, bel, s } = karakter.olcu;

  if (ekipman.kilic) { // düz, tek ağızlı kılıç; sağ ele sabit (parmak kavraması yok)
    const g = grup('elSag'), a = karakter.avuc; g.position.copy(a);
    const boy = ara(.68,.8), en = ara(.032,.042);
    const agiz = new THREE.Shape(); // x: en, y: uzunluk
    agiz.moveTo(-en/2,0); agiz.lineTo(en/2,0); agiz.lineTo(en/2,boy-.11); agiz.quadraticCurveTo(en*.3,boy-.03,-en/2,boy); agiz.closePath();
    ekle(g, new THREE.ExtrudeGeometry(agiz, { depth:.004, bevelThickness:.002, bevelSize:.002, bevelSegments:1 }).rotateX(Math.PI/2), demir, 0,.002,.07);
    ekle(g, kutu(ara(.09,.13),.022,.022), susMetali, 0,0,.066);
    ekle(g, silindir(.015,.017,.13).rotateX(Math.PI/2), deri);
    ekle(g, kure(.022), susMetali, 0,0,-.072);
  }
  if (ekipman.kalkan) { // yuvarlak, ahşap, demir göbekli
    const g = grup('onKolSol'), a = karakter.onKol, R = ara(.23,.3)*s, n = sec([8,10,12]);
    g.position.set(a.x+.07, a.y, a.z); g.rotation.z = Math.PI/2 + .75;
    // silindirin -y yüzü dışa bakar
    ekle(g, silindir(R,R,.02,40), ahsap);
    ekle(g, new THREE.TorusGeometry(R,.012,8,48).rotateX(Math.PI/2), deri);
    ekle(g, new THREE.SphereGeometry(R*.24,20,8,0,Math.PI*2,Math.PI/2,Math.PI/2), demir, 0,-.01,0);
    for (let i=0;i<n;i++) { const q = i/n*Math.PI*2; ekle(g, kure(.011), susMetali, Math.cos(q)*R*.82, -.012, Math.sin(q)*R*.82); }
  }
  // Bel çevresindeki nokta: q = 0 ön, +90° karakterin solu
  const belde = (q, pay) => { const n = bel.yari.length, i = ((Math.round(q/(Math.PI*2)*n) % n) + n) % n, u = bel.yari[i] + pay; return v3(Math.sin(q)*u, bel.y, bel.z + Math.cos(q)*u); };
  if (ekipman.kemer) {
    const halka = Array.from({length:48}, (_,i) => belde(i/48*Math.PI*2, .006));
    const g = yerlestir('kalca', 0,0,0);
    ekle(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(halka, true), 96, .014, 8, true), deri);
    const n = sec([14,16,18]);
    for (let i=0;i<n;i++) {
      const q = i/n*Math.PI*2, p = belde(q,.021);
      ekle(g, kutu(.034,.034,.008), susMetali, p.x,p.y,p.z).rotation.y = q;
      if (i % 3 === 1) { const boy = ara(.07,.12), d = belde(q,.03); // sarkan kayış
        ekle(g, kutu(.016,boy,.005), deri, d.x, d.y-boy/2, d.z).rotation.y = q;
        ekle(g, kutu(.02,.022,.008), susMetali, d.x, d.y-boy, d.z).rotation.y = q; }
    }
  }
  if (ekipman.sadak) { // sağ kalçada, aşağı doğru genişleyen sadak
    const p = belde(-Math.PI/2, .11), g = yerlestir('kalca', p.x, p.y-.17*s, p.z-.03); g.rotation.x = .25;
    ekle(g, silindir(.045,.07,.52*s,14), deri);
    for (const y of [-.2,0,.2]) ekle(g, new THREE.TorusGeometry(.058 - y*.05,.006,6,24).rotateX(Math.PI/2), susMetali, 0,y*s,0);
    const n = sec([6,8,9]);
    for (let i=0;i<n;i++) {
      const x = ara(-.028,.028), z = ara(-.028,.028), y = .26*s + ara(.04,.09);
      ekle(g, silindir(.004,.004,.2,6), ahsap, x,y-.04,z);
      for (const q of [0,Math.PI/2]) ekle(g, kutu(.022,.06,.001), tuy, x,y+.03,z).rotation.y = q;
    }
  }
  if (ekipman.yay) { // sol kalçada: ters kıvrımlı yay, alt yarısı yaylıkta
    const p = belde(Math.PI/2, .08), g = yerlestir('kalca', p.x, p.y-.08*s, p.z-.05); g.rotation.x = -.6;
    const u = ara(.5,.58)*s, egri = [[-.02,-1],[-.075,-.82],[.035,-.45],[0,0],[.035,.45],[-.075,.82],[-.02,1]];
    ekle(g, boru(egri.map(([z,y]) => v3(0,y*u,z)), .011), ahsap);
    ekle(g, boru([v3(0,-u,-.02), v3(0,u,-.02)], .0018), tuy);
    ekle(g, silindir(.016,.016,.1), deri);
    const kilif = new THREE.Shape();
    kilif.moveTo(-.11,.02); kilif.lineTo(.07,.05); kilif.quadraticCurveTo(.09,-u*.7,-.02,-u*1.04); kilif.quadraticCurveTo(-.13,-u*.8,-.11,.02);
    ekle(g, new THREE.ExtrudeGeometry(kilif, { depth:.036, bevelEnabled:false }).rotateY(-Math.PI/2), deri, .018,0,0);
  }
  if (ekipman.migfer) { // dilimli sivri demir miğfer; saç gizlenir
    const g = yerlestir('bas', 0, bas.y, bas.z), h = bas.tepe - bas.y + ara(.045,.08), n = sec([6,8,10]);
    const kesit = [[1,0],[.99,.25],[.9,.5],[.68,.72],[.36,.89],[.09,1]].map(([a,b]) => new THREE.Vector2(a,b*h/(bas.rx+.01)));
    const kubbe = new THREE.Group(); kubbe.scale.set(bas.rx+.01, bas.rx+.01, bas.rz+.01); g.add(kubbe);
    ekle(kubbe, new THREE.LatheGeometry(kesit, 40), demir);
    for (let i=0;i<n;i++) ekle(kubbe, boru(kesit.map(k => { const q = i/n*Math.PI*2; return v3(Math.sin(q)*k.x*1.015, k.y, Math.cos(q)*k.x*1.015); }), .022), susMetali);
    ekle(kubbe, new THREE.TorusGeometry(1.01,.07,6,48).rotateX(Math.PI/2), susMetali, 0,.04,0);
    const a = bas.rx+.01; // ense ve yanları örten deri siperlik
    ekle(kubbe, new THREE.LatheGeometry([[1.02,0],[1.1,-.045*s/a],[1.16,-.095*s/a]].map(([x,y]) => new THREE.Vector2(x,y)), 32, Math.PI*.45, Math.PI*1.1), deri);
    ekle(g, silindir(.006,.016,.06), susMetali, 0,h+.025,0);
    ekle(g, kure(.012), susMetali, 0,h+.06,0);
    karakter.grup.traverse(m => { if (m.name.startsWith('sac')) m.visible = false; });
  }
}
