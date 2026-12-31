// Modüler gerçek model giysiler (MakeHuman CC0; ara3d-data 1.4.0 paketinden dönüştürüldü).
// Parçalar ortak iskelete bağlanır, beden sürgülerini izler; altta kalan ten üçgenleri gizlenir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TUR = { float32: Float32Array, uint16: Uint16Array, uint32: Uint32Array };
const al = async (yol, tur) => { const y = await fetch('./' + yol); if (!y.ok) throw new Error('dosya yüklenemedi: ' + yol); return y[tur](); };
const [J, BIN] = await Promise.all([al('model/giysi.json','json'), al('model/giysi.bin','arrayBuffer')]);
const oku = ([t,o,n]) => new TUR[t](BIN, o, n);

const TANIM = {
  tunik: { map: 'giysi_tunik', roughness: .95 },
  kaftan: { map: 'giysi_kaftan', normal: 'giysi_kaftan_n', roughness: .92 },
  ayakkabi: { map: 'giysi_ayakkabi', normal: 'giysi_ayakkabi_n', roughness: .65 }
};
// Doku atlası: tüm giysiler 2x2 düzende tek dokuda ve tek malzemede. Dördüncü göz boş.
// Yeni giysi TANIM'a eklenir; dörtten fazlası için KENAR büyütülür.
const KENAR = 2, GOZ = 1024;
let atlas = null;
function atlasKur() {
  const tuval = (boy, dolgu) => { const c = document.createElement('canvas'); c.width = c.height = boy; const x = c.getContext('2d'); x.fillStyle = dolgu; x.fillRect(0,0,boy,boy); return x; };
  const renk = tuval(KENAR*GOZ, '#ffffff'), normal = tuval(KENAR*GOZ, '#8080ff'), puruz = tuval(KENAR*32, '#ffffff');
  const doku = x => { const t = new THREE.CanvasTexture(x.canvas); t.anisotropy = 4; return t; };
  const map = doku(renk), normalMap = doku(normal), roughnessMap = doku(puruz);
  map.colorSpace = THREE.SRGBColorSpace;
  const ciz = (x, t, ad, sira) => new THREE.ImageLoader().load('./doku/' + ad + '.jpg', r => { x.drawImage(r, sira%KENAR*GOZ, Math.floor(sira/KENAR)*GOZ, GOZ, GOZ); t.needsUpdate = true; });
  Object.values(TANIM).forEach((q, i) => {
    ciz(renk, map, q.map, i); if (q.normal) ciz(normal, normalMap, q.normal, i);
    const g = Math.round(q.roughness*255); puruz.fillStyle = `rgb(${g},${g},${g})`; puruz.fillRect(i%KENAR*32, Math.floor(i/KENAR)*32, 32, 32);
  });
  return new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, vertexColors: true, side: THREE.DoubleSide });
}
const RENKLER = [0x8c3b2a, 0x35506b, 0x6e5a34, 0x4d5a38];

export function modelGiydir(karakter, secilen) {
  const adlar = ['tunik','kaftan','ayakkabi'].filter(a => secilen[a]);
  if (!adlar.length) return;
  const govde = karakter.grup.getObjectByName('govde'), gizli = new Set();
  karakter.grup.updateMatrixWorld(true);
  const parcalar = [];
  for (const ad of adlar) {
    const q = J[ad], konum = karakter.oturt(q, oku), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(konum,3));
    g.setAttribute('uv', new THREE.BufferAttribute(oku(q.uv),2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(oku(q.si).slice(),4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(oku(q.sw).slice(),4));
    g.setIndex(new THREE.BufferAttribute(oku(q.ix).slice(),1));
    g.computeVertexNormals();
    // UV atlastaki göze taşınır; giysi rengi köşe rengi olur
    const sira = Object.keys(TANIM).indexOf(ad), sutun = sira % KENAR, satir = Math.floor(sira / KENAR);
    const eskiUv = g.attributes.uv.array, uv = new Float32Array(eskiUv.length);
    for (let i=0;i<uv.length;i+=2) { uv[i] = (sutun + eskiUv[i]) / KENAR; uv[i+1] = (KENAR - 1 - satir + eskiUv[i+1]) / KENAR; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const c = new THREE.Color(ad === 'ayakkabi' ? 0xffffff : RENKLER[((secilen.tohum || 1) + (ad === 'kaftan' ? 1 : 0)) % RENKLER.length]);
    const renkler = new Float32Array(konum.length);
    for (let i=0;i<renkler.length;i+=3) c.toArray(renkler, i);
    g.setAttribute('color', new THREE.BufferAttribute(renkler, 3));
    parcalar.push(g);
    for (const v of oku(q.sil)) gizli.add(v);
  }
  // Giyilenlerin hepsi tek ağ: tek çizim çağrısı
  const m = new THREE.SkinnedMesh(mergeGeometries(parcalar), atlas ??= atlasKur()); m.name = 'giysi-atlas'; m.frustumCulled = false;
  parcalar.forEach(p => p.dispose());
  karakter.grup.add(m); m.bind(karakter.iskelet, govde.bindMatrix);
  // Giysinin altında kalan ten üçgenlerini kaldır (iç içe geçmeyi önler)
  const K = karakter.govdeKaynak, n = govde.geometry.attributes.position.count, sakli = new Uint8Array(n);
  for (let i=0;i<n;i++) {
    if (K.vi && !K.refs) sakli[i] = gizli.has(K.vi[i]);
    else { const v = K.vi[i]; let t = 0; for (let e=0;e<3;e++) if (gizli.has(K.refs[v*3+e])) t += K.w[v*3+e]; sakli[i] = t > .5; }
  }
  const ix = govde.geometry.index.array, kalan = [];
  for (let i=0;i<ix.length;i+=3) if (!(sakli[ix[i]] && sakli[ix[i+1]] && sakli[ix[i+2]])) kalan.push(ix[i], ix[i+1], ix[i+2]);
  govde.geometry.setIndex(new THREE.BufferAttribute(new ix.constructor(kalan),1));
}
