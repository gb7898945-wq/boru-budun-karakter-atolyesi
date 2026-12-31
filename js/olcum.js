// FPS, kare süresi, çizim çağrısı ve bellek ölçümü. Kapalıyken ek yük yok sayılır.
export function olcumKur(cizici) {
  const kutu = document.createElement('pre');
  kutu.style.cssText = 'position:fixed;top:58px;left:6px;margin:0;padding:6px 8px;background:#000a;color:#8f8;font:12px monospace;border-radius:6px;pointer-events:none;z-index:9';
  const dugme = document.createElement('button');
  dugme.textContent = 'FPS';
  document.getElementById('yakin').before(dugme);
  document.body.append(kutu);
  let acik = false, once = 0, bas = 0, sureler = [], cpu = 0;
  const ayarla = d => { acik = d; kutu.hidden = !d; dugme.className = d ? 'secili' : ''; once = 0; sureler = []; cpu = 0; kutu.textContent = 'Ölçülüyor…'; };
  dugme.onclick = () => ayarla(!acik);
  ayarla(false);
  const ciz = cizici.render.bind(cizici);
  cizici.render = (sahne, kamera) => {
    if (!acik) return ciz(sahne, kamera);
    const t = performance.now();
    ciz(sahne, kamera);
    cpu += performance.now() - t;
    if (once && t - once < 1000) sureler.push(t - once); else { bas = t; sureler = []; cpu = 0; }
    once = t;
    if (t - bas < 1000 || !sureler.length) return;
    const ort = sureler.reduce((a, b) => a + b, 0) / sureler.length, i = cizici.info, bellek = performance.memory;
    kutu.textContent = `FPS ${(1000 / ort).toFixed(0)}\nKare ${ort.toFixed(1)} ms (en kötü ${Math.max(...sureler).toFixed(0)})\nÇizim CPU ${(cpu / sureler.length).toFixed(1)} ms\nÇizim çağrısı ${i.render.calls}\nÜçgen ${i.render.triangles.toLocaleString('tr')}\nGeometri ${i.memory.geometries} · Doku ${i.memory.textures}` + (bellek ? `\nJS bellek ${(bellek.usedJSHeapSize / 1048576).toFixed(0)} MB` : '');
    bas = t; sureler = []; cpu = 0;
  };
}
