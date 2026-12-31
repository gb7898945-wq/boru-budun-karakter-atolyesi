import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TIPLER, tipUygula, tipDonanimi, GOKTURK_YUZ, ATLI_ORAN, OKCU_KASI } from './tipler.js?v=41';
import { AYARLAR, varsayilan, cinsiyetSec, karakterOlustur, denetle, dokuHazirMi, dokuHazirla, dokuKur } from './govde.js?v=41';
import { agKur } from './ag.js?v=33';
import { ekipmanEkle, PARCALAR } from './ekipman.js?v=46';
import { coz, kaydet, kayitOku, jsonIndir, glbIndir } from './dosya.js?v=46';

import { kasHazirla, kasUygula } from './kas.js?v=47';
import { eklemHazirla } from './eklem.js?v=40';

import { sikla } from './sikla.js?v=33';

import { mankenYap } from './manken.js?v=33';

// Sürgü kayarken hafif önizleme; parmak kalkınca tam ayrıntı bir kez kurulur
let surukle = false, hafif = false;
document.addEventListener('input', e => { if (e.target.type === 'range') surukle = true; }, true);
document.addEventListener('change', e => { if (e.target.type !== 'range') return; surukle = false; if (hafif) yenile(); }, true);

import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { AU, IFADELER, EK_SURGULER, yeniMimik, yuzHazirla, yuzUygula } from './mimik.js?v=33';
const mimik = yeniMimik();

import * as H from './hareket.js?v=47';
import { iskeletHazirla, iskeletGuncelle } from './iskelet.js?v=51';
import { K31, SURUM_ADI, K31_POZ, k31Hazirla, k31Guncelle } from './k31.js?v=2';
import { filmKur } from './film.js?v=49';
import { carpismaUygula } from './carpisma.js?v=51';
import { isiHaritasi } from './boya.js?v=33';

const $ = s => document.querySelector(s);
const cizici = new THREE.WebGLRenderer({ canvas: $('#sahne'), antialias: true });
dokuKur(cizici);
cizici.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const sahne = new THREE.Scene(); sahne.background = new THREE.Color(0x1b1d22);
const kamera = new THREE.PerspectiveCamera(35, 1, .005, 50); kamera.position.set(0, 1.1, 4.2);
const kontrol = new OrbitControls(kamera, cizici.domElement);
kontrol.target.set(0, .95, 0); kontrol.minDistance = .02; kontrol.zoomToCursor = true; kontrol.maxDistance = 7;
// Film tonlaması ve oda yansıması: ten, metal ve deri daha doğal görünür
cizici.toneMapping = THREE.ACESFilmicToneMapping; cizici.toneMappingExposure = .8;
sahne.environment = new THREE.PMREMGenerator(cizici).fromScene(new RoomEnvironment(), .04).texture;
sahne.environmentIntensity = .25;
sahne.add(new THREE.HemisphereLight(0xfff4e6, 0x4a4038, .35));
const gunes = new THREE.DirectionalLight(0xfff1e0, 1.7); gunes.position.set(1.5,2.5,3); sahne.add(gunes);
const arka = new THREE.DirectionalLight(0xbfd0ff, .9); arka.position.set(-3,2,-3); sahne.add(arka);
sahne.add(new THREE.GridHelper(4, 16, 0x555a66, 0x333740));

const POZLAR = [['kolKaldir','Kolu kaldır',-40,130,0],['dirsek','Dirsek bük',0,135,0],['diz','Diz bük',0,120,0],['kalcaB','Bacağı öne al',-30,90,0],['basC','Baş çevir',-60,60,0],['belE','Belden eğil',-20,45,0],['kasSis','Hareketle kas şişmesi',0,100,50],['hacim','Hacim koruma (poz düzeltme)',0,100,60]];
const ag = agKur(sahne);
let agGoster = true, secili = null, aktif = null, capi = 30, aynali = true;
let dokuBekliyor = null;
let ayar = varsayilan(), poz = Object.fromEntries(POZLAR.map(a => [a[0], a[4]]));
let ekipman = { tohum: 1 }, karakter, sekme = 'Gövde', bekliyor = false;

// Biçim hedefleri (ifade, kas) yalnız gerektiğinde hazırlanır: açılış ve sürgüler hızlanır, bellek azalır
let tumMorf = false; // GLB dışa aktarırken hepsi hazırlanır
const yuzGerekli = () => tumMorf || sekme === 'İfade' || mimik.kirp || mimik.konus || AU.some(a => mimik[a[0]]);
const kasGerekli = () => tumMorf || ['kolKaldir','dirsek','diz','kalcaB'].some(k => poz[k]);
const k31Gerekli = () => tumMorf || poz.kalcaB > 0 || (K31.surum === 2 && poz.kolKaldir > 0) || H.durum.anim || H.durum.ik || Object.keys(H.durum.fk).some(k => k.startsWith('uyluk') || k.startsWith('ustKol'));
function yenidenKur() { const h = H.durum.hedef; kur(); if (h) { H.durum.hedef = h; pozUygula(); } } // IK duruşu korunur
function pozUygula() {
  const r = k => THREE.MathUtils.degToRad(poz[k]), K = karakter.kemik;
  karakter.iskelet.bones.forEach(b => { if (!/^goz/.test(b.name)) b.quaternion.identity(); });
  K('kalca').position.copy(K('kalca').userData.ilk ??= K('kalca').position.clone());
  // Kas hedefleri düz duruşta ölçülür: kemikler döndürülmeden önce
  if (!karakter.kasHazir && !karakter.cocuk && !hafif && kasGerekli()) { karakter.grup.position.y = 0; karakter.grup.updateMatrixWorld(true); kasHazirla(karakter); karakter.kasHazir = true; }
  for (const [s,y] of [['Sol',1],['Sag',-1]]) {
    K('ustKol'+s).rotation.z = y*r('kolKaldir');
    K('onKol'+s).rotation.x = -r('dirsek');
    K('baldir'+s).rotation.x = r('diz');
    K('uyluk'+s).rotation.x = -r('kalcaB');
  }
  K('bas').rotation.y = r('basC'); K('bel').rotation.x = r('belE');
  kasUygula(karakter, poz);
  const otur = THREE.MathUtils.clamp((16/12 - ayar.yas) / (8/12), 0, 1); // 8 aya kadar oturur, 16 ayda ayakta
  karakter.grup.position.y = 0;
  if (otur) {
    for (const t of ['Sol','Sag']) { K('uyluk'+t).rotation.x = -Math.PI/2*otur; K('baldir'+t).rotation.x = .5*otur; K('onKol'+t).rotation.x = -.5*otur; }
    karakter.grup.updateMatrixWorld(true);
    const kalcaY = karakter.kemik('uylukSol').getWorldPosition(new THREE.Vector3()).y;
    karakter.grup.position.y = -(kalcaY - .05) * otur**2;
  }
  if (ayar.yas >= 1) H.sabitUygula(karakter);
  // K3.1: düzeltme ilk bacak hareketinde bir kez hazırlanır (ara kemik hesabından önce: kol telafisi iki kez uygulanmasın)
  if (K31.surum && !karakter.k31 && !hafif && !karakter.cocuk && k31Gerekli()) k31Hazirla(karakter, () => iskeletGuncelle(karakter, { fk: {}, ik: false }));
  iskeletGuncelle(karakter, H.durum);
  k31Guncelle(karakter);
  agGuncelle();
}
let sonBoy = 1.75;
function cerceve() { // boy çok değişince kamera karaktere yaklaşır ya da uzaklaşır
  const h = karakter.boy; if (Math.abs(h-sonBoy) < .015) return;
  kamera.position.sub(kontrol.target).multiplyScalar(h/sonBoy); kontrol.target.set(0, h*.54, 0); kamera.position.add(kontrol.target); sonBoy = h;
}
function agGuncelle() { const acik = sekme === 'Ağ'; ag.guncelle(karakter, acik ? secili : null, acik && agGoster); }
function kur() {
  if (!dokuHazirMi(ayar)) { // yeni doku inene kadar eski görünüm kalır
    bildir('Doku yükleniyor…');
    if (!dokuBekliyor) dokuBekliyor = dokuHazirla(ayar).then(() => {
      dokuBekliyor = null; bildir('Hazır'); kur();
      if (sekme === 'Ağ') panel(); // sürgü sürüklenirken panel yeniden kurulmaz
    }, () => { dokuBekliyor = null; bildir('HATA: doku yüklenemedi'); });
    return;
  }
  if (karakter) {
    sahne.remove(karakter.grup);
    karakter.grup.traverse(m => m.geometry?.dispose());
    karakter.iskelet.dispose();
  }
  const yuzMorf = !surukle && yuzGerekli();
  karakter = karakterOlustur({ ...ayar, yuzMorf, ...(surukle && !aktif ? { ayrinti: Math.max(ayar.ayrinti, 1) } : {}) });
  karakter.yuzMorf = yuzMorf;
  { const g = karakter.grup.getObjectByName('govde').geometry; g.userData.tamIx = g.index.array; } // K3.2 giysi altındaki teni de hesaba katar
  ekipmanEkle(karakter, ekipman); if (karakter.cocuk) mankenYap(karakter); sikla(karakter, surukle ? 0 : ayar.siklik); if (yuzMorf) yuzHazirla(karakter, !ayar.siklik); iskeletHazirla(karakter); eklemHazirla(karakter); hafif = surukle; sahne.add(karakter.grup); H.durum.hedef = null; H.sifirlaAnim(); pozUygula(); cerceve(); isiGuncelle();
}
const yenile = () => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(() => { bekliyor = false; kur(); }); } };
const bildir = m => { $('#durum').textContent = m; };

function yukle(v) {
  ({ ayar, ekipman } = coz(v));
  secili = aktif = null;
  kur(); panel();
}
const dugme = (yazi, is) => { const b = document.createElement('button'); b.textContent = yazi; b.onclick = is; $('#panel').append(b); };
// Yaş basamakları: 2 yaşa kadar ay ay, 18'e kadar üçer ay, sonrası yıl yıl
const YASLAR = [...Array.from({length:23}, (_,i) => (i+1)/12), ...Array.from({length:64}, (_,i) => 2+i/4), ...Array.from({length:58}, (_,i) => 18+i)];
const yasYazi = y => { const ay = Math.round(y*12); return ay < 24 ? ay + ' aylık' : y < 18 ? Math.floor(ay/12) + ' yaş' + (ay%12 ? ' ' + ay%12 + ' ay' : '') : Math.round(y) + ' yaş'; };
function yasSurgusu() {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('b');
  const sira = () => YASLAR.reduce((en,y,n) => Math.abs(y-ayar.yas) < Math.abs(YASLAR[en]-ayar.yas) ? n : en, 0);
  const sec = n => { n = Math.max(0, Math.min(YASLAR.length-1, n)); ayar.yas = YASLAR[n]; i.value = n; s.textContent = yasYazi(ayar.yas); yenile(); };
  i.type = 'range'; i.min = 0; i.max = YASLAR.length-1; i.value = sira(); s.textContent = yasYazi(ayar.yas);
  i.oninput = () => sec(+i.value); i.onchange = () => requestAnimationFrame(panel);
  l.append('Yaş', s, i); $('#panel').append(l);
  dugme('Yaş −', () => { sec(sira()-1); requestAnimationFrame(panel); });
  dugme('Yaş +', () => { sec(sira()+1); requestAnimationFrame(panel); });
}
function surgu([ad,etiket,min,max], hedef, degisti) {
  if (ad === 'yas') return yasSurgusu();
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('b');
  i.type = 'range'; i.min = min; i.max = max; if (ad === 'yas') i.step = .1;
  i.value = s.textContent = hedef[ad];
  i.oninput = () => { hedef[ad] = +i.value; s.textContent = i.value; degisti(); };
  l.append(etiket, s, i); $('#panel').append(l);
}
// Sekme düzeni: yeni bir sekme eklemek için adını ilgili gruba yazmak yeterli.
// Listede olmayan bir ayar sekmesi kendiliğinden "Diğer" grubunda görünür.
const GRUPLAR = { Beden: ['Gövde','Biçim','Oran','Kas','Yağ','Cilt'], Yüz: ['Yüz','İfade','Baş'], Savaşçı: ['Donanım'], Hareket: ['Poz','FK','IK','El','Animasyon','Ağırlık'], Atölye: ['Ağ','Dosya'] };
{ const bilinen = Object.values(GRUPLAR).flat(), diger = Object.keys(AYARLAR).filter(a => !bilinen.includes(a)); if (diger.length) GRUPLAR['Diğer'] = diger; }
const sonSekme = {}, acikBolum = new Set();
let cizilen = null;
const grupAdi = () => Object.keys(GRUPLAR).find(g => GRUPLAR[g].includes(sekme));
let boyaKemik = 'onKolSol';
const boyaDurum = { m: 50, cap: 30 };
function isiGuncelle() { if (karakter) isiHaritasi(karakter, sekme === 'Ağırlık' && !karakter.cocuk ? boyaKemik : null); }
function sekmeSec(ad) { if (document.body.classList.contains('kapali')) panelBoyu(acikBoy); sekme = ad; sonSekme[grupAdi()] = ad; if (ad === 'İfade' && !karakter.yuzMorf) yenidenKur(); panel(); agGuncelle(); isiGuncelle(); if (ad === 'Yüz' || ad === 'İfade') $('#yakin').click(); }
function menu() {
  const yap = (yer, ad, secili, tikla) => { const b = document.createElement('button'); b.textContent = ad; b.onclick = tikla; b.classList.toggle('secili', secili); $(yer).append(b); return b; };
  $('#gruplar').innerHTML = $('#sekmeler').innerHTML = '';
  for (const g in GRUPLAR) yap('#gruplar', g, g === grupAdi(), () => sekmeSec(sonSekme[g] ?? GRUPLAR[g][0]));
  yap('#gruplar', document.body.classList.contains('kapali') ? '▲' : '▼', false, () => panelBoyu(document.body.classList.contains('kapali') ? acikBoy : 0)).id = 'boy';
  for (const ad of GRUPLAR[grupAdi()]) yap('#sekmeler', ad, ad === sekme, () => sekmeSec(ad));
}
// Panel yüksekliği: tutamak sürüklenir, seçilen ölçü telefonda hatırlanır. 0 = kapalı
let acikBoy = Math.round(innerHeight*.36);
function panelBoyu(y, menuCiz = true) {
  y = Math.round(THREE.MathUtils.clamp(y, 0, Math.max(0, innerHeight - 250)));
  if (y < 50) y = 0; else acikBoy = y;
  document.body.classList.toggle('kapali', !y); $('#panel').style.height = y + 'px';
  try { localStorage.setItem('panelBoyu', y); localStorage.setItem('panelAcikBoy', acikBoy); } catch {}
  if (menuCiz) menu();
}
{
  const t = $('#tutamak'); let bas = null;
  t.addEventListener('pointerdown', e => { bas = [e.clientY, $('#panel').offsetHeight]; t.setPointerCapture(e.pointerId); });
  t.addEventListener('pointermove', e => { if (bas) panelBoyu(bas[1] + bas[0] - e.clientY, false); });
  t.addEventListener('pointerup', () => { bas = null; menu(); });
  t.addEventListener('pointercancel', () => { bas = null; });
}

// Açılır bölüm: içinde oluşturulan her şey başlığın altına toplanır
function katla(baslik, ciz) {
  const d = document.createElement('details'), s = document.createElement('summary'), once = $('#panel').children.length;
  s.textContent = baslik; d.append(s); ciz();
  d.append(...[...$('#panel').children].slice(once));
  const k = sekme + baslik; d.open = acikBolum.has(k); d.ontoggle = () => d.open ? acikBolum.add(k) : acikBolum.delete(k);
  $('#panel').append(d);
}
function panel() {
  const kaydirma = cizilen === sekme ? $('#panel').scrollTop : 0;
  menu();
  $('#panel').innerHTML = '';
  icerik();
  $('#panel').scrollTop = kaydirma; cizilen = sekme;
}
function secim(liste, deger, degisti) {
  const s = document.createElement('select');
  for (const [v,e] of liste) s.add(new Option(e, v, false, v === deger));
  s.onchange = () => degisti(s.value); $('#panel').append(s);
}
function yazi(metin) { const p = document.createElement('p'); p.textContent = metin; $('#panel').append(p); }
function anahtar(etiket, acik, tikla) { dugme(etiket, () => { tikla(); panel(); }); $('#panel').lastChild.classList.toggle('secili', acik); }
function hareketPaneli() {
  const D = H.durum;
  if (sekme === 'FK') {
    secim(H.FK_KEMIKLER, D.secili, v => { D.secili = v; panel(); });
    const a = D.fk[D.secili] ?? [0,0,0], d = { x: a[0], y: a[1], z: a[2] };
    for (const [k,e] of [['x','Öne / arkaya'],['y','Kendi ekseninde'],['z','Yana']]) surgu([k,e,-150,150], d, () => { D.fk[D.secili] = [d.x,d.y,d.z]; pozUygula(); });
    dugme('FK sıfırla', () => { D.fk = {}; pozUygula(); panel(); });
  } else if (sekme === 'IK') {
    anahtar('IK tutamakları', D.ik, () => { D.ik = !D.ik; D.anim = false; D.hedef = null; pozUygula(); });
    anahtar('Ayaklar zemine otursun', D.zemin, () => { D.zemin = !D.zemin; pozUygula(); });
    dugme('IK sıfırla', () => { D.hedef = null; pozUygula(); });
    yazi('Sarı küreleri parmağınla sürükle: eller ve ayaklar. Mavi küre kalçayı (tüm gövdeyi) taşır.');
  } else if (sekme === 'El') {
    for (const [ad, deger] of Object.entries(H.EL_HAZIR)) dugme(ad, () => { D.el = { Sol: [...deger], Sag: [...deger] }; pozUygula(); panel(); });
    for (const [t, e] of [['Sol','Sol el'],['Sag','Sağ el']]) katla(e, () => ['Baş parmak','İşaret','Orta','Yüzük','Serçe'].forEach((ad,i) => surgu([i,ad,0,100], D.el[t], pozUygula)));
    if (ayar.ayrinti) yazi('Parmaklar yalnız tam ağda (üçgen yoğunluğu 2 ve üstü) oynar.');
  } else if (sekme === 'Animasyon') {
    anahtar(D.anim ? 'Durdur' : 'Oynat', D.anim, () => { D.anim = !D.anim; D.ik = false; H.sifirlaAnim(); pozUygula(); });
    anahtar('Ayaklar zemine otursun', D.zemin, () => { D.zemin = !D.zemin; });
    const adlar = () => [...H.klipAdlari()].map(a => [a,a]);
    yazi('Birinci hareket'); secim(adlar(), D.a, v => D.a = v);
    yazi('İkinci hareket'); secim(adlar(), D.b, v => D.b = v);
    surgu(['k','Harman (birinci ↔ ikinci)',0,100], D.karisim, () => {});
    surgu(['h','Hız (%)',10,200], D.hiz, () => {});
    dugme('BVH hareketi aktar', () => $('#bvh').click());
    dugme('Esneme filmi', () => film.ac());
  } else {
    if (karakter.cocuk || ayar.ayrinti) return yazi('Ağırlık boyama yetişkinde, tam ağda çalışır.');
    secim(H.FK_KEMIKLER, boyaKemik, v => { boyaKemik = v; isiGuncelle(); });
    surgu(['m','Güç (− azalt, + artır)',-100,100], boyaDurum, () => {});
    surgu(['cap','Fırça büyüklüğü',1,100], boyaDurum, () => {});
    anahtar('İki taraf birlikte', aynali, () => { aynali = !aynali; });
    dugme('Geri al', () => { ayar.boya.pop(); kur(); });
    dugme('Boyaları sil', () => { ayar.boya = []; kur(); });
    yazi('Modele dokun: seçili kemiğin etkisi boyanır. Kırmızı tam etki, mavi etkisiz.');
  }
}
function icerik() {
  if (['FK','IK','El','Animasyon','Ağırlık'].includes(sekme)) return hareketPaneli();
  if (sekme === 'Gövde') ['Erkek','Kadın'].forEach((ad, c) => {
    dugme(ad, () => { cinsiyetSec(ayar, c); kur(); panel(); });
    $('#panel').lastChild.classList.toggle('secili', ayar.cinsiyet === c);
  });
  if (sekme === 'Biçim') tipPaneli();
  if (sekme === 'Oran') {
    dugme('Atlı savaşçı oranı', () => { Object.assign(ayar, ATLI_ORAN); kur(); panel(); bildir('Atlı savaşçı oranı uygulandı (tasarım yorumu)'); });
    dugme('Oranları sıfırla', () => { for (const [ad,,,,v] of AYARLAR['Oran']) ayar[ad] = v; kur(); panel(); });
  }
  if (sekme === 'Kas') {
    dugme('Atlı okçu kası', () => { Object.assign(ayar, OKCU_KASI); kur(); panel(); bildir('Atlı okçu kası uygulandı (tasarım yorumu)'); });
    dugme('Kasları sıfırla', () => { for (const [ad,,,,v] of AYARLAR['Kas']) ayar[ad] = v; kur(); panel(); });
  }
  if (sekme === 'İfade') {
    const uygula = () => { yuzUygula(karakter, mimik, 0); agGuncelle(); };
    for (const [ad, deger] of Object.entries(IFADELER)) dugme(ad, () => { Object.assign(mimik, { ...yeniMimik(), kirp: mimik.kirp, gez: mimik.gez, konus: mimik.konus }, deger); uygula(); panel(); $('#yakin').click(); });
    for (const [ad, etiket] of [['kirp','Göz kırpma'],['gez','Bakış gezinsin'],['konus','Konuşma']]) {
      dugme(etiket, () => { mimik[ad] = !mimik[ad]; panel(); });
      $('#panel').lastChild.classList.toggle('secili', mimik[ad]);
    }
    if (ayar.siklik >= 2) { const n = document.createElement('p'); n.textContent = 'İfadeler en yüksek üçgen yoğunluğunda kapalıdır (bellek).'; $('#panel').append(n); }
    const au = (...k) => () => AU.filter(a => k.includes(a[0])).forEach(([ad,e]) => surgu([ad,e,0,100], mimik, uygula));
    katla('Bakış ve simetri', () => EK_SURGULER.forEach(a => surgu(a, mimik, uygula)));
    katla('Göz ve kaş', au('au1','au2','au4','kas','au5','au7','au45'));
    katla('Ağız ve çene', au('au10','au12','au14','au15','au16','au20','au18','au22','disa','au24','au25','yanAra','au26'));
    katla('Burun ve boyun', au('au9','au9b','burunAsagi','au38','au21'));
  }
  if (sekme === 'Yüz') {
    dugme('Göktürk yüzü', () => { Object.assign(ayar, GOKTURK_YUZ); kur(); panel(); bildir('Göktürk yüzü uygulandı (tasarım yorumu)'); });
    dugme('Yüzü sıfırla', () => { for (const [ad,,,,v] of AYARLAR['Yüz']) ayar[ad] = v; kur(); panel(); });
  }
  if (sekme === 'Yüz') {
    const bolum = { 'Göz': /^yGoz|^yPinar|^yKapak/, 'Kaş ve alın': /^yKas|^yAlin/, 'Burun': /^yKemer|^yBurun/, 'Ağız ve dudak': /^yAgiz|Dudak|^yAyY/, 'Yanak, çene, kulak': /^yElmacik|^yYanak|^yCene|^yKulak/, 'Simetri': /^yAsim/ };
    for (const [ad, desen] of Object.entries(bolum)) katla(ad, () => AYARLAR['Yüz'].filter(a => desen.test(a[0])).forEach(a => surgu(a, ayar, yenile)));
  }
  else if (AYARLAR[sekme]) AYARLAR[sekme].filter(a => a[0] !== 'gogusB' || ayar.cinsiyet).forEach(a => surgu(a, ayar, yenile));
  else if (sekme === 'Poz') {
    anahtar('Eklem sistemi: ' + SURUM_ADI[K31.surum], K31.surum === 2, () => { K31.surum = (K31.surum + 1) % 3; yenidenKur(); });
    for (const [ad, p, fk = {}, zemin = false] of K31_POZ) dugme(ad, () => {
      for (const a of POZLAR) poz[a[0]] = p[a[0]] ?? a[4];
      Object.assign(H.durum, { fk: structuredClone(fk), zemin, anim: false, ik: false, hedef: null }); pozUygula(); panel();
    });
    POZLAR.forEach(a => surgu(a, poz, pozUygula));
  } else if (sekme === 'Donanım') {
    const baslik = document.createElement('p'); baslik.textContent = 'Göktürk donanımı (kodla üretilir)'; $('#panel').append(baslik);
    for (const [ad, etiket] of PARCALAR.filter(a => !karakter.cocuk || a[0] === 'giysi')) {
      dugme(etiket, () => { ekipman[ad] = !ekipman[ad]; const tek = { giysi:['tunik','kaftan'], tunik:['giysi','kaftan'], kaftan:['giysi','tunik'] }; if (ekipman[ad]) for (const d of tek[ad] ?? []) ekipman[d] = false; kur(); panel(); });
      $('#panel').lastChild.classList.toggle('secili', !!ekipman[ad]);
    }
    dugme('Tümünü kuşan', () => { for (const [ad] of PARCALAR) ekipman[ad] = ad !== 'giysi' && ad !== 'tunik'; kur(); panel(); });
    dugme('Yeni desen üret', () => { ekipman.tohum = 1 + Math.floor(Math.random()*999999); kur(); bildir('Desen no: ' + ekipman.tohum); });
  } else if (sekme === 'Ağ') agPaneli();
  else {
    dugme('Telefona kaydet', () => { try { kaydet(ayar, ekipman); bildir('Kaydedildi'); } catch { bildir('Kaydedilemedi'); } });
    dugme('Kaydı yükle', () => { try { const v = kayitOku(); if (v) { yukle(v); bildir('Yüklendi'); } else bildir('Kayıt yok'); } catch { bildir('Kayıt okunamadı'); } });
    dugme('JSON indir', () => jsonIndir(ayar, ekipman));
    dugme('JSON aç', () => $('#dosya').click());
    dugme('GLB indir', () => { tumMorf = true; yenidenKur(); tumMorf = false; glbIndir(karakter.grup, () => bildir('GLB hatası')); });
    dugme('Kalite denetimi', () => { const r = denetle(karakter.grup); bildir((r.hata.length ? r.hata.join(', ') : 'Veri hatası yok') + ` · ${r.kose} köşe · ${r.ucgen} üçgen`); });
    dugme('Sıfırla', () => yukle({}));
  }
}
// Göktürk hazır tipleri: seçilince beden ayarlanır, elle yapılan nokta düzenlemeleri korunur
function tipPaneli() {
  let donem = null;
  for (const t of TIPLER) {
    if (t.donem !== donem) { donem = t.donem; const b = document.createElement('p'); b.textContent = donem; $('#panel').append(b); }
    dugme(t.ad, () => { ayar = tipUygula(ayar, t); ekipman = tipDonanimi(ekipman, t); secili = aktif = null; kur(); panel(); bildir(t.ad + ' uygulandı'); });
  }
  dugme('Ölçüleri sıfırla', () => { for (const [ad,,,,v] of AYARLAR['Biçim']) ayar[ad] = v; kur(); panel(); });
  const n = document.createElement('p'); n.textContent = 'Hazır tipler tasarım yorumudur; döneme ait beden ölçüsü değildir.'; $('#panel').append(n);
}
const AYRINTI = ['Tam', 'Düşük', 'Çok düşük'];
function agPaneli() {
  const durumU = { y: ayar.siklik ? 2 + ayar.siklik : 2 - ayar.ayrinti };
  surgu(['y', 'Üçgen yoğunluğu (0 az · 4 çok)', 0, 4], durumU, () => {
    ayar.ayrinti = Math.max(0, 2-durumU.y); ayar.siklik = Math.max(0, durumU.y-2); secili = aktif = null; yenile();
  });
  $('#panel').lastChild.querySelector('input').onchange = () => requestAnimationFrame(panel);
  const sayi = document.createElement('p'); let n = 0;
  karakter.grup.traverse(m => { if (m.isMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count)/3; });
  sayi.textContent = `Toplam ${Math.round(n).toLocaleString('tr')} üçgen (her şey dahil)`;
  $('#panel').append(sayi);
  dugme(agGoster ? 'Ağ çizgileri: açık' : 'Ağ çizgileri: kapalı', () => { agGoster = !agGoster; agGuncelle(); panel(); });
  if (ayar.ayrinti || karakter.cocuk) {
    const n = document.createElement('p'); n.textContent = 'Nokta düzenleme yetişkinde, üçgen yoğunluğu 2–4 iken çalışır. Düzenlemeler düşük ağda da görünür.';
    $('#panel').append(n); return;
  }
  dugme(aynali ? 'İki taraf birlikte: açık' : 'İki taraf birlikte: kapalı', () => { aynali = !aynali; if (aktif) { aktif.a = aynali; kur(); } panel(); });
  dugme('Geri al', () => { ayar.duzen.pop(); aktif = null; kur(); panel(); });
  dugme('Düzenlemeleri sil', () => { ayar.duzen = []; secili = aktif = null; kur(); panel(); });
  const not = document.createElement('p'); not.id = 'secim';
  not.textContent = secili === null ? 'Modelde bir noktaya dokun.' : `Seçili köşe: ${secili}`;
  $('#panel').append(not);
  if (secili === null) return;
  const durum = { it: aktif ? Math.round(aktif.m / .006) : 0, cap: capi };
  const uygula = () => {
    capi = durum.cap;
    if (!aktif) {
      if (!durum.it) return;
      if (ayar.duzen.length >= 100) return bildir('En fazla 100 düzenleme');
      aktif = { v: secili, r: 0, m: 0, a: aynali }; ayar.duzen.push(aktif);
    }
    aktif.r = .15 + capi * .0185; aktif.m = durum.it * .006; yenile();
  };
  surgu(['it', 'İçeri it / dışarı çek', -100, 100], durum, uygula);
  surgu(['cap', 'Etki alanı', 1, 100], durum, uygula);
}
let basilan = null;
const tuval = cizici.domElement;
tuval.addEventListener('pointerdown', e => { basilan = e.isPrimary ? [e.clientX, e.clientY] : null; });
tuval.addEventListener('pointerup', e => {
  if (!['Ağ','Ağırlık'].includes(sekme) || !basilan || Math.hypot(e.clientX - basilan[0], e.clientY - basilan[1]) > 8) return;
  const k = tuval.getBoundingClientRect(), isin = new THREE.Raycaster();
  isin.setFromCamera(new THREE.Vector2((e.clientX - k.left) / k.width * 2 - 1, 1 - (e.clientY - k.top) / k.height * 2), kamera);
  const v = ag.sec(karakter, isin);
  if (v === null) return;
  if (sekme === 'Ağırlık') {
    if (ayar.boya.length >= 100) return bildir('En fazla 100 boya');
    if (boyaDurum.m) { ayar.boya.push({ v, k: boyaKemik, r: .15 + boyaDurum.cap*.012, m: boyaDurum.m/100, a: aynali }); kur(); }
    return;
  }
  secili = v; aktif = null; agGuncelle(); panel();
});
$('#dosya').onchange = async e => { try { yukle(JSON.parse(await e.target.files[0].text())); bildir('Dosya açıldı'); } catch { bildir('Geçersiz dosya'); } e.target.value = ''; };
function boyutla() { const c = cizici.domElement, w = c.clientWidth, h = c.clientHeight; cizici.setSize(w, h, false); kamera.aspect = w/h; kamera.updateProjectionMatrix(); }
new ResizeObserver(boyutla).observe($('#sahne'));
await dokuHazirla(ayar);
kur(); panel(); bildir('Hazır');
try { const a = +localStorage.getItem('panelAcikBoy'), y = localStorage.getItem('panelBoyu'); if (a) acikBoy = a; panelBoyu(y === null ? acikBoy : +y); } catch { panelBoyu(acikBoy); }
$('#yakin').onclick = () => { const b = new THREE.Vector3(); karakter.kemik('bas').getWorldPosition(b); b.y += .07; kontrol.target.copy(b); kamera.position.set(b.x+.25, b.y, b.z+.85); };
$('#uzak').onclick = () => { kontrol.target.set(0, .95, 0); kamera.position.set(0, 1.1, 4.2); };
const tutamakGuncelle = H.ikTutamak(sahne, cizici.domElement, kamera, kontrol, () => {}, () => pozUygula());
$('#bvh').onchange = async e => { try { const n = H.bvhAktar(karakter, await e.target.files[0].text()); H.durum.a = 'BVH dosyası'; H.durum.anim = true; H.durum.ik = false; H.sifirlaAnim(); panel(); bildir(n + ' kemik aktarıldı'); } catch (h) { bildir('BVH açılamadı: ' + h.message); } e.target.value = ''; };
// Esneme filmi: film sırasında panel kapanır, karakter tam görünür
let filmOncesi = 0;
const film = filmKur({ poz, durum: H.durum, uygula: pozUygula, kamera, kontrol, boy: () => karakter.boy,
  baslat: () => { filmOncesi = $('#panel').offsetHeight; panelBoyu(0); },
  bitir: () => { panelBoyu(filmOncesi || acikBoy); panel(); } });
const saat = new THREE.Clock();
cizici.setAnimationLoop(() => { const dt = Math.min(.1, saat.getDelta()); if (karakter && ayar.yas >= 1) H.kare(karakter, dt); if (karakter) film.kare(dt); if (karakter) iskeletGuncelle(karakter, H.durum); if (karakter) k31Guncelle(karakter); if (karakter) carpismaUygula(karakter); tutamakGuncelle(sekme === 'IK'); kontrol.update(); ag.olcekle(kamera); if (karakter) yuzUygula(karakter, mimik, performance.now()/1000); cizici.render(sahne, kamera); });

// Performans ölçümü (FPS düğmesi)
import { olcumKur } from './olcum.js?v=34';
olcumKur(cizici);
