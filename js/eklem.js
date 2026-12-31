// Eklem çökmesine karşı çift kuaterniyon deri bağlama (dual quaternion skinning).
// three.js'in doğrusal karışımı bükülen eklemde hacim kaybettirir. Yeni hesap yalnız dirsek ve dizde kullanılır;
// omuz ve kalçada kabarma yaptığı için oralar eski hesapta kalır.
// Eskiyle karşılaştırma: adrese ?eklem=eski
import * as THREE from 'three';

export const YENI_EKLEM = !/[?&]eklem=eski/.test(location.search);

if (YENI_EKLEM) {
  THREE.ShaderChunk.skinning_pars_vertex += `
#ifdef USE_SKINNING
  attribute float eklemKarisim; // 0: doğrusal, 1: çift kuaterniyon
  vec4 kuatMat(mat4 m) { // kemik matrisinin dönüşü
    float a = m[0][0], b = m[1][1], c = m[2][2];
    vec4 q;
    if (a + b + c > 0.0) q = vec4(m[1][2]-m[2][1], m[2][0]-m[0][2], m[0][1]-m[1][0], 1.0 + a + b + c);
    else if (a > b && a > c) q = vec4(1.0 + a - b - c, m[1][0]+m[0][1], m[2][0]+m[0][2], m[1][2]-m[2][1]);
    else if (b > c) q = vec4(m[1][0]+m[0][1], 1.0 + b - a - c, m[2][1]+m[1][2], m[2][0]-m[0][2]);
    else q = vec4(m[2][0]+m[0][2], m[2][1]+m[1][2], 1.0 + c - a - b, m[0][1]-m[1][0]);
    return normalize(q);
  }
  void kemikEkle(mat4 m, float w, vec4 ilk, inout vec4 r, inout vec4 d) {
    vec4 q = kuatMat(m); vec3 t = m[3].xyz;
    vec4 e = 0.5 * vec4(t * q.w + cross(t, q.xyz), -dot(t, q.xyz));
    float s = dot(q, ilk) < 0.0 ? -w : w;
    r += s * q; d += s * e;
  }
  vec3 kuatDondur(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
#endif
`;
  THREE.ShaderChunk.skinbase_vertex += `
#ifdef USE_SKINNING
  vec4 kR = vec4(0.0), kD = vec4(0.0);
  {
    mat4 m0 = getBoneMatrix(skinIndex.x);
    vec4 ilk = kuatMat(m0);
    kemikEkle(m0, skinWeight.x, ilk, kR, kD);
    if (skinWeight.y > 0.0) kemikEkle(getBoneMatrix(skinIndex.y), skinWeight.y, ilk, kR, kD);
    if (skinWeight.z > 0.0) kemikEkle(getBoneMatrix(skinIndex.z), skinWeight.z, ilk, kR, kD);
    if (skinWeight.w > 0.0) kemikEkle(getBoneMatrix(skinIndex.w), skinWeight.w, ilk, kR, kD);
    float boy = length(kR); kR /= boy; kD /= boy;
  }
#endif
`;
  THREE.ShaderChunk.skinnormal_vertex = `
#ifdef USE_SKINNING
  vec3 eskiNormal = objectNormal;
` + THREE.ShaderChunk.skinnormal_vertex + `
  vec3 yeniNormal = (bindMatrixInverse * vec4(kuatDondur(kR, (bindMatrix * vec4(eskiNormal, 0.0)).xyz), 0.0)).xyz;
  objectNormal = mix(objectNormal, yeniNormal, eklemKarisim);
#endif
`;
  THREE.ShaderChunk.skinning_vertex = `
#ifdef USE_SKINNING
  vec3 ilkKonum = transformed;
` + THREE.ShaderChunk.skinning_vertex + `
  vec3 kP;
  kP = (bindMatrix * vec4(ilkKonum, 1.0)).xyz;
  kP = kuatDondur(kR, kP) + 2.0 * (kR.w * kD.xyz - kD.w * kR.xyz + cross(kR.xyz, kD.xyz));
  transformed = mix(transformed, (bindMatrixInverse * vec4(kP, 1.0)).xyz, eklemKarisim);
#endif
`;
}

// Dirsek ve dize bağlı köşeleri işaretler (ağlar son hâlini aldıktan sonra çağrılır)
export function eklemHazirla(karakter) {
  const kemikler = karakter.iskelet.bones;
  karakter.grup.traverse(m => {
    if (!m.isSkinnedMesh) return;
    const G = m.geometry, I = G.attributes.skinIndex, W = G.attributes.skinWeight, a = new Float32Array(I.count);
    for (let i=0;i<I.count;i++) {
      let w = 0; for (let j=0;j<4;j++) if (/^(onKol|baldir)/.test(kemikler[I.getComponent(i,j)].name)) w += W.getComponent(i,j);
      a[i] = Math.min(1, w*8);
    }
    G.setAttribute('eklemKarisim', new THREE.BufferAttribute(a, 1));
  });
}
