// Prosedürel insan gövdesi: tek iskelet + skinli parçalar
import * as THREE from 'three';

export const AYARLAR = {
  'Gövde': [['boy','Boy (cm)',150,205,175],['kilo','Dolgunluk',0,100,35],['kas','Kas',0,100,35],['omuz','Omuz genişliği',80,125,100],['bel','Bel',75,135,100],['kalca','Kalça genişliği',80,125,100],['govde','Gövde uzunluğu',90,112,100]],
  'Baş': [['bas','Baş boyutu',85,118,100],['yuz','Yüz genişliği',85,115,100],['cene','Çene genişliği',60,130,100],['burun','Burun',50,170,100],['boyun','Boyun kalınlığı',75,135,100]],
  'Uzuv': [['kol','Kol uzunluğu',85,115,100],['kolk','Kol kalınlığı',75,135,100],['el','El boyutu',75,135,100],['bacak','Bacak uzunluğu',85,115,100],['bacakk','Bacak kalınlığı',75,135,100],['ayak','Ayak boyutu',75,135,100]]
};
export const varsayilan = () => Object.fromEntries(Object.values(AYARLAR).flat().map(a => [a[0], a[4]]));

const V = (x,y,z=0) => new THREE.Vector3(x,y,z);

export function karakterOlustur(p, malzeme) {
  const o = k => p[k] / 100;
  const yag = p.kilo/100 - .35, kas = p.kas/100 - .35;
  const L = .86*o('bacak'), T = .54*o('govde'), K = o('kol');
  const omuzX = .19*o('omuz')*(1+kas*.12), kalcaX = .095*o('kalca');
  const kemikler = [], idx = {}, dunya = [], grup = new THREE.Group();
  const kemik = (ad, ust, poz) => {
    const b = new THREE.Bone(); b.name = ad;
    idx[ad] = kemikler.length; kemikler.push(b); dunya.push(poz);
    if (ust) { b.position.copy(poz).sub(dunya[idx[ust]]); kemikler[idx[ust]].add(b); }
    else b.position.copy(poz);
  };
  const hipY = L + .07;
  kemik('kalca', null, V(0,hipY));
  kemik('bel', 'kalca', V(0,hipY+T*.3));
  kemik('gogus', 'bel', V(0,hipY+T*.65));
  kemik('boyun', 'gogus', V(0,hipY+T));
  kemik('bas', 'boyun', V(0,hipY+T+.09));
  for (const [s,y] of [['Sol',1],['Sag',-1]]) {
    const om = V(y*omuzX, hipY+T*.9);
    const dir = V(y*.4,-.917).normalize();
    const dirsek = om.clone().addScaledVector(dir,.29*K);
    const bilek = dirsek.clone().addScaledVector(dir,.26*K);
    kemik('ustKol'+s,'gogus',om); kemik('onKol'+s,'ustKol'+s,dirsek); kemik('el'+s,'onKol'+s,bilek);
    kemik('uyluk'+s,'kalca',V(y*kalcaX,hipY-.03));
    kemik('baldir'+s,'uyluk'+s,V(y*kalcaX,.07+L*.49));
    kemik('ayak'+s,'baldir'+s,V(y*kalcaX,.07));
  }
  grup.add(kemikler[0]);
  grup.updateMatrixWorld(true);
  const iskelet = new THREE.Skeleton(kemikler);
  const d = ad => dunya[idx[ad]];

  const ekle = (ad, geo, si, sw) => {
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si,4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw,4));
    const m = new THREE.SkinnedMesh(geo, malzeme);
    m.name = ad; m.frustumCulled = false; grup.add(m); m.bind(iskelet, m.matrixWorld);
    return m;
  };

  // Zincir: [nokta, rx, rz, kemik] dizisi; eklemlerde ağırlık yumuşak geçer
  const zincir = (ad, n) => {
    const YAN = 20, ADIM = 10, poz = [], si = [], sw = [], f = [];
    let halka = 0;
    for (let i=0;i<n.length-1;i++) for (let j=(i?1:0);j<=ADIM;j++) {
      const t = j/ADIM, a = n[i], b = n[i+1];
      const c = a[0].clone().lerp(b[0],t);
      const rx = a[1]+(b[1]-a[1])*t, rz = a[2]+(b[2]-a[2])*t;
      const yon = b[0].clone().sub(a[0]).normalize();
      const u = yon.clone().cross(V(0,0,1)).normalize(), v = u.clone().cross(yon);
      let diger = a[3], w = 0;
      if (i>0 && t<.3) { diger = n[i-1][3]; w = .5*(1-t/.3); }
      else if (i<n.length-2 && t>.7) { diger = b[3]; w = .5*(t-.7)/.3; }
      for (let k=0;k<YAN;k++) {
        const q = k/YAN*Math.PI*2;
        const pt = c.clone().addScaledVector(u,Math.cos(q)*rx).addScaledVector(v,Math.sin(q)*rz);
        poz.push(pt.x,pt.y,pt.z);
        si.push(idx[a[3]], idx[diger],0,0); sw.push(1-w,w,0,0);
      }
      halka++;
    }
    for (let h=0;h<halka-1;h++) for (let k=0;k<YAN;k++) {
      const a = h*YAN+k, b = h*YAN+(k+1)%YAN, c = a+YAN, e = b+YAN;
      f.push(a,c,b, b,c,e);
    }
    // uç kapakları
    for (const [h,nokta,kem,ters] of [[0,n[0][0],n[0][3],false],[halka-1,n.at(-1)[0],n.at(-2)[3],true]]) {
      const m = poz.length/3; poz.push(nokta.x,nokta.y,nokta.z); si.push(idx[kem],0,0,0); sw.push(1,0,0,0);
      for (let k=0;k<YAN;k++) { const a=h*YAN+k, b=h*YAN+(k+1)%YAN; ters ? f.push(m,b,a) : f.push(m,a,b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(poz,3));
    g.setIndex(f); g.computeVertexNormals();
    ekle(ad,g,si,sw);
  };

  // Tek kemiğe bağlı elips parça
  const top = (ad, kem, merkez, sx,sy,sz, sekil) => {
    const g = new THREE.SphereGeometry(1,24,18), a = g.attributes.position;
    for (let i=0;i<a.count;i++) {
      let x=a.getX(i), y=a.getY(i), z=a.getZ(i);
      if (sekil) [x,y,z] = sekil(x,y,z);
      a.setXYZ(i, merkez.x+x*sx, merkez.y+y*sy, merkez.z+z*sz);
    }
    g.computeVertexNormals();
    const si=[], sw=[]; for (let i=0;i<a.count;i++) { si.push(idx[kem],0,0,0); sw.push(1,0,0,0); }
    return ekle(ad,g,si,sw);
  };

  const G = 1+yag*.55, M = 1+kas*.3;
  const kalcaR = .15*o('kalca')*(1+yag*.4), belR = .12*o('bel')*(1+yag*.9);
  const gogusR = .17*o('omuz')*(1+yag*.3+kas*.25), boyunR = .052*o('boyun')*(1+kas*.2+yag*.2);
  zincir('govde', [
    [V(0,hipY-.09),kalcaR*.75,.085*G,'kalca'],
    [d('kalca'),kalcaR,.11*G,'kalca'],
    [d('bel'),belR,.09*(1+yag*1.1),'bel'],
    [d('gogus'),gogusR,.115*(1+yag*.4+kas*.3),'gogus'],
    [V(0,hipY+T*.92),omuzX*.95,.085*M,'gogus'],
    [V(0,hipY+T*1.02),boyunR*1.3,boyunR*1.2,'boyun'],
    [V(0,hipY+T+.11),boyunR,boyunR,'boyun']
  ]);
  for (const s of ['Sol','Sag']) {
    const a = o('kolk')*(1+yag*.35), om=d('ustKol'+s), di=d('onKol'+s), bi=d('el'+s);
    zincir('kol'+s, [[om,.06*a*M,.06*a*M,'ustKol'+s],[om.clone().lerp(di,.5),.048*a*(1+kas*.55),.048*a*M,'ustKol'+s],[di,.036*a,.036*a,'onKol'+s],[di.clone().lerp(bi,.3),.041*a*M,.038*a*M,'onKol'+s],[bi,.025*a,.02*a,'el'+s]]);
    top('omuzTop'+s,'ustKol'+s, om, .066*a*M,.066*a*M,.066*a*M);
    const yon = bi.clone().sub(di).normalize(), el = o('el');
    top('el'+s,'el'+s, bi.clone().addScaledVector(yon,.07*el), .038*el,.085*el,.022*el);
    const b = o('bacakk')*(1+yag*.4), u=d('uyluk'+s), dz=d('baldir'+s), ay=d('ayak'+s);
    zincir('bacak'+s, [[u,.085*b*M,.09*b*M,'uyluk'+s],[u.clone().lerp(dz,.45),.072*b*(1+kas*.4),.076*b*M,'uyluk'+s],[dz,.049*b,.052*b,'baldir'+s],[dz.clone().lerp(ay,.3),.054*b*M,.058*b*M,'baldir'+s],[ay,.033*b,.036*b,'ayak'+s]]);
    const f = o('ayak');
    top('ayak'+s,'ayak'+s, V(ay.x,.038*f,.055*f), .05*f,.04*f,.125*f);
  }
  const h = o('bas'), basM = V(0,hipY+T+.19*h*.95+.02);
  top('kafa','bas', basM, .09*h*o('yuz'),.118*h,.105*h, (x,y,z) => [y<-.2 ? x*(1+(o('cene')-1)*Math.min(1,(-.2-y)*2)) : x, y, z]);
  top('burun','bas', V(0,basM.y-.012*h,.103*h), .015*h*o('burun'),.025*h*o('burun'),.022*h*o('burun'));
  for (const y of [1,-1]) {
    top('kulak','bas', V(y*.09*h*o('yuz'),basM.y,0), .012*h,.028*h,.018*h);
    top('goz','bas', V(y*.032*h*o('yuz'),basM.y+.015*h,.099*h), .013*h,.007*h,.005*h).material = new THREE.MeshStandardMaterial({color:0x222222});
  }

  // Boy: tüm karakter ölçeklenir
  grup.updateMatrixWorld(true);
  const tepe = basM.y + .118*h;
  grup.scale.setScalar(p.boy/100/tepe);
  return { grup, kemik: ad => kemikler[idx[ad]], iskelet };
}

export function denetle(grup) {
  const hata = []; let ucgen = 0, kose = 0;
  grup.traverse(m => {
    if (!m.isSkinnedMesh) return;
    const g = m.geometry, p = g.attributes.position, w = g.attributes.skinWeight, i = g.attributes.skinIndex;
    kose += p.count; ucgen += g.index.count/3;
    for (let k=0;k<p.count;k++) {
      if (![p.getX(k),p.getY(k),p.getZ(k)].every(Number.isFinite)) { hata.push(m.name+': bozuk köşe'); break; }
      if (Math.abs(w.getX(k)+w.getY(k)+w.getZ(k)+w.getW(k)-1) > 1e-3) { hata.push(m.name+': ağırlık toplamı ≠ 1'); break; }
      if (i.getX(k) >= m.skeleton.bones.length || i.getY(k) >= m.skeleton.bones.length) { hata.push(m.name+': geçersiz kemik'); break; }
    }
  });
  return { hata, kose, ucgen };
}
