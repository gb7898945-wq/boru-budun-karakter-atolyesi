// Gerçekçi cilt: ışığın deriden süzülmesi (yaklaşık), oyuk gölgesi, bölgesel parlaklık,
// deri dokusundan yüzey ayrıntısı ve yaşla artan kırışıklık. Ek resim dosyası indirmez.
// Karşılaştırma için sayfa adresinin sonuna ?cilt=eski eklenir.
import * as THREE from 'three';

const KAPALI = new URLSearchParams(location.search).get('cilt') === 'eski';
const yasGucu = { value: 0 };
export const ciltYas = yas => { yasGucu.value = THREE.MathUtils.smoothstep(yas, 28, 72); };

export function ciltKur(ten) {
  if (KAPALI) return;
  const onceki = ten.onBeforeCompile;
  ten.onBeforeCompile = s => {
    onceki(s);
    s.uniforms.yasGucu = yasGucu;
    s.vertexShader = 'attribute float ortme; varying float vOrtme;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrtme = ortme;');

    // Işık gölge sınırını aşıp deride kızılımsı yayılır
    const isik = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
      `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
       float sarma = saturate( ( dot( geometryNormal, directLight.direction ) + .5 ) / 1.5 );
       reflectedLight.directDiffuse += max( sarma - dotNL, 0. ) * directLight.color * vec3( .65, .2, .11 ) * BRDF_Lambert( material.diffuseColor );`);

    s.fragmentShader = `uniform float yasGucu; varying float vOrtme;
float cizgi(float d, float en) { return exp(-d*d/(en*en)); }
// Konumlar temel ağın koordinatlarında: göz y≈7.3, alın y 7.6–8.0
float kirisik(vec3 p) {
  float on = smoothstep(.55, 1.0, p.z), x = abs(p.x);
  float dalga = p.y + .018*sin(p.x*9.) + .008*sin(p.x*23.);
  float alin = (cizgi(dalga-7.66, .016) + cizgi(dalga-7.78, .018) + cizgi(dalga-7.90, .015)) * (1.-smoothstep(.45,.75,x));
  vec2 g = vec2(x-.56, p.y-7.27);
  float kaz = (cizgi(g.y-g.x*.55, .012) + cizgi(g.y, .012) + cizgi(g.y+g.x*.55, .012)) * smoothstep(.02,.07,g.x) * (1.-smoothstep(.15,.25,g.x));
  float t = clamp((6.93-p.y)/.5, 0., 1.);
  float burunAgiz = cizgi(x-mix(.24,.46,t), .022) * smoothstep(6.4,6.52,p.y) * (1.-smoothstep(6.84,6.95,p.y));
  return (alin + kaz*.8 + burunAgiz*.9) * on * step(6., p.y);
}
` + s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', isik)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  float kizil = smoothstep(.09, .22, (diffuseColor.r - diffuseColor.g) / max(diffuseColor.r, .001) - .3);
  float tBolge = smoothstep(.55, .15, abs(vT.x)) * smoothstep(6.8, 7.1, vT.y) * smoothstep(.9, 1.3, vT.z);
  float gozenek = fract(sin(dot(floor(vT*55.), vec3(12.9898,78.233,37.719))) * 43758.5453) - .5;
  roughnessFactor = clamp(roughnessFactor - kizil*.16 - tBolge*.10 + gozenek*.10, .28, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  float uzak = 1. - smoothstep(.02, .06, fwidth(vT.y));
  float kir = kirisik(vT) * yasGucu * uzak;
  float yukseklik = dot(diffuseColor.rgb, vec3(.299,.587,.114)) * .012 - kir * .022;
  normal = perturbNormalArb(-vViewPosition, normal, vec2(dFdx(yukseklik), dFdy(yukseklik)) * 1.0, faceDirection);
  diffuseColor.rgb *= 1. - kir * .17;`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
  reflectedLight.indirectDiffuse *= vOrtme;
  reflectedLight.indirectSpecular *= vOrtme;
  reflectedLight.directDiffuse *= mix(1., vOrtme, .55);
  reflectedLight.directSpecular *= vOrtme;`);
  };
  ten.customProgramCacheKey = () => 'cilt-1';
}

// Oyuk gölgesi: komşularının gerisinde kalan köşeler (koltuk altı, burun kanadı, parmak araları) koyulaşır.
// vi: çizim köşesi → asıl köşe eşlemesi (UV dikişinde iz kalmasın)
export function ortmeEkle(g, vi) {
  const P = g.attributes.position, N = g.attributes.normal, ix = g.index.array, n = P.count;
  let son = 0; for (let i=0;i<n;i++) son = Math.max(son, vi[i]+1);
  const top = new Float32Array(son*3), say = new Float32Array(son), boy = new Float32Array(son);
  for (let i=0;i<ix.length;i+=3) for (let e=0;e<3;e++) {
    const a = ix[i+e], v = vi[a];
    for (const b of [ix[i+(e+1)%3], ix[i+(e+2)%3]]) {
      const x = P.getX(b)-P.getX(a), y = P.getY(b)-P.getY(a), z = P.getZ(b)-P.getZ(a);
      top[v*3] += x; top[v*3+1] += y; top[v*3+2] += z; say[v]++; boy[v] += Math.hypot(x,y,z);
    }
  }
  const oyuk = new Float32Array(son);
  for (let i=0;i<n;i++) { const v = vi[i]; if (boy[v]) oyuk[v] = (top[v*3]*N.getX(i) + top[v*3+1]*N.getY(i) + top[v*3+2]*N.getZ(i)) / boy[v]; }
  // bir tur yumuşatma: komşu ortalaması
  const yum = new Float32Array(son), adet = new Float32Array(son);
  for (let i=0;i<ix.length;i+=3) for (let e=0;e<3;e++) { const v = vi[ix[i+e]]; for (let j=0;j<3;j++) { yum[v] += oyuk[vi[ix[i+j]]]; adet[v]++; } }
  const d = new Float32Array(n);
  for (let i=0;i<n;i++) { const v = vi[i]; d[i] = 1 - THREE.MathUtils.clamp((yum[v]/(adet[v]||1) - .04) * 1.3, 0, .42); }
  g.setAttribute('ortme', new THREE.BufferAttribute(d,1));
}
