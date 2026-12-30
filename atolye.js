import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { AYARLAR, varsayilan, karakterOlustur, denetle } from './govde.js?v=1';

const $ = s => document.querySelector(s), KAYIT = 'boru-budun-karakter';
const cizici = new THREE.WebGLRenderer({ canvas: $('#sahne'), antialias: true });
cizici.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const sahne = new THREE.Scene(); sahne.background = new THREE.Color(0x1b1d22);
const kamera = new THREE.PerspectiveCamera(35, 1, .05, 50); kamera.position.set(0, 1.1, 4.2);
const kontrol = new OrbitControls(kamera, cizici.domElement);
kontrol.target.set(0, .95, 0); kontrol.minDistance = .4; kontrol.maxDistance = 7;
sahne.add(new THREE.HemisphereLight(0xffffff, 0x445066, 2));
const gunes = new THREE.DirectionalLight(0xffffff, 1.6); gunes.position.set(2,3,4); sahne.add(gunes);
sahne.add(new THREE.GridHelper(4, 16, 0x555a66, 0x333740));
const ten = new THREE.MeshStandardMaterial({ color: 0xc68e6e, roughness: .75 });

const POZLAR = [['kolKaldir','Kolu kaldır',-20,90,0],['dirsek','Dirsek bük',0,135,0],['diz','Diz bük',0,120,0],['kalcaB','Bacağı öne al',-30,90,0],['basC','Baş çevir',-60,60,0],['belE','Belden eğil',-20,45,0]];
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
function ekipmanEkle() {
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .6, roughness: .35 });
  const parca = (kem, geo, x,y,z) => { const m = new THREE.Mesh(geo, metal); m.position.set(x,y,z); karakter.kemik(kem).add(m); return m; };
  if (ekipman.kilic) { // kılıç sağ ele sabitlenir (parmak kavraması yok)
    parca('elSag', new THREE.BoxGeometry(.035,.04,.75), -.03,-.07,.43);
    parca('elSag', new THREE.BoxGeometry(.16,.03,.03), -.03,-.07,.055);
    parca('elSag', new THREE.BoxGeometry(.028,.028,.14), -.03,-.07,-.01);
  }
  if (ekipman.kalkan) parca('onKolSol', new THREE.CylinderGeometry(.24,.24,.03,28), .11,-.14,0).rotation.z = Math.PI/2 + .41;
}
function kur() {
  if (karakter) {
    sahne.remove(karakter.grup);
    karakter.grup.traverse(m => m.geometry?.dispose());
    karakter.iskelet.dispose();
  }
  karakter = karakterOlustur(ayar, ten);
  ekipmanEkle(); pozUygula(); sahne.add(karakter.grup);
}
const yenile = () => { if (!bekliyor) { bekliyor = true; requestAnimationFrame(() => { bekliyor = false; kur(); }); } };
const bildir = m => { $('#durum').textContent = m; };

function indir(veri, ad, tur) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([veri], { type: tur })); a.download = ad; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function yukle(v) {
  const temel = varsayilan();
  for (const [ad,,min,max] of Object.values(AYARLAR).flat()) {
    const n = Number(v?.ayar?.[ad]);
    if (Number.isFinite(n)) temel[ad] = Math.min(max, Math.max(min, n));
  }
  ayar = temel; ekipman = { kilic: !!v?.ekipman?.kilic, kalkan: !!v?.ekipman?.kalkan };
  kur(); panel();
}
const paket = () => JSON.stringify({ surum: 1, ayar, ekipman }, null, 1);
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
  if (AYARLAR[sekme]) AYARLAR[sekme].forEach(a => surgu(a, ayar, yenile));
  else if (sekme === 'Poz') {
    POZLAR.forEach(a => surgu(a, poz, pozUygula));
    dugme('Kılıç aç/kapat', () => { ekipman.kilic = !ekipman.kilic; kur(); });
    dugme('Kalkan aç/kapat', () => { ekipman.kalkan = !ekipman.kalkan; kur(); });
  } else {
    dugme('Telefona kaydet', () => { try { localStorage.setItem(KAYIT, paket()); bildir('Kaydedildi'); } catch { bildir('Kaydedilemedi'); } });
    dugme('Kaydı yükle', () => { try { const v = localStorage.getItem(KAYIT); if (v) { yukle(JSON.parse(v)); bildir('Yüklendi'); } else bildir('Kayıt yok'); } catch { bildir('Kayıt okunamadı'); } });
    dugme('JSON indir', () => indir(paket(), 'karakter.json', 'application/json'));
    dugme('JSON aç', () => $('#dosya').click());
    dugme('GLB indir', () => new GLTFExporter().parse(karakter.grup, v => indir(v, 'karakter.glb', 'model/gltf-binary'), () => bildir('GLB hatası'), { binary: true }));
    dugme('Kalite denetimi', () => { const r = denetle(karakter.grup); bildir((r.hata.length ? r.hata.join(', ') : 'Veri hatası yok') + ` · ${r.kose} köşe · ${r.ucgen} üçgen`); });
    dugme('Sıfırla', () => yukle({}));
  }
}
$('#dosya').onchange = async e => { try { yukle(JSON.parse(await e.target.files[0].text())); bildir('Dosya açıldı'); } catch { bildir('Geçersiz dosya'); } e.target.value = ''; };
for (const ad of ['Gövde','Baş','Uzuv','Poz','Dosya']) { const b = document.createElement('button'); b.textContent = ad; b.onclick = () => { sekme = ad; panel(); }; $('#sekmeler').append(b); }
function boyutla() { const c = cizici.domElement, w = c.clientWidth, h = c.clientHeight; cizici.setSize(w, h, false); kamera.aspect = w/h; kamera.updateProjectionMatrix(); }
new ResizeObserver(boyutla).observe($('#sahne'));
kur(); panel(); bildir('Hazır');
cizici.setAnimationLoop(() => { kontrol.update(); cizici.render(sahne, kamera); });
