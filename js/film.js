// Esneme filmi: eklemler sırayla zorlanır; hatalı pozu durdurup numarasıyla bildirmek için.
const iki = (kemik, x, y, z) => ({ [kemik+'Sol']: [x,y,z], [kemik+'Sag']: [x,-y,-z] });
// [ad, poz sürgüleri, FK açıları (derece), parmak kapanması]
const SAHNELER = [
  ['Kollar yana', { kolKaldir: 70 }],
  ['Kollar yukarı', { kolKaldir: 130 }],
  ['Kollar öne', {}, iki('ustKol', -90, 0, 0)],
  ['Kollar arkaya', {}, iki('ustKol', 45, 0, 0)],
  ['Dirsek bükme', { dirsek: 135 }],
  ['Bilek döndürme', { dirsek: 60 }, iki('el', 0, 90, 0)],
  ['Bilek bükme', { dirsek: 60 }, iki('el', 0, 0, 55)],
  ['Yumruk', { dirsek: 90 }, {}, 100],
  ['Omuz silkme', {}, iki('kopru', 0, 0, 20)],
  ['Öne eğilme', { belE: 45 }],
  ['Geriye eğilme', { belE: -20 }],
  ['Yana eğilme', {}, { bel: [0,0,20], gogus: [0,0,15] }],
  ['Gövde döndürme', {}, { bel: [0,30,0], gogus: [0,30,0] }],
  ['Baş döndürme', { basC: 60 }],
  ['Baş öne eğme', {}, { boyun: [20,0,0], bas: [20,0,0] }],
  ['Baş geriye', {}, { boyun: [-20,0,0], bas: [-20,0,0] }],
  ['Sol bacak öne', {}, { uylukSol: [-80,0,0], baldirSol: [60,0,0] }],
  ['Sağ bacak öne', {}, { uylukSag: [-80,0,0], baldirSag: [60,0,0] }],
  ['Bacaklar yana', {}, iki('uyluk', 0, 0, 30)],
  ['Sol diz arkaya', {}, { baldirSol: [120,0,0] }],
  ['Çömelme', { kalcaB: 80, diz: 110, belE: 20 }],
  ['Ayak ucu aşağı', {}, iki('ayak', 35, 0, 0)],
  ['Parmak ucu bükme', {}, iki('ayakUc', -40, 0, 0)]
];
const GIT = 1.2, BEKLE = 1.2, DON = .8, SURE = GIT + BEKLE + DON;

export function filmKur({ poz, durum, uygula, baslat, bitir, kamera, kontrol, boy }) {
  const kutu = document.createElement('div');
  kutu.style.cssText = 'display:none';
  const yazi = document.createElement('div');
  yazi.style.cssText = 'position:fixed;top:14px;left:6px;background:#000b;color:#ffd27a;border-radius:8px;padding:6px 10px;font-size:13px;z-index:8;pointer-events:none';
  const sira = document.createElement('div'); sira.style.cssText = 'position:fixed;left:0;right:0;bottom:110px;text-align:center;z-index:8';
  kutu.append(yazi, sira); document.body.append(kutu);
  let acik = false, dur = false, n = 0, t = 0, onceki = null, aci = 0;

  const dugme = (ad, is) => { const b = document.createElement('button'); b.textContent = ad; b.style.padding = '10px'; b.onclick = () => is(b); sira.append(b); return b; };
  const yumusat = x => x*x*(3-2*x);
  function ciz() {
    const [ad, p, fk = {}, el = 0] = SAHNELER[n];
    const k = t < GIT ? yumusat(t/GIT) : t < GIT+BEKLE ? 1 : yumusat(Math.max(0, (SURE-t)/DON));
    for (const a of ['kolKaldir','dirsek','diz','kalcaB','basC','belE']) poz[a] = (p[a] ?? 0)*k;
    durum.fk = Object.fromEntries(Object.entries(fk).map(([b,v]) => [b, v.map(x => x*k)]));
    durum.el = { Sol: Array(5).fill(el*k), Sag: Array(5).fill(el*k) };
    yazi.textContent = `${n+1}/${SAHNELER.length} · ${ad}`;
    uygula();
  }
  const git = i => { n = (i + SAHNELER.length) % SAHNELER.length; t = dur ? GIT : 0; ciz(); }; // durmuşken en zorlu an gösterilir
  const bak = () => { const h = boy(); kontrol.target.set(0, h*.54, 0); kamera.position.set(Math.sin(aci)*h*3.2, h*.66, Math.cos(aci)*h*3.2); };
  dugme('◀', () => git(n-1));
  const durBtn = dugme('Durdur', b => { dur = !dur; b.textContent = dur ? 'Oynat' : 'Durdur'; });
  dugme('▶', () => git(n+1));
  dugme('Çevir', () => { aci = (aci + Math.PI/4) % (Math.PI*2); bak(); });
  dugme('Kapat', () => {
    acik = false; kutu.style.display = 'none';
    kamera.position.copy(onceki.kamera); kontrol.target.copy(onceki.hedef); Object.assign(poz, onceki.poz); Object.assign(durum, onceki.durum); uygula(); bitir();
  });
  return {
    ac() {
      if (acik) return;
      onceki = { kamera: kamera.position.clone(), hedef: kontrol.target.clone(), poz: { ...poz }, durum: { fk: durum.fk, el: durum.el, anim: durum.anim, ik: durum.ik, zemin: durum.zemin } };
      Object.assign(durum, { anim: false, ik: false, zemin: true, hedef: null });
      acik = true; dur = false; durBtn.textContent = 'Durdur'; aci = 0; kutu.style.display = 'block';
      baslat(); bak(); git(0);
    },
    kare(dt) {
      if (!acik || dur) return;
      t += dt;
      if (t >= SURE) return git(n+1);
      ciz();
    }
  };
}
