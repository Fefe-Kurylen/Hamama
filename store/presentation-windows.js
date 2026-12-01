// Présentation Microsoft Store (01/12) : même style que l'App Store (store/apple/presentation.js), format 1920×1080
// Prérequis : captures brutes de store/captures.js. Lancer : PW=<playwright> node store/presentation-windows.js → store/presentation/*.png
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const CAP = path.join(__dirname, 'captures'), OUT = path.join(__dirname, 'presentation');
fs.mkdirSync(OUT, { recursive: true });
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(CAP, f)).toString('base64');
const ICON = fs.readFileSync(path.join(__dirname, '..', 'windows', 'build', 'icon.svg'), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ');
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  shield: svg('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  eye: svg('<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-2.6 3.3M6.5 7.5C4.3 9 3 12 3 12s4 6 9 6c1.4 0 2.7-.4 3.9-1"/>'),
  undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  win: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>'),
};
const SLIDES = [
  { f: '1-lecture.png', tag: ['#e8742e', 'Boîte unifiée'], h: 'Tous vos mails,<br><em style="--c1:#f39a55;--c2:#e8642a">sans pistage</em>', logo: true,
    side: `<div class="prov"><span style="--k:#ea4335">Gmail</span><span style="--k:#0a84ff">Outlook</span><span style="--k:#9aa0a6">iCloud</span><span style="--k:#7b3fe4">Yahoo</span><span style="--k:#e8742e">IMAP</span></div>` },
  { f: '2-reponse.png', tag: ['#d4a017', 'Rédaction'], h: 'Écrivez, et<br><em style="--c1:#ffd25a;--c2:#e8742e">changez d’avis</em>',
    side: `<div class="card" style="--k:#e8742e">${I.undo}<div><b>Envoi dans 7 s</b><div class="bar"><i></i></div></div><span class="lnk">Annuler</span></div>
           <div class="card" style="--k:#4a8fe0">${I.win}<div><b>Sa propre fenêtre</b><i>Déplaçable et redimensionnable</i></div></div>` },
  { f: '1-lecture.png', tag: ['#3d9579', 'Vie privée'], h: 'Lisez en paix,<br><em style="--c1:#5fd3a7;--c2:#3d9579">sans espions</em>',
    side: `<div class="card" style="--k:#3d9579">${I.shield}<div><b>Pixels espions bloqués</b><i>Images distantes masquées</i></div></div>
           <div class="card" style="--k:#3d9579">${I.eye}<div><b>Aucune donnée collectée</b><i>Ni pub, ni statistiques</i></div></div>` },
  { f: '3-theme-clair.png', tag: ['#b56be0', 'Personnalisation'], h: 'Une boîte mail<br><em style="--c1:#ff8a5c;--c2:#b56be0">à votre goût</em>',
    side: `<div class="sw">${['#262624','#000','#1c2433','#2b3238','#1f2a22','#2c2230','#f4f3ee','#e8f1fb','#e8f6ef','#fbecef'].map(c => `<i style="background:${c}"></i>`).join('')}</div>
           <div class="sw ac">${['#c8703f','#4a8fe0','#3d9579','#d4a017','#e5484d','#b56be0','#e86a9a'].map(c => `<i style="background:${c}"></i>`).join('')}</div>` },
  { f: '4-personnalisation.png', tag: ['#4a8fe0', 'Réglages'], h: 'Réglez<br><em style="--c1:#6aa8ff;--c2:#4a8fe0">chaque détail</em>',
    side: `<div class="tags"><span style="--k:#e8742e">11 thèmes</span><span style="--k:#4a8fe0">8 polices</span><span style="--k:#3d9579">7 langues</span><span style="--k:#d4a017">Raccourcis</span><span style="--k:#b56be0">Densité</span></div>` },
];
const CSS = `
*{box-sizing:border-box;margin:0}
body{width:1920px;height:1080px;overflow:hidden;font-family:Inter,'Segoe UI',system-ui,sans-serif;color:#fff;position:relative;
  background:radial-gradient(900px 700px at 20% 10%,rgba(232,106,38,.34),transparent 60%),radial-gradient(900px 800px at 100% 100%,rgba(161,50,10,.5),transparent 65%),linear-gradient(160deg,#2a2826 0%,#1b1a19 55%,#120f0d 100%)}
.arc{position:absolute;inset:0;pointer-events:none}
.left{position:absolute;left:90px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center;gap:0}
.logo{display:flex;align-items:center;gap:18px;margin-bottom:40px}
.logo .ic{width:84px;height:84px;border-radius:20px;overflow:hidden;box-shadow:0 12px 30px rgba(0,0,0,.45)}
.logo span{font-size:42px;font-weight:800;letter-spacing:-.02em}.logo span em{font-style:normal;color:#f39a55}
.tag{align-self:flex-start;display:inline-flex;align-items:center;gap:12px;font-size:22px;font-weight:700;padding:10px 22px;border-radius:99px;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.14);margin-bottom:26px}
.tag i{width:15px;height:15px;border-radius:50%;background:var(--k);box-shadow:0 0 0 5px color-mix(in srgb,var(--k) 30%,transparent)}
h1{font-size:78px;line-height:1.06;font-weight:800;letter-spacing:-.035em;margin-bottom:44px}
h1 em{font-style:normal;background:linear-gradient(90deg,var(--c1),var(--c2));-webkit-background-clip:text;background-clip:text;color:transparent}
.win{position:absolute;left:690px;top:90px;width:1600px;border-radius:18px;overflow:hidden;box-shadow:0 0 0 1.5px rgba(255,255,255,.16),0 50px 120px rgba(0,0,0,.65)}
.win img{display:block;width:100%}
.prov,.tags{display:flex;flex-wrap:wrap;gap:14px}
.prov span,.tags span{font-size:24px;font-weight:700;padding:14px 24px;border-radius:99px;background:rgba(30,29,27,.94);border:2.5px solid var(--k);display:flex;align-items:center;gap:12px}
.prov span::before,.tags span::before{content:"";width:14px;height:14px;border-radius:50%;background:var(--k)}
.card{display:flex;align-items:center;gap:20px;padding:22px 28px;border-radius:26px;background:rgba(30,29,27,.95);border:2.5px solid var(--k);box-shadow:0 20px 50px rgba(0,0,0,.5);margin-bottom:18px}
.card svg{width:54px;height:54px;color:var(--k);flex:none}.card>div{flex:1}.card b{display:block;font-size:28px}.card i{display:block;font-style:normal;font-size:21px;color:#bdb9b1;margin-top:4px}
.card .lnk{font-size:26px;font-weight:800;color:#f39a55}
.card .bar{height:12px;border-radius:6px;background:rgba(255,255,255,.12);margin-top:12px;overflow:hidden}.card .bar i{display:block;width:70%;height:100%;background:linear-gradient(90deg,#ffd25a,#e8742e);margin:0}
.sw{display:flex;flex-wrap:wrap;gap:14px;margin-bottom:18px}
.sw i{width:60px;height:60px;border-radius:50%;border:4px solid rgba(255,255,255,.85);box-shadow:0 10px 26px rgba(0,0,0,.5)}
`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [n, s] of SLIDES.entries()) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
      <svg class="arc" viewBox="0 0 1920 1080"><path d="M-60 820 C 400 1040, 1000 420, 1980 640" fill="none" stroke="url(#g)" stroke-width="18" stroke-linecap="round" opacity=".5"/>
        <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#e86a26"/><stop offset="1" stop-color="#f6a46a"/></linearGradient></defs></svg>
      <div class="win"><img src="${img(s.f)}"></div>
      <div class="left">${s.logo ? `<div class="logo"><div class="ic">${ICON}</div><span>Hamama <em>Mail</em></span></div>` : ''}
        <div class="tag" style="--k:${s.tag[0]}"><i></i>${s.tag[1]}</div><h1>${s.h}</h1>${s.side || ''}</div></body></html>`;
    await p.setContent(html, { waitUntil: 'load' }); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `windows-${n + 1}.png`) });
  }
  await b.close();
})();
