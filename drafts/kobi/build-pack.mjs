// Builds drafts/kobi/moni-pack from the live drawing in index.html (run from the repo root).
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const D = 'drafts/kobi/moni-pack/', src = fs.readFileSync('index.html', 'utf8');
const js = src.slice(src.indexOf('// Kobi, the final robot. One SVG'), src.indexOf('// His life on the page.'));
const css = src.slice(src.indexOf('/* Kobi, the final robot: states'), src.indexOf('html.a11y-still .kobi-robot *'));
fs.writeFileSync(D + 'code/robot.js', js); fs.writeFileSync(D + 'code/robot.css', css);
// state: [file name, moment in the animation (ms) to freeze]
const S = { idle:['01-idle',0], wave:['02-wave',700], type:['03-typing',500], love:['04-love',210], sleep:['05-sleep',2600], wake:['06-wake',270],
  happy:['07-happy',360], hop:['08-hop',330], duck:['09-hide-and-peek',1100], flip:['10-flip',600], leap:['11-leap',600], dance:['12-dance',240], look:['13-look',700], wink:['14-wink',600] };
const b = await chromium.launch(), p = await b.newPage({ viewport:{ width:380, height:420 }, deviceScaleFactor:3 });
await p.setContent(`<style>${css} body{margin:0;background:transparent}#s{position:absolute;left:60px;top:115px;width:260px;height:290px}</style><div id="s"></div>`);
await p.addScriptTag({ content: js });
for (const [s, [f, t]] of Object.entries(S)) {
  await p.evaluate(async ([s, t]) => {
    const box = document.getElementById('s'); box.innerHTML = kobiRobot();
    const v = box.firstChild; v.getBoundingClientRect(); v.classList.remove('is-idle'); v.classList.add('is-' + s);
    v.getBoundingClientRect();
    for (const a of document.getAnimations()) { if (a instanceof CSSTransition) a.finish(); else { a.pause(); a.currentTime = t; } }
  }, [s, t]);
  await p.screenshot({ path: D + 'states/moni-' + f + '.png', omitBackground:true });
}
// standalone still SVG, cropped to the circle, and square transparent avatars made from it
const svg = await p.evaluate(() => {
  const box = document.getElementById('s'); box.innerHTML = kobiRobot(); const v = box.firstChild;
  document.getAnimations().forEach(a => a.cancel());
  v.querySelectorAll('.joy,.love,.zz,.zzz,.sparks,.hand,.waves,.cheek').forEach(e => e.remove());
  v.setAttribute('viewBox', '6 6 188 188'); v.setAttribute('width', 512); v.setAttribute('height', 512); v.removeAttribute('overflow');
  return new XMLSerializer().serializeToString(v);
});
fs.writeFileSync(D + 'moni-avatar.svg', svg);
for (const n of [512, 1024]) {
  const q = await b.newPage({ viewport:{ width:n, height:n } });
  await q.setContent(`<style>body{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>` + svg);
  await q.screenshot({ path: `${D}moni-avatar-${n}.png`, omitBackground:true });
}
// contact sheet
const img = f => 'data:image/png;base64,' + fs.readFileSync(D + 'states/' + f).toString('base64');
const q = await b.newPage({ viewport:{ width:1400, height:900 }, deviceScaleFactor:2 });
await q.setContent('<body style="margin:0;padding:20px;background:#3a3f4a;color:#fff;font:16px sans-serif;display:grid;grid-template-columns:repeat(5,1fr);gap:10px;text-align:center;box-sizing:border-box">' +
  fs.readdirSync(D + 'states').sort().map(f => `<div><img src="${img(f)}" style="width:240px"><br>${f.slice(5, -4)}</div>`).join(''));
await q.screenshot({ path: D + 'all-states.png', fullPage:true });
await b.close();
