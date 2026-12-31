// Modüler gerçek model giysiler (MakeHuman CC0; ara3d-data 1.4.0 paketinden dönüştürüldü).
// Parçalar ortak iskelete bağlanır, beden sürgülerini izler; altta kalan ten üçgenleri gizlenir.
import * as THREE from 'three';

const TUR = { float32: Float32Array, uint16: Uint16Array, uint32: Uint32Array };
const al = async (yol, tur) => { const y = await fetch('./' + yol); if (!y.ok) throw new Error('dosya yüklenemedi: ' + yol); return y[tur](); };
const [J, BIN] = await Promise.all([al('model/giysi.json','json'), al('model/giysi.bin','arrayBuffer')]);
const oku = ([t,o,n]) => new TUR[t](BIN, o, n);

const yukleyici = new THREE.TextureLoader(), malzemeler = {};
function doku(ad, renk) { const t = yukleyici.load('./doku/' + ad + '.jpg'); if (renk) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const TANIM = {
  tunik: { map: 'giysi_tunik', roughness: .95 },
  kaftan: { map: 'giysi_kaftan', normal: 'giysi_kaftan_n', roughness: .92 },
  ayakkabi: { map: 'giysi_ayakkabi', normal: 'giysi_ayakkabi_n', roughness: .65 }
};
const malzeme = ad => malzemeler[ad] ??= new THREE.MeshStandardMaterial({ map: doku(TANIM[ad].map, true), normalMap: TANIM[ad].normal ? doku(TANIM[ad].normal) : null, roughness: TANIM[ad].roughness, side: THREE.DoubleSide });
const RENKLER = [0x8c3b2a, 0x35506b, 0x6e5a34, 0x4d5a38];

export function modelGiydir(karakter, secilen) {
  const adlar = ['tunik','kaftan','ayakkabi'].filter(a => secilen[a]);
  if (!adlar.length) return;
  const govde = karakter.grup.getObjectByName('govde'), gizli = new Set();
  karakter.grup.updateMatrixWorld(true);
  for (const ad of adlar) {
    const q = J[ad], konum = karakter.oturt(q, oku), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(konum,3));
    g.setAttribute('uv', new THREE.BufferAttribute(oku(q.uv),2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(oku(q.si).slice(),4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(oku(q.sw).slice(),4));
    g.setIndex(new THREE.BufferAttribute(oku(q.ix).slice(),1));
    g.computeVertexNormals();
    const mat = malzeme(ad);
    if (ad !== 'ayakkabi') mat.color.setHex(RENKLER[((secilen.tohum || 1) + (ad === 'kaftan' ? 1 : 0)) % RENKLER.length]);
    const m = new THREE.SkinnedMesh(g, mat); m.name = 'giysi-' + ad; m.frustumCulled = false;
    karakter.grup.add(m); m.bind(karakter.iskelet, govde.bindMatrix);
    for (const v of oku(q.sil)) gizli.add(v);
  }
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
