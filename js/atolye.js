import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AYARLAR, varsayilan, cinsiyetSec, karakterOlustur, denetle } from './govde.js?v=8';
import { ekipmanEkle } from './ekipman.js?v=8';
import { coz, kaydet, kayitOku, jsonIndir, glbIndir } from './dosya.js?v=8';

const $ = s => document.querySelector(s);
const cizici = new THREE.WebGLRenderer({ canvas: $('#sahne'), antialias: true });
cizici.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const sahne = new THREE.Scene(); sahne.background = new THREE.Color(0x1b1d22);
const kamera = new THREE.PerspectiveCamera(35, 1, .05, 50); kamera.position.set(0, 1.1, 4.2);
const kontrol = new OrbitControls(kamera, cizici.domElement);
kontrol.target.set(0, .95, 0); kontrol.minDistance = .4; kontrol.maxDistance = 7;
sahne.add(new THREE.HemisphereLight(0xfff4e6, 0x4a4038, 1.5));
const gunes = new THREE.DirectionalLight(0xffffff, 2); gunes.position.set(1.5,2.5,3); sahne.add(gunes);
const arka = new THREE.DirectionalLight(0xbfd0ff, 1.2); arka.position.set(-3,2,-3); sahne.add(arka);
sahne.add(new THREE.GridHelper(4, 16, 0x555a66, 0x333740));

const POZLAR = [['kolKaldir','Kolu kaldır',-40,130,0],['dirsek','Dirsek bük',0,135,0],['diz','Diz bük',0,120,0],['kalcaB','Bacağı öne al',-30,90,0],['basC','Baş çevir',-60,60,0],['belE','Belden eğil',-20,45,0]];
let ayar = varsayilan(), poz = Object.fromEntries(POZLAR.map(a => [a[0], a[4]]));
let ekipman = { kilic: false, kalkan: false }, karakter, sekme = 'Gövde', bekliyor = false;

function pozUygula() {
  const r = k => THREE.MathUtils.degToRad(poz[k]), K = karakter.kemik;
  for (const [s,y] of [['Sol',1],['Sag',-1]]) {
    K('ustKol'+s).rotation.z = y*r('kolKaldir');
    K('onKol'+s).rotation.x = -r('dirsek');
    K('baldir'+s).rotation.x = r('diz');
    K('uyluk'+s).rotation.x = -r('kalcaB');
  }
  K('bas').rotation.y = r('basC'); K('bel').rotation.x = r('belE');
}
function kur() {
  if (karakter) {
    sahne.remove(karakter.grup);
    karakter.grup.traverse(m => m.geometry?.dispose());
    karakter.iskelet.dispose();
  }
  karakter = karakterOlustur(ayar);
  ekipmanEkle(karakter, ekipman); pozUygula(); sahne.add(karakter.grup);
}
const yenile = () => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(() => { bekliyor = false; kur(); }); } };
const bildir = m => { $('#durum').textContent = m; };

function yukle(v) {
  ({ ayar, ekipman } = coz(v));
  kur(); panel();
}
const dugme = (yazi, is) => { const b = document.createElement('button'); b.textContent = yazi; b.onclick = is; $('#panel').append(b); };
function surgu([ad,etiket,min,max], hedef, degisti) {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('b');
  i.type = 'range'; i.min = min; i.max = max; i.value = s.textContent = hedef[ad];
  i.oninput = () => { hedef[ad] = +i.value; s.textContent = i.value; degisti(); };
  l.append(etiket, s, i); $('#panel').append(l);
}
function panel() {
  $('#panel').innerHTML = '';
  for (const b of $('#sekmeler').children) b.classList.toggle('secili', b.textContent === sekme);
  if (sekme === 'Gövde') ['Erkek','Kadın'].forEach((ad, c) => {
    dugme(ad, () => { cinsiyetSec(ayar, c); kur(); panel(); });
    $('#panel').lastChild.classList.toggle('secili', ayar.cinsiyet === c);
  });
  if (AYARLAR[sekme]) AYARLAR[sekme].filter(a => a[0] !== 'gogusB' || ayar.cinsiyet).forEach(a => surgu(a, ayar, yenile));
  else if (sekme === 'Poz') {
    POZLAR.forEach(a => surgu(a, poz, pozUygula));
    dugme('Kılıç aç/kapat', () => { ekipman.kilic = !ekipman.kilic; kur(); });
    dugme('Kalkan aç/kapat', () => { ekipman.kalkan = !ekipman.kalkan; kur(); });
  } else {
    dugme('Telefona kaydet', () => { try { kaydet(ayar, ekipman); bildir('Kaydedildi'); } catch { bildir('Kaydedilemedi'); } });
    dugme('Kaydı yükle', () => { try { const v = kayitOku(); if (v) { yukle(v); bildir('Yüklendi'); } else bildir('Kayıt yok'); } catch { bildir('Kayıt okunamadı'); } });
    dugme('JSON indir', () => jsonIndir(ayar, ekipman));
    dugme('JSON aç', () => $('#dosya').click());
    dugme('GLB indir', () => glbIndir(karakter.grup, () => bildir('GLB hatası')));
    dugme('Kalite denetimi', () => { const r = denetle(karakter.grup); bildir((r.hata.length ? r.hata.join(', ') : 'Veri hatası yok') + ` · ${r.kose} köşe · ${r.ucgen} üçgen`); });
    dugme('Sıfırla', () => yukle({}));
  }
}
$('#dosya').onchange = async e => { try { yukle(JSON.parse(await e.target.files[0].text())); bildir('Dosya açıldı'); } catch { bildir('Geçersiz dosya'); } e.target.value = ''; };
for (const ad of ['Gövde','Baş','Uzuv','Poz','Dosya']) { const b = document.createElement('button'); b.textContent = ad; b.onclick = () => { sekme = ad; panel(); }; $('#sekmeler').append(b); }
function boyutla() { const c = cizici.domElement, w = c.clientWidth, h = c.clientHeight; cizici.setSize(w, h, false); kamera.aspect = w/h; kamera.updateProjectionMatrix(); }
new ResizeObserver(boyutla).observe($('#sahne'));
kur(); panel(); bildir('Hazır');
$('#yakin').onclick = () => { const b = new THREE.Vector3(); karakter.kemik('bas').getWorldPosition(b); b.y += .07; kontrol.target.copy(b); kamera.position.set(b.x+.25, b.y, b.z+.85); };
$('#uzak').onclick = () => { kontrol.target.set(0, .95, 0); kamera.position.set(0, 1.1, 4.2); };
cizici.setAnimationLoop(() => { kontrol.update(); cizici.render(sahne, kamera); });
