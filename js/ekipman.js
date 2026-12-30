// Kodla üretilen Göktürk donanımı (three.js geometrileri; hazır model dosyası yok).
// Aynı "tohum" sayısı hep aynı parçaları üretir. Biçimler tasarım yorumudur.
import * as THREE from 'three';

export const PARCALAR = [['giysi','Kaftan ve çizme'],['kilic','Kılıç'],['kalkan','Kalkan (kanıtı zayıf)'],['yay','Yay ve yaylık'],['sadak','Sadak ve oklar'],['migfer','Miğfer'],['kemer','Plakalı kemer']];

// Kodla çizilen yüzey dokuları (dosya indirmez)
const dokular = {};
function doku(tur, tekrar) {
  return dokular[tur+tekrar] ??= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = uretec(7);
    x.fillStyle = '#d8d8d8'; x.fillRect(0,0,256,256);
    for (let i=0;i<9000;i++) { const v = 150 + r()*105|0; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(r()*256, r()*256, tur==='ahsap'?1:3, tur==='ahsap'?30:tur==='kumas'?1:3); }
    if (tur === 'lamel') for (let s=0;s<4;s++) for (let k=0;k<8;k++) { const a = k*32+(s%2)*16, b = s*64;
      for (const o of [a, a-256]) { x.strokeStyle = '#333'; x.lineWidth = 3; x.strokeRect(o+1,b+1,30,62); x.fillStyle = '#5a3a24'; for (const [u,v] of [[9,8],[21,8],[9,52],[21,52]]) x.fillRect(o+u,b+v,4,8); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(tekrar,tekrar); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
}
// Metalin yansıtacağı basit gök–bozkır görüntüsü
let cevre;
function yansima() {
  if (cevre) return cevre;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0,0,0,64);
  [[0,'#8fa6c4'],[.45,'#e8e2d0'],[.55,'#6b5a3c'],[1,'#241c12']].forEach(a => g.addColorStop(...a)); x.fillStyle = g; x.fillRect(0,0,128,64);
  cevre = new THREE.CanvasTexture(c); cevre.mapping = THREE.EquirectangularReflectionMapping; cevre.colorSpace = THREE.SRGBColorSpace; return cevre;
}

// Giysi: gövde ağından kopyalanıp dışa itilir; böylece bedene oturur ve pozla birlikte kıvrılır
function giydir(karakter, kumas, pantolon, cizme, serit) {
  const govde = karakter.grup.getObjectByName('govde'), G = govde.geometry, P = G.attributes.position, N = G.attributes.normal, W = G.attributes.skinWeight, I = G.attributes.skinIndex;
  const kemikler = karakter.iskelet.bones, { bel, s } = karakter.olcu;
  const ad = i => { let k = 0; for (let j=1;j<4;j++) if (W.getComponent(i,j) > W.getComponent(i,k)) k = j; return kemikler[I.getComponent(i,k)].name; };
  const adlar = Array.from({length:P.count}, (_,i) => ad(i));
  const boyunY = karakter.kemik('bas').getWorldPosition(v3()).y - .075*s, diz = karakter.kemik('baldirSol').getWorldPosition(v3()).y, cizmeY = .86*diz;
  const ag = (konum, indeks, si, sw, malzeme) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(konum,3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si,4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw,4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(konum.reduce((u,_,i) => (i%3 ? u : u.push(konum[i]+konum[i+2], konum[i+1]), u), []),2));
    g.setIndex(indeks); g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, malzeme); m.name = 'giysi'; m.frustumCulled = false; karakter.grup.add(m); m.bind(karakter.iskelet, govde.bindMatrix);
  };
  const kabuk = (sec, pay, malzeme) => {
    const yeni = new Map(), konum = [], si = [], sw = [], indeks = [];
    for (let t=0;t<G.index.count;t+=3) {
      const uc = [0,1,2].map(j => G.index.getX(t+j));
      if (!uc.every(i => sec(P.getY(i), adlar[i]))) continue;
      for (const i of uc) {
        if (!yeni.has(i)) { yeni.set(i, yeni.size); konum.push(P.getX(i)+N.getX(i)*pay, P.getY(i)+N.getY(i)*pay, P.getZ(i)+N.getZ(i)*pay); for (let j=0;j<4;j++) { si.push(I.getComponent(i,j)); sw.push(W.getComponent(i,j)); } }
        indeks.push(yeni.get(i));
      }
    }
    ag(konum, indeks, si, sw, malzeme); return konum;
  };
  kabuk((y,k) => y < bel.y+.05 && y > cizmeY-.2 && !/^el/.test(k), .009, pantolon);
  kabuk(y => y < cizmeY+.03, .016, cizme);
  const ust = kabuk((y,k) => y > bel.y-.06 && y < boyunY && !/^el|^bas/.test(k), .017, kumas);
  // Etek: belden dize inen, önü kapalı; alta doğru uyluk kemiğini izler
  const bacak = ['Sol','Sag'].map(t => kemikler.findIndex(b => /^(ustBacak|uyluk)/.test(b.name) && b.name.endsWith(t))), kalca = kemikler.findIndex(b => b.name === 'kalca');
  const n = bel.yari.length, kat = 8, konum = [], si = [], sw = [], indeks = [];
  for (let j=0;j<=kat;j++) for (let i=0;i<n;i++) {
    const t = j/kat, q = i/n*Math.PI*2, u = bel.yari[i] + .019 + .09*t*s, x = Math.sin(q)*u;
    konum.push(x, bel.y - t*(bel.y-diz)*.84, bel.z + Math.cos(q)*u);
    const b = bacak[x > 0 ? 0 : 1], w = b < 0 ? 0 : t*.8*Math.min(1, Math.abs(x)/.08);
    si.push(kalca, Math.max(b,0), 0, 0); sw.push(1-w, w, 0, 0);
    if (j < kat) { const a = j*n+i, c = j*n+(i+1)%n; indeks.push(a, a+n, c, c, a+n, c+n); }
  }
  if (!karakter.bebek) ag(konum, indeks, si, sw, kumas); // bebek otururken etek yok
  // Yaka ve kapama şeridi (sağdan sola kapanan üçgen yaka)
  const on = (x,y) => { let z = -1; for (let i=0;i<ust.length;i+=3) if (Math.abs(ust[i]-x) < .025 && Math.abs(ust[i+1]-y) < .025) z = Math.max(z, ust[i+2]); return z < 0 ? bel.z+.12 : z+.006; };
  for (const yol of [[[-.055*s,boyunY-.015*s],[.085*s,boyunY-.19*s]], [[.055*s,boyunY-.015*s],[.085*s,boyunY-.19*s],[.09*s,bel.y+.03*s]]]) {
    const nok = [];
    for (let k=1;k<yol.length;k++) for (let t=0;t<=8;t++) { const x = yol[k-1][0]+(yol[k][0]-yol[k-1][0])*t/8, y = yol[k-1][1]+(yol[k][1]-yol[k-1][1])*t/8; nok.push(v3(x,y,on(x,y))); }
    karakter.kemik('bel').add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nok), 48, .009*s, 6), serit));
    karakter.kemik('bel').children.at(-1).position.copy(karakter.kemik('bel').getWorldPosition(v3())).negate();
  }
}

// Kalıp giysi: boyundan ayak bileğine, bedeni aynen izleyen düz örtü (çocukta beden biçimini görmek için)
function kalipGiydir(karakter) {
  const govde = karakter.grup.getObjectByName('govde'), g = govde.geometry.clone(), P = g.attributes.position, N = g.attributes.normal, I = g.attributes.skinIndex, W = g.attributes.skinWeight;
  const acik = i => { let k = 0; for (let j=1;j<4;j++) if (W.getComponent(i,j) > W.getComponent(i,k)) k = j; return /^(el|bas|ayak)/.test(karakter.iskelet.bones[I.getComponent(i,k)].name); };
  const ix = [], eski = g.index.array;
  for (let t=0;t<eski.length;t+=3) { const u = [eski[t],eski[t+1],eski[t+2]]; if (!u.every(acik)) ix.push(...u); }
  for (let i=0;i<P.count;i++) P.setXYZ(i, P.getX(i)+N.getX(i)*.003, P.getY(i)+N.getY(i)*.003, P.getZ(i)+N.getZ(i)*.003);
  g.setIndex(ix);
  const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ color: 0x7d8794, roughness: .9 })); m.name = 'giysi'; m.frustumCulled = false; karakter.grup.add(m); m.bind(karakter.iskelet, govde.bindMatrix);
}

// Tohumlu rastgele sayı
const uretec = t => () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ t >>> 15, 1 | t); x ^= x + Math.imul(x ^ x >>> 7, 61 | x); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const v3 = (x,y,z) => new THREE.Vector3(x,y,z);

export function ekipmanEkle(karakter, secilen) {
  // Çocuk her zaman giyiniktir; silah, zırh ve savaş kemeri verilmez
  const ekipman = karakter.cocuk ? { tohum: secilen.tohum, giysi: !!secilen.giysi } : secilen;
  if (karakter.cocuk && !ekipman.giysi) kalipGiydir(karakter);
  const r = uretec(ekipman.tohum || 1), sec = L => L[Math.floor(r()*L.length)], ara = (a,b) => a + (b-a)*r();
  const mad = (color, metalness, roughness, tur, tekrar=3) => new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide, map: doku(tur,tekrar), envMap: metalness ? yansima() : null });
  const demir = mad(0x6f7276,.75,.55,'demir'), susMetali = mad(sec([0xb08d46,0xc9c7bd]),.85,.4,'demir',2);
  const deri = mad(sec([0x6b432a,0x7a3426,0x46301f]),0,.75,'deri'), ahsap = mad(sec([0x8a6038,0x9c7245]),0,.7,'ahsap',2), tuy = mad(0xc9c0aa,0,.9,'deri');
  const lamel = mad(0x8a8e92,.7,.5,'lamel',1);
  const ekle = (ana, geo, m, x=0,y=0,z=0) => { const o = new THREE.Mesh(geo, m); o.position.set(x,y,z); ana.add(o); return o; };
  const kutu = (a,b,c) => new THREE.BoxGeometry(a,b,c), silindir = (a,b,h,n=12) => new THREE.CylinderGeometry(a,b,h,n), kure = a => new THREE.SphereGeometry(a,12,8);
  const boru = (noktalar, kalin) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar), 32, kalin, 7);
  const grup = kem => { const g = new THREE.Group(); karakter.kemik(kem).add(g); return g; };
  // Karakter koordinatında verilen yere, kemiğe bağlı grup
  const yerlestir = (kem, x,y,z) => { const g = grup(kem); g.position.set(x,y,z).sub(karakter.kemik(kem).getWorldPosition(v3())); return g; };
  karakter.grup.updateMatrixWorld(true);
  const { bas, bel, s } = karakter.olcu;

  if (ekipman.giysi) giydir(karakter, mad(sec([0x8c3b2a,0x35506b,0x6e5a34,0x4d5a38]),0,.95,'kumas',9), mad(0x4a3b2c,0,.95,'kumas',9), mad(0x3a2618,0,.8,'deri',6), mad(sec([0xc2a15a,0xd8cdb0]),0,.8,'kumas',4));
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
    const pay = ekipman.giysi ? .022 : .006, halka = Array.from({length:48}, (_,i) => belde(i/48*Math.PI*2, pay));
    const g = yerlestir('kalca', 0,0,0);
    ekle(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(halka, true), 96, .014, 8, true), deri);
    const n = sec([14,16,18]);
    for (let i=0;i<n;i++) {
      const q = i/n*Math.PI*2, p = belde(q,pay+.015);
      ekle(g, kutu(.034,.034,.008), susMetali, p.x,p.y,p.z).rotation.y = q;
      if (i % 3 === 1) { const boy = ara(.07,.12), d = belde(q,pay+.024); // sarkan kayış
        ekle(g, kutu(.016,boy,.005), deri, d.x, d.y-boy/2, d.z).rotation.y = q;
        ekle(g, kutu(.02,.022,.008), susMetali, d.x, d.y-boy, d.z).rotation.y = q; }
    }
  }
  if (ekipman.sadak) { // sağ kalçada, aşağı doğru genişleyen sadak
    const p = belde(-Math.PI/2, .11), g = yerlestir('kalca', p.x, p.y-.17*s, p.z-.03); g.rotation.x = .25;
    ekle(g, silindir(.04,.075,.56*s,18), deri);
    for (const y of [-.2,0,.2]) ekle(g, new THREE.TorusGeometry(.058 - y*.05,.006,6,24).rotateX(Math.PI/2), susMetali, 0,y*s,0);
    const n = sec([6,8,9]);
    for (let i=0;i<n;i++) {
      const x = ara(-.028,.028), z = ara(-.028,.028), y = .26*s + ara(.04,.09);
      ekle(g, silindir(.004,.004,.2,6), ahsap, x,y-.04,z);
      ekle(g, new THREE.ConeGeometry(.011,.05,4), demir, x,y+.08,z);
    }
  }
  if (ekipman.kemer && ekipman.kilic) { // iki askıyla kemere asılı kın
    const p = belde(Math.PI*.3, .06), g = yerlestir('kalca', p.x, p.y-.14, p.z); g.rotation.x = .75;
    ekle(g, kutu(.02,.74,.048), deri, 0,-.22,0);
    for (const y of [.1,-.08,-.58]) ekle(g, kutu(.027,.03,.056), susMetali, 0,y,0);
    for (const y of [.1,-.08]) ekle(g, kutu(.006,.11,.012), deri, -.012,y+.05,0);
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
    for (let i=0;i<n*2;i++) ekle(kubbe, new THREE.LatheGeometry(kesit.map(k => k.clone().setX(k.x*(i%2?1.025:1))), 4, i/(n*2)*Math.PI*2, Math.PI/n*1.08), demir);
    ekle(kubbe, new THREE.TorusGeometry(1.01,.07,6,48).rotateX(Math.PI/2), susMetali, 0,.04,0);
    const a = bas.rx+.01; // ense ve yanları örten deri siperlik
    ekle(kubbe, new THREE.LatheGeometry([[1.02,0],[1.09,-.04*s/a],[1.18,-.08*s/a],[1.3,-.12*s/a]].map(([x,y]) => new THREE.Vector2(x,y)), 32, Math.PI*.4, Math.PI*1.2), lamel);
    ekle(g, silindir(.006,.016,.06), susMetali, 0,h+.025,0);
    ekle(g, kure(.012), susMetali, 0,h+.06,0);
    karakter.grup.traverse(m => { if (m.name.startsWith('sac')) m.visible = false; });
  }
}
