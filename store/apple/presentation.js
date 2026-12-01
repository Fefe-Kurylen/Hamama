// Présentation App Store (01/12) : captures mises en scène façon Proton Mail / Airmail, aux couleurs Hamama
// Fond graphite + lueur orange, titre avec mots-repères en couleur, téléphone, cartes flottantes.
// Prérequis : node store/apple/captures.js (captures brutes dans store/apple/captures/)
// Lancer : PW=<chemin playwright> node store/apple/presentation.js  → store/apple/presentation/*.png (1320×2868)
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const CAP = path.join(__dirname, 'captures'), OUT = path.join(__dirname, 'presentation');
fs.mkdirSync(OUT, { recursive: true });
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(CAP, f)).toString('base64');
const ICON = fs.readFileSync(path.join(__dirname, '..', '..', 'windows', 'build', 'icon.svg'), 'utf8').replace('<svg ', '<svg width="100%" height="100%" ');
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
  move: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13l3 3 3-3"/>'),
  shield: svg('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  eye: svg('<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-2.6 3.3M6.5 7.5C4.3 9 3 12 3 12s4 6 9 6c1.4 0 2.7-.4 3.9-1"/>'),
  undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
};
const SLIDES = [
  { f: 'iphone-1-boite.png', tag: ['#e8742e', 'Boîte unifiée'], h: 'Tous vos mails,<br><em style="--c1:#f39a55;--c2:#e8642a">sans pistage</em>', logo: true,
    extra: `<div class="chip" style="right:56px;top:1560px;--k:#e8742e"><b>2</b> non lus · Mis à jour à l’instant</div>` },
  { f: 'iphone-1-boite.png', tag: ['#e5484d', 'Balayage'], h: 'Triez d’un<br><em style="--c1:#ff6b6b;--c2:#4a8fe0">simple geste</em>',
    extra: `<div class="row pop" style="top:1480px;left:-10px;transform:rotate(-2deg)"><div class="act" style="background:#4a8fe0">${I.move}<span>Déplacer</span></div><div class="rc"><div class="av">LM</div><div><b>Léa Moreau</b><i>Week-end à Lyon</i></div></div></div>
            <div class="row pop r" style="top:2000px;right:-10px;transform:rotate(2deg)"><div class="rc"><div class="av">BH</div><div><b>Banque Horizon</b><i>Votre relevé de novembre</i></div></div><div class="act" style="background:#e5484d">${I.trash}<span>Supprimer</span></div></div>` },
  { f: 'iphone-0-boites.png', tag: ['#4a8fe0', 'Multi-comptes'], h: 'Tous vos <em style="--c1:#6aa8ff;--c2:#4a8fe0">comptes</em><br>au même endroit',
    extra: `<div class="prov" style="top:1640px"><span style="--k:#ea4335">Gmail</span><span style="--k:#0a84ff">Outlook</span><span style="--k:#9aa0a6">iCloud</span><span style="--k:#7b3fe4">Yahoo</span><span style="--k:#ff7900">Orange</span><span style="--k:#e8742e">IMAP</span></div>` },
  { f: 'iphone-2-lecture.png', tag: ['#3d9579', 'Vie privée'], h: 'Lisez en paix,<br><em style="--c1:#5fd3a7;--c2:#3d9579">sans espions</em>',
    extra: `<div class="badge" style="top:1500px;left:40px;--k:#3d9579">${I.shield}<div><b>Pixels espions bloqués</b><i>Images distantes masquées</i></div></div>
            <div class="badge" style="top:1900px;right:40px;--k:#3d9579">${I.eye}<div><b>Aucune donnée collectée</b><i>Ni pub, ni statistiques</i></div></div>` },
  { f: 'iphone-4-redaction.png', tag: ['#d4a017', 'Rédaction'], h: 'Écrivez, et<br><em style="--c1:#ffd25a;--c2:#e8742e">changez d’avis</em>',
    extra: `<div class="undo" style="top:1700px">${I.undo}<div><b>Envoi dans 7 s</b><div class="bar"><i></i></div></div><span>Annuler</span></div>` },
  { f: 'iphone-5-theme-ciel.png', tag: ['#b56be0', 'Personnalisation'], h: 'Une boîte mail<br><em style="--c1:#ff8a5c;--c2:#b56be0">à votre goût</em>',
    extra: `<div class="sw" style="top:1700px">${['#262624','#000','#1c2433','#2b3238','#1f2a22','#2c2230','#f4f3ee','#e8f1fb','#e8f6ef','#fbecef'].map(c => `<i style="background:${c}"></i>`).join('')}</div>
            <div class="sw ac" style="top:1840px">${['#c8703f','#4a8fe0','#3d9579','#d4a017','#e5484d','#b56be0','#e86a9a'].map(c => `<i style="background:${c}"></i>`).join('')}</div>` },
];
const CSS = `
*{box-sizing:border-box;margin:0}
body{width:1320px;height:2868px;overflow:hidden;font-family:Inter,'Segoe UI',system-ui,sans-serif;color:#fff;
  background:radial-gradient(1200px 900px at 85% 18%,rgba(232,106,38,.38),transparent 60%),radial-gradient(900px 900px at 0% 100%,rgba(161,50,10,.55),transparent 65%),linear-gradient(170deg,#2a2826 0%,#1b1a19 55%,#120f0d 100%);position:relative}
.arc{position:absolute;inset:0;pointer-events:none}
.top{position:absolute;left:96px;right:96px;top:150px}
.logo{display:flex;align-items:center;gap:26px;margin-bottom:56px}
.logo .ic{width:132px;height:132px;border-radius:30px;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.45)}
.logo span{font-size:64px;font-weight:800;letter-spacing:-.02em}.logo span em{font-style:normal;color:#f39a55}
.tag{display:inline-flex;align-items:center;gap:16px;font-size:34px;font-weight:700;padding:14px 30px;border-radius:99px;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.14);margin-bottom:38px}
.tag i{width:22px;height:22px;border-radius:50%;background:var(--k);box-shadow:0 0 0 7px color-mix(in srgb,var(--k) 30%,transparent)}
h1{font-size:112px;line-height:1.06;font-weight:800;letter-spacing:-.035em}
h1 em{font-style:normal;background:linear-gradient(90deg,var(--c1),var(--c2));-webkit-background-clip:text;background-clip:text;color:transparent}
.phone{position:absolute;left:50%;transform:translateX(-50%);width:1000px;height:2170px;bottom:-200px;border-radius:160px;background:#0b0b0b;padding:28px;
  box-shadow:0 0 0 4px #3a3836,0 0 0 10px #1a1918,0 60px 140px rgba(0,0,0,.65)}
.phone.logo-on{bottom:-330px}
.phone .scr{width:100%;height:100%;border-radius:134px;overflow:hidden;position:relative;background:#262624}
.phone .scr img{width:100%;display:block;margin-top:128px}
.phone .isl{position:absolute;top:30px;left:50%;transform:translateX(-50%);width:270px;height:78px;border-radius:40px;background:#000;z-index:2}
.phone .sb{position:absolute;top:34px;left:92px;right:92px;display:flex;justify-content:space-between;font-size:40px;font-weight:700;z-index:2}
.fl{position:absolute;inset:0}
.chip{position:absolute;font-size:36px;font-weight:600;padding:22px 34px;border-radius:99px;background:rgba(30,29,27,.92);border:2px solid color-mix(in srgb,var(--k) 55%,transparent);box-shadow:0 24px 60px rgba(0,0,0,.5)}
.chip b{display:inline-grid;place-items:center;min-width:56px;height:56px;border-radius:28px;background:var(--k);margin-right:14px;font-size:32px}
.row{position:absolute;width:1000px;height:200px;display:flex;border-radius:40px;overflow:hidden;box-shadow:0 40px 90px rgba(0,0,0,.6)}
.row .act{width:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-size:34px;font-weight:700}
.row .act svg{width:64px;height:64px}
.row .rc{flex:1;background:#2b2a28;display:flex;align-items:center;gap:30px;padding:0 44px}
.row .av{width:96px;height:96px;border-radius:50%;background:#3d3b38;display:grid;place-items:center;font-size:34px;font-weight:700;color:#cfccc6;flex:none}
.row b{display:block;font-size:44px}.row i{display:block;font-style:normal;font-size:36px;color:#bdb9b1;margin-top:6px}
.prov{position:absolute;left:60px;right:60px;display:flex;flex-wrap:wrap;gap:22px;justify-content:center}
.prov span{font-size:40px;font-weight:700;padding:22px 38px;border-radius:99px;background:rgba(30,29,27,.94);border:3px solid var(--k);box-shadow:0 20px 50px rgba(0,0,0,.5);display:flex;align-items:center;gap:16px}
.prov span::before{content:"";width:22px;height:22px;border-radius:50%;background:var(--k)}
.badge{position:absolute;display:flex;align-items:center;gap:28px;padding:34px 44px;border-radius:44px;background:rgba(30,29,27,.95);border:3px solid var(--k);box-shadow:0 30px 80px rgba(0,0,0,.55)}
.badge svg{width:84px;height:84px;color:var(--k);flex:none}.badge b{display:block;font-size:44px}.badge i{display:block;font-style:normal;font-size:34px;color:#bdb9b1;margin-top:6px}
.undo{position:absolute;left:80px;right:80px;display:flex;align-items:center;gap:30px;padding:36px 44px;border-radius:44px;background:rgba(30,29,27,.96);border:3px solid #e8742e;box-shadow:0 30px 80px rgba(0,0,0,.55)}
.undo svg{width:76px;height:76px;color:#ffd25a;flex:none}.undo>div{flex:1}.undo b{font-size:44px}.undo span{font-size:42px;font-weight:800;color:#f39a55}
.undo .bar{height:18px;border-radius:9px;background:rgba(255,255,255,.12);margin-top:18px;overflow:hidden}.undo .bar i{display:block;width:70%;height:100%;background:linear-gradient(90deg,#ffd25a,#e8742e)}
.sw{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:20px}
.sw i{width:96px;height:96px;border-radius:50%;border:5px solid rgba(255,255,255,.85);box-shadow:0 16px 40px rgba(0,0,0,.5)}
.sw.ac i{width:84px;height:84px;border-color:rgba(255,255,255,.95)}
`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1320, height: 2868 } });
  for (const [n, s] of SLIDES.entries()) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
      <svg class="arc" viewBox="0 0 1320 2868"><path d="M-80 ${s.logo ? 1000 : 860} C 300 ${s.logo ? 1300 : 1160}, 900 ${s.logo ? 640 : 520}, 1420 ${s.logo ? 820 : 700}" fill="none" stroke="url(#g)" stroke-width="26" stroke-linecap="round" opacity=".55"/>
        <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#e86a26"/><stop offset="1" stop-color="#f6a46a"/></linearGradient></defs></svg>
      <div class="top">${s.logo ? `<div class="logo"><div class="ic">${ICON}</div><span>Hamama <em>Mail</em></span></div>` : ''}
        <div class="tag" style="--k:${s.tag[0]}"><i></i>${s.tag[1]}</div><h1>${s.h}</h1></div>
      <div class="phone${s.logo ? ' logo-on' : ''}"><div class="scr"><div class="isl"></div><div class="sb"><span>9:41</span><span>●●●</span></div><img src="${img(s.f)}"></div></div>
      <div class="fl">${s.extra || ''}</div></body></html>`;
    await p.setContent(html, { waitUntil: 'load' }); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, `iphone-${n + 1}.png`) });
  }
  await b.close();
})();
