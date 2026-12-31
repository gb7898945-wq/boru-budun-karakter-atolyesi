import { boyaUygula } from './boya.js?v=33';
import { ciltKur, ciltYas, ortmeEkle } from './cilt.js';
// Gerçek insan gövdesi: MakeHuman CC0 modeli (model.bin), 17 kemik, deri/göz/kaş/kirpik/saç
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

// Ölçü sürgüleri (MakeHuman CC0, bicim.bin): [ayar, etiket, hedef]; 50 = değişiklik yok
const OLCULER = [['oBoyun','Boyun çevresi','neck-circ'],['oOmuz','Omuz açıklığı','shoulder-dist'],['oOnGogus','Göğüs ön genişliği','frontchest-dist'],['oGogus','Göğüs çevresi','bust-circ'],['oGogusAlti','Göğüs altı (kaburga)','underbust-circ'],['oBel','Bel çevresi','waist-circ'],['oKalca','Kalça çevresi','hips-circ'],['oSirtBoyu','Sırt boyu (ense → bel)','napetowaist-dist'],['oBelKalca','Bel → kalça arası','waisttohip-dist'],['oPazu','Pazu çevresi','upperarm-circ'],['oBilek','El bileği','wrist-circ'],['oUyluk','Uyluk çevresi','thigh-circ'],['oDiz','Diz çevresi','knee-circ'],['oBaldir','Baldır çevresi','calf-circ'],['oAyakBilegi','Ayak bileği','ankle-circ']];

// Yüz biçim hedefleri (MakeHuman CC0, yuz.bin): [ayar, etiket, hedef, eksi ucu, artı ucu]; 50 = değişiklik yok
const YUZ = [['yAyYayi','Üst dudak yayı','mouth/mouth-cupidsbow','decr','incr'],['yUstDudakY','Üst dudak yüksekliği','mouth/mouth-upperlip-height','decr','incr'],['yAltDudakY','Alt dudak yüksekliği','mouth/mouth-lowerlip-height','decr','incr'],['yGozBoy','Göz boyutu','eyes/eye-scale','decr','incr'],['yGozAcik','Göz açıklığı','eyes/eye-height2','decr','incr'],['yGozAra','Gözler arası','eyes/eye-trans','in','out'],['yGozUc','Göz dış ucu (aşağı ↔ yukarı)','eyes/eye-corner2','down','up'],['yPinar','Göz pınarı kıvrımı','eyes/eye-epicanthus','out','in'],['yKapak','Göz kapağı kıvrımı','eyes/eye-eyefold','concave','convex'],['yKasAci','Kaş eğimi','eyebrows/eyebrows-angle','down','up'],['yKasYuk','Kaş yüksekliği','eyebrows/eyebrows-trans','down','up'],['yElmacik','Elmacık kemiği','cheek/cheek-bones','decr','incr'],['yYanak','Yanak dolgunluğu','cheek/cheek-volume','decr','incr'],['yKemer','Burun kemeri','nose/nose-hump','decr','incr'],['yBurunUc','Burun ucu (aşağı ↔ yukarı)','nose/nose-point','down','up'],['yBurunKanat','Burun kanadı genişliği','nose/nose-flaring','decr','incr'],['yBurunSirt','Burun sırtı genişliği','nose/nose-width1','decr','incr'],['yAgizGen','Ağız genişliği','mouth/mouth-scale-horiz','decr','incr'],['yUstDudak','Üst dudak dolgunluğu','mouth/mouth-upperlip-volume','decr','incr'],['yAltDudak','Alt dudak dolgunluğu','mouth/mouth-lowerlip-volume','decr','incr'],['yAgizKose','Ağız köşeleri (aşağı ↔ yukarı)','mouth/mouth-angles','down','up'],['yCeneBoy','Çene yüksekliği','chin/chin-height','decr','incr'],['yCeneOn','Çene çıkıklığı','chin/chin-prominent','decr','incr'],['yCeneKemik','Çene kemiği','chin/chin-bones','decr','incr'],['yAlin','Alın yüksekliği','forehead/forehead-scale-vert','decr','incr'],['yKulak','Kulak boyutu','ears/ear-scale','decr','incr']];

// Vücut oranı hedefleri (MakeHuman CC0); 50 = değişiklik yok
const ORANLAR = [['pV','V gövde (dar ↔ geniş omuz)','torso/torso-vshape'],['pGovdeD','Gövde derinliği','torso/torso-scale-depth'],['pKalcaD','Kalça derinliği','hip/hip-scale-depth'],['pBoyunB','Boyun boyu','measure/measure-neck-height'],['pPazuB','Üst kol boyu','measure/measure-upperarm-length'],['pOnKolB','Ön kol boyu','measure/measure-lowerarm-length'],['pUylukB','Uyluk boyu','measure/measure-upperleg-height'],['pBaldirB','Baldır boyu','measure/measure-lowerleg-height']];

// Bölgesel yağ (MakeHuman CC0); 50 = değişiklik yok
const YAGLAR = [['yagPazu','Üst kol yağı','upperarm'],['yagOnKol','Ön kol yağı','lowerarm'],['yagUyluk','Uyluk yağı','upperleg'],['yagBaldir','Baldır yağı','lowerleg']];

export const AYARLAR = {
  'Gövde': [['boy','Boy (cm)',150,205,175],['kilo','Dolgunluk',0,100,35],['kas','Kas',0,100,65],['yas','Yaş',1/12,75,28],['gogusB','Göğüs (kadın)',0,100,50],['koken','Köken (Avrupa → Asya)',0,100,35],['omuz','Omuz genişliği',80,125,100],['bel','Bel',75,135,100],['kalca','Kalça genişliği',80,125,100],['govde','Gövde uzunluğu',90,112,100]],
  'Baş': [['sac','Saç (0 yok · 1 kısa · 2 dağınık · 3 uzun)',0,3,2],['bas','Baş boyutu',85,118,100],['yuz','Yüz genişliği',85,115,100],['cene','Çene genişliği',60,130,100],['burun','Burun',50,170,100],['boyun','Boyun kalınlığı',75,135,100]],
  'Yüz': [...YUZ.map(([ad,etiket]) => [ad,etiket,0,100,50]), ['yAsim','Doğal asimetri (0 = simetrik)',0,100,0]],
  'Cilt': [['tenTon','Ten tonu (koyu ↔ açık)',0,100,50],['tenSicak','Ten sıcaklığı',0,100,50],['tenMat','Cilt parlaklığı ↔ matlığı',0,100,50]],
  'Yağ': YAGLAR.map(([ad,etiket]) => [ad,etiket,0,100,50]),
  'Kas': [['kTanim','Kas belirginliği',0,100,0],['kTum','Tüm kaslar',0,100,50],['kGogus','Göğüs kası',0,100,50],['kSirt','Sırt (kanat) kası',0,100,50],['kOmuz','Omuz kası',0,100,50],['kKol','Üst kol kası',0,100,50],['kOnKol','Ön kol kası',0,100,50],['kKarin','Karın sıkılığı',0,100,50],['kKalca','Kalça hacmi',0,100,50],['kUyluk','Uyluk kası',0,100,50],['kBaldir','Baldır kası',0,100,50]],
  'Biçim': [['oKarin','Karın çıkıklığı',0,100,50], ...OLCULER.map(([ad,etiket]) => [ad,etiket,0,100,50])],
  'Oran': [['pTip','Oran tipi (sıra dışı ↔ ideal)',0,100,50], ...ORANLAR.map(([ad,etiket]) => [ad,etiket,0,100,50]), ['kol','Kol uzunluğu',85,115,100],['kolk','Kol kalınlığı',75,135,100],['el','El boyutu',75,135,100],['bacak','Bacak uzunluğu',85,115,100],['bacakk','Bacak kalınlığı',75,135,100],['ayak','Ayak boyutu',75,135,100]]
};
export const varsayilan = () => ({ cinsiyet: 0, ayrinti: 0, siklik: 0, duzen: [], boya: [], ...Object.fromEntries(Object.values(AYARLAR).flat().map(a => [a[0], a[4]])) });
// Cinsiyet değişince, elle değiştirilmemiş ayarlar o cinsiyetin varsayılanına geçer (0 erkek, 1 kadın)
const CINS_VARSAYILAN = [{ boy:175, kilo:35, kas:65, sac:2 }, { boy:165, kilo:35, kas:40, sac:3 }];
export function cinsiyetSec(p, c) {
  for (const k in CINS_VARSAYILAN[c]) if (p[k] === CINS_VARSAYILAN[p.cinsiyet][k]) p[k] = CINS_VARSAYILAN[c][k];
  p.cinsiyet = c;
}

const al = async (ad, tur) => { const r = await fetch('./' + ad + '?v=33'); if (!r.ok) throw new Error(ad + ' bulunamadı'); return r[tur](); };
const [J, BIN] = await Promise.all([al('model/model.json','json'), al('model/model.bin','arrayBuffer')]);
const TUR = { float32: Float32Array, uint16: Uint16Array, int16: Int16Array };
const dizi = ([t,o,n]) => new TUR[t](BIN, o, n);
const TABAN = dizi(J.taban);
// Bölgesel kas şekilleri (MakeHuman, CC0)
const [K, KBIN] = await Promise.all([al('model/kas.json','json'), al('model/kas.bin','arrayBuffer')]);
// Ölçü (çevre/uzunluk) ve karın şekilleri (MakeHuman, CC0)
const [O, OBIN] = await Promise.all([al('model/bicim.json','json'), al('model/bicim.bin','arrayBuffer')]);
// Yüz şekilleri (MakeHuman, CC0)
const [Y, YBIN] = await Promise.all([al('model/yuz.json','json'), al('model/yuz.bin','arrayBuffer')]);
const EL = await al('model/el.json','json'); // parmak ağırlıkları (MakeHuman CC0)
// Performans için hazır düşük çokgenli ağlar (MakeHuman, CC0)
const [L, LBIN] = await Promise.all([al('model/lod.json','json'), al('model/lod.bin','arrayBuffer')]);
const lodDizi = ([t,o,n]) => new TUR[t](LBIN, o, n);

// Dokular yalnız gerektiğinde yüklenir, kullanılmayanlar bellekten atılır (telefon belleği için)
const DERI = [['deri1.jpg','deri2.jpg','deri3.jpg','deri4.jpg'], ['kadin1.jpg','kadin2.jpg','kadin3.jpg','kadin4.jpg']];
const deriAdi = p => DERI[p.yas < 16 ? 1 : p.cinsiyet][p.koken > 60 ? 3 : p.yas > 55 ? 2 : p.yas > 38 ? 1 : 0];
const sacAdi = p => p.sac >= 1 ? 'sac' + Math.round(p.sac) : null;
const dokuAdlari = p => [deriAdi(p), 'goz.png', 'kas.png', 'kirpik.png', ...(sacAdi(p) ? [sacAdi(p)+'.png'] : [])];
const hazir = new Map(), bekleyen = new Map();
const resimYukleyici = new THREE.ImageLoader();
// Deri dokuları KTX2: ekran kartı belleğinde sıkışık kalır. Dosya açılmazsa JPG kullanılır. Karşılaştırma: ?doku=eski
let ktx2 = null;
export function dokuKur(cizici) {
  if (new URLSearchParams(location.search).get('doku') === 'eski') return;
  ktx2 = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(cizici);
}
const resimYukle = ad => resimYukleyici.loadAsync('./doku/' + ad + '?v=11').then(resim => {
    // deri 2048 kalır (yüz yakından net olsun), diğerleri en çok 1024
    let kaynak = resim;
    if (!DERI.flat().includes(ad) && resim.width > 1024) {
      kaynak = document.createElement('canvas'); kaynak.width = kaynak.height = 1024;
      kaynak.getContext('2d').drawImage(resim, 0, 0, 1024, 1024);
    }
    const t = new THREE.Texture(kaynak); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
    return t;
  });
function dokuYukle(ad) {
  if (!bekleyen.has(ad)) {
    const is = ktx2 && DERI.flat().includes(ad)
      ? ktx2.loadAsync('./doku/' + ad.replace('.jpg', '.ktx2')).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }).catch(() => resimYukle(ad))
      : resimYukle(ad);
    bekleyen.set(ad, is.then(t => { hazir.set(ad, t); return t; }).finally(() => bekleyen.delete(ad)));
  }
  return bekleyen.get(ad);
}
export const dokuHazirMi = p => dokuAdlari(p).every(ad => hazir.has(ad));
export const dokuHazirla = p => Promise.all(dokuAdlari(p).map(ad => hazir.get(ad) ?? dokuYukle(ad)));
export const dokuSayisi = () => hazir.size;
function dokuTemizle(p) {
  const gerekli = new Set(dokuAdlari(p));
  for (const [ad, t] of hazir) if (!gerekli.has(ad)) { t.dispose(); hazir.delete(ad); }
}

// Deri + iç giysi (slip ve kadında göğüs bandı, temel ağın koordinatlarına göre boyanır, bedenle birlikte kayar)
const ten = new THREE.MeshStandardMaterial({ roughness: .62, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
// Gözenek dokusu: kodla üretilen küçük kabartma (dosya indirmez)
{
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0,0,256,256);
  for (let i=0, t=1; i<14000; i++) { t = (t*48271) % 2147483647; const u = t % 256; t = (t*48271) % 2147483647; const v = t % 256; x.fillStyle = i%3 ? 'rgba(40,40,40,.5)' : 'rgba(210,210,210,.4)'; x.fillRect(u, v, 2, 2); }
  ten.bumpMap = new THREE.CanvasTexture(c); ten.bumpMap.wrapS = ten.bumpMap.wrapT = THREE.RepeatWrapping; ten.bumpMap.repeat.set(9,9); ten.bumpScale = .6;
}
const ustGiysi = { value: 0 };
ten.onBeforeCompile = s => {
  s.uniforms.ustGiysi = ustGiysi;
  s.vertexShader = 'attribute vec3 temel; varying vec3 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = temel;');
  s.fragmentShader = 'uniform float ustGiysi; varying vec3 vT;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    float ax = abs(vT.x);
    // Alt parça: dar ve düşük bel; ortada kasığı kapatır, yanlarda ince bant
    bool giysi = vT.y < (vT.z < 0. ? 1.0 : .65) && vT.y > min(.25, -1.5 + 1.1*ax) && ax < 2.3;
    // Kadın: düz, dar göğüs bandı (kap ve askı yok)
    if (ustGiysi > .5 && ax < 1.75) giysi = giysi || (vT.y > 3.28 && vT.y < 3.94);
    // Açık, desensiz gri: biçim görünür, deri dokusu hatasıyla karışmaz
    if (giysi) diffuseColor.rgb = vec3(.36,.37,.39);`);
};
ciltKur(ten);
const kil = ek => new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide, ...ek });
const yumusak = { transparent: true, depthWrite: false, alphaTest: .03 };
const MALZEME = {
  goz: new THREE.MeshStandardMaterial({ roughness: .12, alphaTest: .5 }),
  kas: kil(yumusak), kirpik: kil(yumusak),
  sac1: kil({ alphaTest: .25, alphaToCoverage: true }), sac2: kil({ alphaTest: .25, alphaToCoverage: true }), sac3: kil({ alphaTest: .25, alphaToCoverage: true })
};
// Hazır dokuları malzemelere bağlar (dokuHazirla bittikten sonra çağrılır)
function dokuBagla(p) {
  const bagla = (m, ad) => { const t = ad ? hazir.get(ad) : null; if (m.map !== t) { m.map = t; m.needsUpdate = true; } };
  bagla(ten, deriAdi(p));
  for (const [ad, m] of Object.entries(MALZEME))
    bagla(m, !ad.startsWith('sac') || ad === sacAdi(p) ? ad + '.png' : null);
}

export const KOSE_SAYISI = TABAN.length / 3;

// Elle yapılan itme/çekmeler: {v: köşe, r: yarıçap, m: miktar, a: aynalı}. Ağ yapısı değişmez.
function duzenle(P, duzen) {
  if (!duzen.length) return;
  const govdeKose = new Set(dizi(J.govde.vi)), ix = dizi(J.govde.ix), vi = dizi(J.govde.vi);
  for (const d of duzen) {
    if (!d.m || !govdeKose.has(d.v)) continue;
    const merkezler = [d.v];
    if (d.a && Math.abs(TABAN[d.v*3]) > .03) { // karşı taraftaki eş köşe
      let en = d.v, uzak = Infinity;
      for (const v of govdeKose) {
        const u = Math.hypot(TABAN[v*3]+TABAN[d.v*3], TABAN[v*3+1]-TABAN[d.v*3+1], TABAN[v*3+2]-TABAN[d.v*3+2]);
        if (u < uzak) { uzak = u; en = v; }
      }
      merkezler.push(en);
    }
    for (const c of merkezler) {
      // itme yönü: merkez köşenin yüzey dikmesi
      const n = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3();
      for (let i=0;i<ix.length;i+=3) {
        const k = [vi[ix[i]], vi[ix[i+1]], vi[ix[i+2]]];
        if (!k.includes(c)) continue;
        p.fromArray(P,k[0]*3); q.fromArray(P,k[1]*3).sub(p); r.fromArray(P,k[2]*3).sub(p); n.add(q.cross(r));
      }
      n.normalize().multiplyScalar(d.m);
      for (const v of govdeKose) {
        const u = Math.hypot(TABAN[v*3]-TABAN[c*3], TABAN[v*3+1]-TABAN[c*3+1], TABAN[v*3+2]-TABAN[c*3+2]) / d.r;
        if (u >= 1) continue;
        const w = (1-u*u)**2; // yumuşak geçiş
        P[v*3] += n.x*w; P[v*3+1] += n.y*w; P[v*3+2] += n.z*w;
      }
    }
  }
}

// Sürgülere göre biçim hedeflerini uygular
function bicimle(p) {
  const P = new Float32Array(TABAN);
  const ekle = (ad, c) => {
    const [h, veri] = K[ad] ? [K[ad], KBIN] : O[ad] ? [O[ad], OBIN] : Y[ad] ? [Y[ad], YBIN] : [J.hedef[ad], BIN];
    if (!h || !(c > 0)) return;
    const oku = ([t,o,n]) => new TUR[t](veri, o, n);
    const i = oku(h[0]), d = oku(h[1]), k = h[2]*c;
    for (let n=0;n<i.length;n++) { const v=i[n]*3; P[v]+=d[n*3]*k; P[v+1]+=d[n*3+1]*k; P[v+2]+=d[n*3+2]*k; }
  };
  const uc = x => ({ min: Math.max(0,.5-x)*2, average: 1-Math.abs(x-.5)*2, max: Math.max(0,x-.5)*2 });
  const kasA = uc(p.kas/100), kiloA = uc(p.kilo < 35 ? p.kilo/70 : .5 + (p.kilo-35)/130);
  const asya = p.koken/100, yasli = THREE.MathUtils.clamp((p.yas-25)/50, 0, 1);
  const cins = p.cinsiyet ? 'female' : 'male', goz = uc(p.gogusB/100);
  // Yaş ağırlıkları: bebek (≤1) → çocuk (10) → genç (18+) → yaşlı
  const t = THREE.MathUtils.clamp, bebek = t((10-p.yas)/9, 0, 1), cocuk = p.yas < 10 ? 1-bebek : t((18-p.yas)/8, 0, 1), buyuk = 1-bebek-cocuk;
  for (const [y,w0] of [['baby',bebek],['child',cocuk]]) {
    ekle(`macrodetails/caucasian-${cins}-${y}`, (1-asya)*w0); ekle(`macrodetails/asian-${cins}-${y}`, asya*w0);
    for (const k in kiloA) ekle(`macrodetails/universal-${cins}-${y}-averagemuscle-${k}weight`, w0*kiloA[k]);
  }
  for (const [y,yw] of [['young',(1-yasli)*buyuk],['old',yasli*.8*buyuk]]) {
    ekle(`macrodetails/caucasian-${cins}-${y}`, (1-asya)*yw); ekle(`macrodetails/asian-${cins}-${y}`, asya*yw);
    for (const m in kasA) for (const k in kiloA) {
      const w = yw*kasA[m]*kiloA[k];
      ekle(`macrodetails/universal-${cins}-${y}-${m}muscle-${k}weight`, w);
      if (p.cinsiyet) for (const c of ['min','max']) ekle(`breast/female-${y}-${m}muscle-${k}weight-${c}cup-averagefirmness`, w*goz[c]);
    }
  }
  const lim = Object.fromEntries(Object.values(AYARLAR).flat().map(a => [a[0], a]));
  const s = ad => { const [,,min,max] = lim[ad]; return p[ad] >= 100 ? (p[ad]-100)/(max-100) : (p[ad]-100)/(100-min); };
  const iki = (ad, c) => ekle(ad + (c > 0 ? '-incr' : '-decr'), Math.abs(c));
  const uzuv = (ad, c) => { for (const y of ['l','r']) iki(`armslegs/${y}-${ad}`, c); };
  for (const e of ['horiz','vert','depth']) { iki('head/head-scale-'+e, s('bas')*.7); iki('nose/nose-scale-'+e, s('burun')*.8); }
  iki('head/head-scale-horiz', s('yuz')*.8); iki('chin/chin-width', s('cene'));
  iki('neck/neck-scale-horiz', s('boyun')); iki('neck/neck-scale-depth', s('boyun'));
  iki('torso/torso-scale-horiz', s('omuz')*.6); iki('torso/torso-vshape', s('omuz')*.6); iki('torso/torso-scale-vert', s('govde'));
  iki('stomach/stomach-tone', -s('bel')); iki('hip/hip-scale-horiz', s('kalca'));
  iki('armslegs/upperlegs-height', s('bacak')); iki('armslegs/lowerlegs-height', s('bacak'));
  for (const u of ['upperarm','lowerarm']) { uzuv(u+'-scale-vert', s('kol')); uzuv(u+'-scale-horiz', s('kolk')); uzuv(u+'-scale-depth', s('kolk')); }
  for (const u of ['upperleg','lowerleg']) { uzuv(u+'-scale-horiz', s('bacakk')); uzuv(u+'-scale-depth', s('bacakk')); }
  uzuv('hand-scale', s('el')); uzuv('foot-scale', s('ayak'));
  // Bölgesel kaslar: 50 = değişiklik yok
  const b = ad => (p[ad]-50)/50;
  const kb = ad => Math.max(-1, Math.min(1, b(ad) + b('kTum'))); // ana sürgü + tek kas
  iki('torso/torso-muscle-pectoral', kb('kGogus')); iki('torso/torso-muscle-dorsi', kb('kSirt'));
  iki('stomach/stomach-tone', kb('kKarin')); iki('buttocks/buttocks-volume', kb('kKalca'));
  for (const [u, ad] of [['upperarm-shoulder','kOmuz'],['upperarm','kKol'],['lowerarm','kOnKol'],['upperleg','kUyluk'],['lowerleg','kBaldir']]) uzuv(u+'-muscle', kb(ad));
  // Ölçüler ve karın
  iki('stomach/stomach-pregnant', b('oKarin'));
  for (const [ad,, hedef] of OLCULER) iki('measure/measure-' + hedef, b(ad));
  // Oranlar
  for (const [ad,, hedef] of ORANLAR) ekle(`oran/${hedef}-${b(ad) > 0 ? 'incr' : 'decr'}`, Math.abs(b(ad)));
  ekle(`oran/${p.cinsiyet ? 'female' : 'male'}-${b('pTip') > 0 ? 'ideal' : 'uncommon'}`, Math.abs(b('pTip')));
  // Bölgesel yağ ve kas belirginliği
  for (const [ad,, hedef] of YAGLAR) ekle(`yag/${hedef}-${b(ad) > 0 ? 'incr' : 'decr'}`, Math.abs(b(ad)));
  ekle(`yag/tanim-${p.cinsiyet ? 'female' : 'male'}`, p.kTanim/100 * .8);
  ekle('yuz/asimetri', p.yAsim/100);
  // Yüz
  for (const [ad,, hedef, eksi, arti] of YUZ) ekle(`yuz/${hedef}-${b(ad) > 0 ? arti : eksi}`, Math.abs(b(ad)));
  // Bel: gövde çevresinde yumuşak daraltma/genişletme (kollar dışarıda kalır)
  const bel = s('bel')*.18;
  for (let v=0; v<13380*3; v+=3) if (Math.abs(P[v]) < 2.3) { const w = Math.exp(-(((P[v+1]-2.1)/1.2)**2)); P[v]*=1+bel*w; P[v+2]*=1+bel*w; }
  duzenle(P, p.duzen);
  return P;
}

// Bir ağı (saç, göz, düşük çokgenli gövde) temel gövdenin köşelerine oturtur
function otur(P, q, oku) {
  const r = oku(q.refs), w = oku(q.w), off = oku(q.off), vi = oku(q.vi);
  const sk = q.olcek.map(([v1,v2,payda],e) => Math.abs(P[v1*3+e]-P[v2*3+e])/payda);
  const k = new Float32Array(vi.length*3);
  vi.forEach((v,i) => { for (let e=0;e<3;e++) k[i*3+e] = P[r[v*3]*3+e]*w[v*3] + P[r[v*3+1]*3+e]*w[v*3+1] + P[r[v*3+2]*3+e]*w[v*3+2] + sk[e]*off[v*3+e]; });
  return k;
}
// Aynı konum köşesini paylaşan çizim köşelerine ortak normal (UV dikişinde iz olmaz)
function ortakNormal(konum, ix, vi) {
  const N = new Float32Array(konum.length), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i=0;i<ix.length;i+=3) {
    a.fromArray(konum,ix[i]*3); b.fromArray(konum,ix[i+1]*3).sub(a); c.fromArray(konum,ix[i+2]*3).sub(a); b.cross(c);
    for (let e=0;e<3;e++) { const v = vi[ix[i+e]]*3; N[v]+=b.x; N[v+1]+=b.y; N[v+2]+=b.z; }
  }
  const s = new Float32Array(konum.length);
  vi.forEach((v,i) => a.fromArray(N,v*3).normalize().toArray(s,i*3));
  return s;
}

// Yaklaşık boy eğrisi (yaş, erkek yetişkin 176 cm'ye göre)
const BOY_EGRI = [[1/12,54],[2/12,58],[3/12,61],[4/12,63.5],[6/12,67],[9/12,72],[1,76],[1.5,82],[2,88],[4,103],[7,122],[10,138],[14,163],[18,176]];
export const COCUK_YASI = 18;
// Çocukta yetişkin beden ayarları (kas, ölçü, oran, nokta düzenleme) uygulanmaz
function cocukAyari(p) {
  let i = 1; while (BOY_EGRI[i][0] < p.yas) i++;
  const [a,x] = BOY_EGRI[i-1], [b,y] = BOY_EGRI[i], h = x + (y-x)*Math.max(0, p.yas-a)/(b-a), v = varsayilan();
  return { ...v, cinsiyet: p.cinsiyet, ayrinti: p.ayrinti, siklik: p.siklik, tenTon: p.tenTon, tenSicak: p.tenSicak, tenMat: p.tenMat, yas: p.yas, koken: p.koken, kilo: p.kilo, kas: 50, sac: p.yas < .5 ? 0 : p.sac, boy: p.boy*h/176,
    // çocukta da düzenlenebilenler: baş, gövde, kol, bacak, el, ayak, yüz
    ...Object.fromEntries(['yuz','govde','kol','bacak','el','ayak','yAsim', ...YUZ.map(a => a[0])].map(k => [k, p[k]])),
    bas: Math.min(118, p.bas + Math.max(0, 1-p.yas)*12) }; // küçük bebekte baş bedene göre büyük
}

export function karakterOlustur(ayar) {
  const p = ayar.yas < COCUK_YASI ? cocukAyari(ayar) : ayar;
  const P = bicimle(p), G = J.govde;
  const gvi = dizi(G.vi), gix = dizi(G.ix);
  let alt = Infinity, ust = -Infinity;
  for (const v of gvi) { alt = Math.min(alt, P[v*3+1]); ust = Math.max(ust, P[v*3+1]); }
  const olcek = p.boy/100/(ust-alt);
  const nokta = (x,y,z) => new THREE.Vector3(x*olcek, (y-alt)*olcek, z*olcek);
  const eklem = ad => { const L = J.eklem[ad], t=[0,0,0]; for (const v of L) for (let e=0;e<3;e++) t[e]+=P[v*3+e]/L.length; return nokta(...t); };

  const grup = new THREE.Group(), kemikler = [], idx = {}, dunya = {};
  for (const ad of J.kemikler) {
    const yan = ad.slice(-3), kok = ad.slice(0,-3);
    const ana = { bel:'kalca', gogus:'bel', boyun:'gogus', bas:'boyun' }[ad]
      ?? { ustKol:'gogus', onKol:'ustKol'+yan, el:'onKol'+yan, uyluk:'kalca', baldir:'uyluk'+yan, ayak:'baldir'+yan }[kok];
    const b = new THREE.Bone(); b.name = ad; dunya[ad] = eklem(ad); b.position.copy(dunya[ad]);
    if (ana) { b.position.sub(dunya[ana]); kemikler[idx[ana]].add(b); }
    idx[ad] = kemikler.length; kemikler.push(b);
  }
  { // göz kemikleri: her göz küresinin ortasında
    const k = otur(P, J.parca.goz, dizi);
    for (const [ad, yan] of [['gozSol',1], ['gozSag',-1]]) {
      const o = [0,0,0]; let n = 0;
      for (let i=0;i<k.length;i+=3) if (k[i]*yan > 0) { o[0]+=k[i]; o[1]+=k[i+1]; o[2]+=k[i+2]; n++; }
      const b = new THREE.Bone(); b.name = ad; dunya[ad] = nokta(o[0]/n, o[1]/n, o[2]/n); b.position.copy(dunya[ad]).sub(dunya.bas);
      kemikler[idx.bas].add(b); idx[ad] = kemikler.length; kemikler.push(b);
    }
  }
  { // parmak kemikleri: eklem yeri, o boğumun bileğe en yakın köşelerinin ortası
    for (const t of ['Sol','Sag']) {
      const bilek = eklem('el'+t), kok = {};
      for (let f=1;f<=5;f++) for (let k=1;k<=3;k++) {
        const ad = `elP${f}${k}${t}`, V = EL[ad].map(([v]) => nokta(P[v*3],P[v*3+1],P[v*3+2])).sort((a,b) => a.distanceTo(bilek) - b.distanceTo(bilek)).slice(0, Math.ceil(EL[ad].length*.25));
        dunya[ad] = V.reduce((a,b) => a.add(b), new THREE.Vector3()).divideScalar(V.length);
        const b = new THREE.Bone(), ana = k === 1 ? 'el'+t : `elP${f}${k-1}${t}`; b.name = ad; b.position.copy(dunya[ad]).sub(dunya[ana]);
        kemikler[idx[ana]].add(b); idx[ad] = kemikler.length; kemikler.push(b); if (k === 1) kok[f] = dunya[ad];
      }
      const avucN = kok[2].clone().sub(kok[5]).cross(dunya[`elP31${t}`].clone().sub(bilek)).normalize(); if (avucN.y > 0) avucN.negate();
      for (let f=1;f<=5;f++) { const yon = dunya[`elP${f}3${t}`].clone().sub(dunya[`elP${f}1${t}`]).normalize(), eksen = yon.cross(avucN).normalize(); for (let k=1;k<=3;k++) kemikler[idx[`elP${f}${k}${t}`]].userData.eksen = eksen; }
    }
  }
  grup.add(kemikler[0]); grup.updateMatrixWorld(true);
  const iskelet = new THREE.Skeleton(kemikler);

  const ekle = (ad, veri, konum, malzeme, normal, oku = dizi) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(konum,3));
    g.setAttribute('uv', new THREE.BufferAttribute(oku(veri.uv),2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(oku(veri.si),4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(oku(veri.sw),4));
    g.setIndex(new THREE.BufferAttribute(oku(veri.ix).slice(),1));
    if (normal) g.setAttribute('normal', new THREE.BufferAttribute(normal,3)); else g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, malzeme); m.name = ad; m.frustumCulled = false;
    grup.add(m); m.bind(iskelet, m.matrixWorld); return m;
  };

  // Gövde
  dokuBagla(p); dokuTemizle(p);
  // Cilt malzemesi: yalnız tene uygulanır; kıyafet ve manken malzemeleri ayrıdır
  const ton = 1 + (p.tenTon-50)/125, sicak = (p.tenSicak-50)/400;
  ten.color.setRGB(ton*(1+sicak), ton, ton*(1-sicak));
  ten.roughness = .62 + (p.tenMat-50)/140;
  ustGiysi.value = p.cinsiyet;
  ciltYas(p.yas);
  const lod = p.ayrinti ? L[p.ayrinti === 2 ? 'cokDusuk' : p.cinsiyet ? 'kadinDusuk' : 'erkekDusuk'] : null;
  let koseler = null, kenar = null;
  if (lod) {
    const ham = otur(P, lod, lodDizi), konum = new Float32Array(ham.length);
    for (let i=0;i<ham.length;i+=3) nokta(ham[i],ham[i+1],ham[i+2]).toArray(konum,i);
    const normal = ortakNormal(konum, lodDizi(lod.ix), lodDizi(lod.vi));
    ekle('govde', lod, konum, ten, normal, lodDizi).geometry.setAttribute('temel', new THREE.BufferAttribute(otur(TABAN, lod, lodDizi),3));
    ortmeEkle(grup.getObjectByName('govde').geometry, lodDizi(lod.vi));
    kenar = lodDizi(lod.kenar);
  } else {
    const N = new Float32Array(P.length), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i=0;i<gix.length;i+=3) {
      const k = [gvi[gix[i]]*3, gvi[gix[i+1]]*3, gvi[gix[i+2]]*3];
      a.fromArray(P,k[0]); b.fromArray(P,k[1]).sub(a); c.fromArray(P,k[2]).sub(a); b.cross(c);
      for (const v of k) { N[v]+=b.x; N[v+1]+=b.y; N[v+2]+=b.z; }
    }
    const konum = new Float32Array(gvi.length*3), normal = new Float32Array(gvi.length*3), temel = new Float32Array(gvi.length*3);
    gvi.forEach((v,i) => {
      nokta(P[v*3],P[v*3+1],P[v*3+2]).toArray(konum,i*3);
      a.fromArray(N,v*3).normalize().toArray(normal,i*3);
      temel.set(TABAN.subarray(v*3,v*3+3), i*3);
    });
    ekle('govde', G, konum, ten, normal).geometry.setAttribute('temel', new THREE.BufferAttribute(temel,3));
    ortmeEkle(grup.getObjectByName('govde').geometry, gvi);
    koseler = gvi;
  }

  const govdeAg = grup.getObjectByName('govde');
  if (!lod) { // parmak ağırlıkları yalnız tam ağda
    const yeri = new Map(Array.from(gvi, v => [v, []])); gvi.forEach((v,i) => yeri.get(v).push(i));
    const ekler = new Map(); for (const [ad, L2] of Object.entries(EL)) for (const [v,w] of L2) if (yeri.has(v)) (ekler.get(v) ?? ekler.set(v, []).get(v)).push([idx[ad], w]);
    const g = govdeAg.geometry, si = new Uint16Array(g.attributes.skinIndex.array), sw = Float32Array.from({length: si.length}, (_,n) => g.attributes.skinWeight.getComponent(Math.floor(n/4), n%4));
    for (const [v, E2] of ekler) for (const i of yeri.get(v)) {
      const top = Math.min(1, E2.reduce((a,b) => a+b[1], 0)), t = [];
      for (let j=0;j<4;j++) t.push([si[i*4+j], sw[i*4+j]*(1-top)]);
      const en = [...t, ...E2].sort((a,b) => b[1]-a[1]).slice(0,4), s2 = en.reduce((a,b) => a+b[1], 0) || 1;
      for (let j=0;j<4;j++) { si[i*4+j] = en[j][0]; sw[i*4+j] = en[j][1]/s2; }
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si,4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw,4));
    boyaUygula(govdeAg, gvi, P, idx, p.boya);
  } else {
    const g = govdeAg.geometry; g.setAttribute('skinIndex', g.attributes.skinIndex.clone()); g.setAttribute('skinWeight', g.attributes.skinWeight.clone());
  }

  // Göz, kaş, kirpik, saç: gövde köşelerine oturtulur
  for (const ad of ['goz','kas','kirpik', ...(p.sac >= 1 ? ['sac'+Math.round(p.sac)] : [])]) {
    const q = J.parca[ad], k = otur(P, q, dizi);
    for (let i=0;i<k.length;i+=3) nokta(k[i],k[i+1],k[i+2]).toArray(k,i);
    ekle(ad, q, k, MALZEME[ad]);
  }

  { // gözleri kendi kemiklerine bağla
    const goz = grup.getObjectByName('goz').geometry, n = goz.attributes.position.count, si = new Uint16Array(n*4), sw = new Float32Array(n*4);
    for (let i=0;i<n;i++) { si[i*4] = idx[goz.attributes.position.getX(i) > 0 ? 'gozSol' : 'gozSag']; sw[i*4] = 1; }
    goz.setAttribute('skinIndex', new THREE.BufferAttribute(si,4)); goz.setAttribute('skinWeight', new THREE.BufferAttribute(sw,4));
  }

  // İfade hedefleri: geçici öznitelik olarak eklenir (sıklaştırma ile birlikte bölünür). En yüksek yoğunlukta bellek için atlanır.
  if (ayar.yuzMorf && p.siklik < 2) {
    const ags = [['govde', lod ?? null], ...['goz','kas','kirpik'].map(a => [a, J.parca[a]])];
    for (const anahtar in Y) {
      if (!anahtar.startsWith('mimik/')) continue;
      const D = new Float32Array(TABAN.length), [ix, val, k] = Y[anahtar], i = new Uint16Array(YBIN, ix[1], ix[2]), d = new Int16Array(YBIN, val[1], val[2]);
      for (let n=0;n<i.length;n++) for (let e=0;e<3;e++) D[i[n]*3+e] = d[n*3+e]*k*olcek;
      for (const [ad, q] of ags) {
        let f;
        if (!q) { f = new Float32Array(gvi.length*3); gvi.forEach((v,n) => f.set(D.subarray(v*3,v*3+3), n*3)); }
        else {
          const oku = q === lod ? lodDizi : dizi, r = oku(q.refs), w = oku(q.w), vi = oku(q.vi); f = new Float32Array(vi.length*3);
          vi.forEach((v,n) => { for (let e=0;e<3;e++) f[n*3+e] = D[r[v*3]*3+e]*w[v*3] + D[r[v*3+1]*3+e]*w[v*3+1] + D[r[v*3+2]*3+e]*w[v*3+2]; });
        }
        const g = grup.getObjectByName(ad).geometry;
        if (f.some(x => Math.abs(x) > 1e-5)) g.setAttribute('yz_'+anahtar.slice(6), new THREE.BufferAttribute(f,3));
      }
    }
  }

  const ayakY = dunya.ayakSol.y;
  // Ekipman için avuç ve ön kol ortası (kemiğe göre)
  const fark = (x,y,o) => eklem(y).sub(dunya[x]).multiplyScalar(o);
  const avuc = fark('elSag','elSag',0).add(dunya.elSag.clone().sub(dunya.onKolSag).normalize().multiplyScalar(.075));
  const onKol = fark('onKolSol','elSol',.55);
  // Donanımın oturacağı ölçüler (miğfer: baş, kemer: bel)
  const s = p.boy/175, tepe = p.boy/100, V = [...new Set(gvi)].map(v => nokta(P[v*3],P[v*3+1],P[v*3+2]));
  const basY = tepe - .058*s, B = V.filter(v => v.y > basY - .006 && Math.abs(v.x) < .14);
  const uc = (e, f) => f(...B.map(v => v[e]));
  const bas = { y: basY, tepe, rx: (uc('x',Math.max)-uc('x',Math.min))/2, rz: (uc('z',Math.max)-uc('z',Math.min))/2, z: (uc('z',Math.max)+uc('z',Math.min))/2 };
  const belY = eklem('bel').y - .02*s, W = V.filter(v => Math.abs(v.y-belY) < .025 && Math.abs(v.x) < (ayar.yas < COCUK_YASI ? .095*p.boy/100 : 2.3*olcek));
  const belZ = (Math.max(...W.map(v => v.z)) + Math.min(...W.map(v => v.z)))/2;
  const yari = new Array(48).fill(0);
  for (const v of W) { const i = (Math.round(Math.atan2(v.x, v.z-belZ)/(Math.PI*2)*48)+48)%48; yari[i] = Math.max(yari[i], Math.hypot(v.x, v.z-belZ)); }
  const dolu = yari.map((u,i) => { for (let k=0;k<24;k++) { const a = Math.max(yari[(i+k)%48], yari[(i-k+48)%48]); if (a) return Math.max(u,a); } return .15; });
  return { ayakY, boy: p.boy/100, cocuk: ayar.yas < COCUK_YASI, bebek: ayar.yas < 1, olcu: { s, bas, bel: { y: belY, z: belZ, yari: dolu } }, grup, kemik: ad => kemikler[idx[ad]], iskelet,
    oturt: (q, oku) => { const k = otur(P, q, oku); for (let i=0;i<k.length;i+=3) nokta(k[i],k[i+1],k[i+2]).toArray(k,i); return k; },
    govdeKaynak: lod ? { vi: lodDizi(lod.vi), refs: lodDizi(lod.refs), w: lodDizi(lod.w) } : { vi: gvi }, avuc, onKol, koseler, kenar };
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
