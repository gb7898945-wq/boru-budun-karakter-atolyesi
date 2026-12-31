// Hareket sistemi: FK, parmaklar, IK (el, ayak, gövde), animasyon harmanlama ve BVH aktarımı
import * as THREE from 'three';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';

const TARAF = ['Sol','Sag'], V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), rad = THREE.MathUtils.degToRad;
export const FK_KEMIKLER = [['ustKolSol','Sol üst kol'],['onKolSol','Sol ön kol'],['elSol','Sol el'],['ustKolSag','Sağ üst kol'],['onKolSag','Sağ ön kol'],['elSag','Sağ el'],['uylukSol','Sol uyluk'],['baldirSol','Sol baldır'],['ayakSol','Sol ayak'],['uylukSag','Sağ uyluk'],['baldirSag','Sağ baldır'],['ayakSag','Sağ ayak'],['kalca','Kalça'],['bel','Bel'],['gogus','Göğüs'],['boyun','Boyun'],['bas','Baş'],['kopruSol','Sol köprücük'],['kopruSag','Sağ köprücük'],['ayakUcSol','Sol ayak ucu'],['ayakUcSag','Sağ ayak ucu']];
const PARMAK = ['Baş parmak','İşaret','Orta','Yüzük','Serçe'];
export const EL_HAZIR = { 'Açık': [0,0,0,0,0], 'Yumruk': [60,100,100,100,100], 'Kılıç kavrama': [45,85,90,95,95], 'Ok çekme': [20,70,70,70,10], 'İşaret etme': [60,0,100,100,100] };

export const durum = { fk: {}, el: {}, secili: 'ustKolSol', ik: false, zemin: false, hedef: null, anim: false, a: 'Yürüme', b: 'Selam', karisim: { k: 0 }, hiz: { h: 100 } };
TARAF.forEach(t => durum.el[t] = [0,0,0,0,0]);

// Hazır hareketler: zamana (0–1) göre kemik açıları (derece)
const s = (t, f=0) => Math.sin((t+f)*Math.PI*2), ust = x => Math.max(0,x);
const HAREKET = {
  'Bekleme': [4, t => ({ gogus:[s(t)*1.5,0,0], bas:[0,s(t,.2)*6,0], ustKolSol:[0,0,-28+s(t)*2], ustKolSag:[0,0,28-s(t)*2] })],
  'Yürüme': [1.2, t => ({ uylukSol:[-25*s(t),0,0], uylukSag:[25*s(t),0,0], baldirSol:[40*ust(s(t,.25))+4,0,0], baldirSag:[40*ust(s(t,.75))+4,0,0], ustKolSol:[20*s(t),0,-30], ustKolSag:[-20*s(t),0,30], onKolSol:[-15,0,0], onKolSag:[-15,0,0], bel:[0,5*s(t),0] })],
  'Selam': [2, t => ({ ustKolSag:[0,0,-75], onKolSag:[0,0,-55+25*s(t*2)], ustKolSol:[0,0,-28], bas:[5,0,0] })],
  'Yay çekme': [3, t => { const c = Math.min(1, t*2); return { bel:[0,-20,0], bas:[0,35,0], ustKolSol:[0,0,40], ustKolSag:[-60*c,-20,-30*c], onKolSag:[-125*c,0,0] }; }],
  'Kılıç savurma': [1.4, t => ({ bel:[0,30*s(t),0], ustKolSag:[-60-50*s(t),0,10], onKolSag:[-40-30*ust(s(t,.25)),0,0], ustKolSol:[-20,0,-25], uylukSol:[-12,0,0], baldirSol:[18,0,0] })]
};
export const klipAdlari = () => Object.keys(HAREKET);

function klipYap(ad) {
  const [sure, f] = HAREKET[ad], N = 24, zaman = Array.from({length:N+1}, (_,i) => i/N*sure), izler = {};
  for (let i=0;i<=N;i++) for (const [k,a] of Object.entries(f((i%N)/N || (i===N && ad==='Yay çekme' ? 1 : 0))))
    (izler[k] ??= []).push(...Q().setFromEuler(new THREE.Euler(...a.map(rad))).toArray());
  return new THREE.AnimationClip(ad, sure, Object.entries(izler).map(([k,d]) => new THREE.QuaternionKeyframeTrack(k+'.quaternion', zaman, d)));
}

// BVH aktarımı: kaynak kemik adları eşlenir, duruş farkı (T ↔ A) kemik yönlerinden düzeltilir
const ESLE = { kalca:/^(hips?|pelvis)$/, bel:/^(spine|lowerback|abdomen)$/, gogus:/^(spine1|spine2|chest)$/, boyun:/^neck1?$/, bas:/^head$/ };
for (const [t,y,k] of [['Sol','left','l'],['Sag','right','r']]) Object.assign(ESLE, {
  ['ustKol'+t]: new RegExp(`^(${y}arm|${k}shldr)$`), ['onKol'+t]: new RegExp(`^(${y}forearm|${k}forearm)$`), ['el'+t]: new RegExp(`^(${y}hand|${k}hand)$`),
  ['uyluk'+t]: new RegExp(`^(${y}upleg|${y}hip|${k}thigh)$`), ['baldir'+t]: new RegExp(`^(${y}leg|${y}knee|${k}shin)$`), ['ayak'+t]: new RegExp(`^(${y}foot|${y}ankle|${k}foot)$`) });
export function bvhAktar(karakter, metin) {
  const { clip, skeleton } = new BVHLoader().parse(metin), eslesen = {};
  for (const b of skeleton.bones) { const n = b.name.toLowerCase().replace(/^.*:/,'').replace(/[_ ]/g,''); for (const k in ESLE) if (!eslesen[k] && ESLE[k].test(n)) eslesen[k] = b; }
  if (Object.keys(eslesen).length < 6) throw new Error('kemik adları tanınmadı');
  const duzelt = {}, ana = k => karakter.kemik(k).parent?.name;
  for (const k in eslesen) {
    const cocuk = { ustKol:'onKol', onKol:'el', uyluk:'baldir', baldir:'ayak' }[k.slice(0,-3)];
    if (!cocuk || !eslesen[cocuk+k.slice(-3)]) continue;
    const bizim = karakter.kemik(cocuk+k.slice(-3)).position.clone().normalize(), onun = eslesen[cocuk+k.slice(-3)].position.clone().normalize();
    duzelt[k] = Q().setFromUnitVectors(bizim, onun);
  }
  const duzeltme = k => duzelt[k] ?? (/^el/.test(k) ? duzelt['onKol'+k.slice(-3)] : null) ?? Q();
  const izler = [];
  for (const [k,b] of Object.entries(eslesen)) {
    const iz = clip.tracks.find(t => t.name === `${b.name}.quaternion` || t.name === `.bones[${b.name}].quaternion`);
    if (!iz) continue;
    const once = duzeltme(ana(k)).clone().invert(), sonra = duzeltme(k), d = [];
    for (let i=0;i<iz.values.length;i+=4) d.push(...once.clone().multiply(Q().fromArray(iz.values,i)).multiply(sonra).toArray());
    izler.push(new THREE.QuaternionKeyframeTrack(k+'.quaternion', iz.times, d));
  }
  HAREKET['BVH dosyası'] = [clip.duration, null];
  hazirKlip = new THREE.AnimationClip('BVH dosyası', clip.duration, izler);
  return izler.length;
}

let son = null, mixer = null, eylem = [], imza = '', hazirKlip = null;

// İki kemikli IK: omuz–dirsek–el ya da kalça–diz–ayak
function coz(ustK, altK, ucK, hedef, kutup) {
  ustK.quaternion.identity(); altK.quaternion.identity(); ustK.updateWorldMatrix(true, true);
  const A = ustK.getWorldPosition(V()), B = altK.getWorldPosition(V()), C = ucK.getWorldPosition(V());
  const a = A.distanceTo(B), b = B.distanceTo(C), u = hedef.clone().sub(A), d = THREE.MathUtils.clamp(u.length(), Math.abs(a-b)+1e-3, a+b-1e-3); u.normalize();
  const p = kutup.clone().addScaledVector(u, -kutup.dot(u)).normalize(), cos = THREE.MathUtils.clamp((a*a + d*d - b*b)/(2*a*d), -1, 1);
  const B2 = A.clone().addScaledVector(u, a*cos).addScaledVector(p, a*Math.sqrt(1-cos*cos)), C2 = A.clone().addScaledVector(u, d);
  const dondur = (k, eski, yeni) => { const q = Q().setFromUnitVectors(eski.normalize(), yeni.normalize()), w = k.getWorldQuaternion(Q()), pw = k.parent.getWorldQuaternion(Q()); k.quaternion.copy(pw.invert().multiply(q.multiply(w))); k.updateWorldMatrix(true, true); };
  dondur(ustK, B.sub(A), B2.clone().sub(A));
  const Bn = altK.getWorldPosition(V()); dondur(altK, ucK.getWorldPosition(V()).sub(Bn), C2.sub(Bn));
}

export function parmaklar(karakter) {
  for (const t of TARAF) for (let f=1;f<=5;f++) for (let k=1;k<=3;k++) {
    const b = karakter.kemik(`elP${f}${k}${t}`);
    if (b) b.quaternion.setFromAxisAngle(b.userData.eksen, rad((f === 1 ? [25,35,45] : [75,90,60])[k-1] * durum.el[t][f-1]/100));
  }
}

// Bacakları yere oturtur: ayak bileği zemindeki yüksekliğin altına inmez, taban düz kalır
function zemin(karakter, yapis) {
  const kok = karakter.grup;
  kok.updateMatrixWorld(true);
  const h = karakter.ayakY, uc = TARAF.map(t => karakter.kemik('ayak'+t).getWorldPosition(V()));
  if (yapis) kok.position.y += h - Math.min(uc[0].y, uc[1].y);
  kok.updateMatrixWorld(true);
  TARAF.forEach((t,i) => {
    const hedef = karakter.kemik('ayak'+t).getWorldPosition(V());
    if (hedef.y < h - .002) { hedef.y = h; coz(karakter.kemik('uyluk'+t), karakter.kemik('baldir'+t), karakter.kemik('ayak'+t), hedef, V().set(0,0,1)); }
    const ayak = karakter.kemik('ayak'+t); ayak.quaternion.copy(ayak.parent.getWorldQuaternion(Q()).invert());
  });
}

export function hedefleriKur(karakter) {
  karakter.grup.updateMatrixWorld(true);
  const al = ad => karakter.kemik(ad).getWorldPosition(V());
  durum.hedef = { elSol: al('elSol'), elSag: al('elSag'), ayakSol: al('ayakSol'), ayakSag: al('ayakSag'), kalca: al('kalca') };
}
export function ikUygula(karakter) {
  const H = durum.hedef, kalca = karakter.kemik('kalca');
  kalca.position.copy(kalca.parent.worldToLocal(H.kalca.clone()));
  for (const n of ['bel','gogus']) karakter.kemik(n).quaternion.identity();
  karakter.grup.updateMatrixWorld(true);
  // Uzaktaki el hedefine gövde de eğilir
  for (const t of TARAF) {
    const omuz = karakter.kemik('ustKol'+t).getWorldPosition(V()), boy = karakter.kemik('onKol'+t).position.length() + karakter.kemik('el'+t).position.length();
    const fazla = H['el'+t].distanceTo(omuz) - boy;
    if (fazla > 0) {
      const bel = karakter.kemik('bel'), O = bel.getWorldPosition(V()), q = Q().setFromUnitVectors(omuz.sub(O).normalize(), H['el'+t].clone().sub(O).normalize());
      bel.quaternion.slerp(q.multiply(bel.quaternion.clone()), Math.min(.5, fazla*1.5)); bel.updateWorldMatrix(true, true);
    }
  }
  for (const t of TARAF) {
    coz(karakter.kemik('ustKol'+t), karakter.kemik('onKol'+t), karakter.kemik('el'+t), H['el'+t], V().set(t === 'Sol' ? .4 : -.4, -.5, -1));
    coz(karakter.kemik('uyluk'+t), karakter.kemik('baldir'+t), karakter.kemik('ayak'+t), H['ayak'+t], V().set(0,0,1));
    const ayak = karakter.kemik('ayak'+t); ayak.quaternion.copy(ayak.parent.getWorldQuaternion(Q()).invert());
  }
}

// pozUygula'nın sonunda: FK, parmaklar, zemin, IK
export function sabitUygula(karakter) {
  for (const [k,a] of Object.entries(durum.fk)) karakter.kemik(k)?.quaternion.multiply(Q().setFromEuler(new THREE.Euler(...a.map(rad))));
  parmaklar(karakter);
  if (durum.ik) { if (!durum.hedef) hedefleriKur(karakter); ikUygula(karakter); }
  else if (durum.zemin) zemin(karakter, true);
}

// Her karede: animasyon çalışıyorsa iki hareket harmanlanarak oynatılır
export function kare(karakter, dt) {
  if (!durum.anim) return;
  const yeni = `${durum.a}|${durum.b}`;
  if (son !== karakter || imza !== yeni) {
    son = karakter; imza = yeni; mixer = new THREE.AnimationMixer(karakter.grup);
    eylem = [durum.a, durum.b].map((ad,i) => { const k = ad === 'BVH dosyası' ? hazirKlip : klipYap(ad); const e = mixer.clipAction(i ? k.clone() : k); e.play(); return e; });
  }
  eylem[0].setEffectiveWeight(1 - durum.karisim.k/100); eylem[1].setEffectiveWeight(durum.karisim.k/100);
  karakter.iskelet.bones.forEach(b => { if (!/^goz/.test(b.name)) b.quaternion.identity(); });
  karakter.grup.position.y = 0;
  mixer.update(0); mixer.update(dt*durum.hiz.h/100);
  parmaklar(karakter);
  if (durum.zemin) zemin(karakter, true);
}
export const sifirlaAnim = () => { son = null; };

// IK tutamakları: parmakla sürüklenen küreler
export function ikTutamak(sahne, tuval, kamera, kontrol, al, degisti) {
  const kureler = {}, isin = new THREE.Raycaster(), duzlem = new THREE.Plane(), nokta = V();
  for (const ad of ['elSol','elSag','ayakSol','ayakSag','kalca']) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.035,12,8), new THREE.MeshBasicMaterial({ color: ad === 'kalca' ? 0x4ac0ff : 0xffb020, depthTest: false, transparent: true, opacity: .85 }));
    m.renderOrder = 10; m.name = ad; m.visible = false; sahne.add(m); kureler[ad] = m;
  }
  let tut = null;
  const yon = e => { const k = tuval.getBoundingClientRect(); isin.setFromCamera(new THREE.Vector2((e.clientX-k.left)/k.width*2-1, 1-(e.clientY-k.top)/k.height*2), kamera); };
  tuval.addEventListener('pointerdown', e => {
    if (!durum.ik || !kureler.kalca.visible) return;
    const k = tuval.getBoundingClientRect(); let en = 40;
    for (const m of Object.values(kureler)) { const p = m.position.clone().project(kamera), d = Math.hypot((p.x+1)/2*k.width + k.left - e.clientX, (1-p.y)/2*k.height + k.top - e.clientY); if (d < en) { en = d; tut = m; } }
    if (!tut) return;
    kontrol.enabled = false; duzlem.setFromNormalAndCoplanarPoint(kamera.getWorldDirection(V()), tut.position); tuval.setPointerCapture(e.pointerId);
  }, true);
  tuval.addEventListener('pointermove', e => { if (!tut) return; yon(e); if (isin.ray.intersectPlane(duzlem, nokta)) { durum.hedef[tut.name].copy(nokta); degisti(); } });
  const birak = () => { tut = null; kontrol.enabled = true; };
  tuval.addEventListener('pointerup', birak); tuval.addEventListener('pointercancel', birak);
  return goster => { for (const [ad,m] of Object.entries(kureler)) { m.visible = goster && durum.ik && !!durum.hedef; if (m.visible) m.position.copy(durum.hedef[ad]); } al(); };
}
