# ジェミの見本（kakigawatei_app_hero_xmas.html）から xmas.js と xmas.css を作る（2026-12-11）
import re,sys
h=open(sys.argv[1],encoding='utf-8').read()
js=h[h.index("const warmMessages"):h.index("// タップ判定")]
js+=h[h.index("// 控えめなオルゴール"):h.index("function openCutin()")]
js=js.replace('長岡の冬に、やさしい光を。','冬の夜に、やさしい光を。')
js=js.replace("window.addEventListener('resize', resize);\nresize();\n","window.addEventListener('resize', resize);\n")
js=js.replace("setTimeout(() => spawnSanta(true), 900);","")
js=js.replace("setTimeout(() => { if (!santa && !gift) spawnSanta(false); }, 8000);","setTimeout(() => { if (on && !santa && !gift) spawnSanta(false); }, 8000);")
a="function loop(t) {\n"; assert js.count(a)==1
js=js.replace(a,a+"  if (!on) { running = false; return; }\n  if (t - lastT < 14) { requestAnimationFrame(loop); return; }\n  lastT = t;\n")
js=re.sub(r"\nrequestAnimationFrame\(loop\);\n+$|\nrequestAnimationFrame\(loop\);\n\n","\n",js)
for x,y in [("x: 0.43 + t * 0.17, y: 0.45 - t * 0.08","x: 0.42 + t * 0.255, y: 0.47 - t * 0.125"),("x: 0.60 + t * 0.23, y: 0.37 + t * 0.07","x: 0.675 + t * 0.30, y: 0.345 + t * 0.09"),("x: 0.47 + t * 0.26, y: 0.545","x: 0.505 + t * 0.365, y: 0.575")]:
    assert js.count(x)==1,x; js=js.replace(x,y)   # 屋根と庇の線に電球を合わせる（絵を替えたらここ）
js=js.replace('for (const l of lights)','for (const l of lightsOn ? lights : [])')
assert 'lightsOn ? lights' in js
out='''/* クリスマス（ホームの上の絵・2026-12-11 masa）。scripts/build_xmas.py で作る。
   Firestore kakiapp_settings/xmas {on, from, until, img} を読み、期間内だけ動く（admin.html で切り替え）。
   12/25 の 50P は キャンペーン（kakiapp_campaigns の gift:true）＝プレゼントを開けた時に受け取る。
   見本: ?xmas=preview（ポイントは動かない）／ &gift=1 で 25日の見え方 */
(() => {
const q = new URLSearchParams(location.search), PREVIEW = q.get("xmas") === "preview" && !window.Capacitor, PGIFT = PREVIEW && q.get("gift") === "1";
const heroCard = document.getElementById("hero");
let lightsOn = true, on = false, running = false, lastT = 0, timer = null;
const canvas = document.createElement("canvas"); canvas.id = "xmasCanvas";
const giftHint = document.createElement("button"); giftHint.id = "xmasHint"; giftHint.type = "button"; giftHint.textContent = "🎁 プレゼントをあける";
const cutinEl = document.createElement("div"); cutinEl.id = "xmasCutin";
cutinEl.innerHTML = '<div class="cutin-ring"><div class="candle"><div class="flame"></div></div></div><div class="cutin-kicker">MERRY CHRISTMAS</div><div class="cutin-msg"></div><div class="cutin-sub">柿川亭より、ささやかなメリークリスマス</div><button class="cutin-close" type="button">ホームにもどる</button>';
const cutinMsgEl = cutinEl.querySelector(".cutin-msg");
const ctx = canvas.getContext("2d");
'''+js+'''
let opening = false;
async function openGift() {
  if (opening) return; opening = true;
  gift = null; giftHint.classList.remove("show");
  let got = 0;
  if (PGIFT) got = 50; else if (!PREVIEW && window.kakiGift) { try { got = await window.kakiGift.claim(); } catch (e) { console.warn("xmas", e); } }
  cutinMsgEl.textContent = got ? "メリークリスマス。\\nサンタから " + got + "P の\\nプレゼントです。" : warmMessages[msgIdx++ % warmMessages.length];
  cutinEl.classList.add("show"); playChime(); opening = false;
}
cutinEl.addEventListener("click", () => { cutinEl.classList.remove("show"); clearTimeout(timer); if (on) timer = setTimeout(() => { if (on && !santa) spawnSanta(false); }, 6000); });
giftHint.addEventListener("click", openGift);
canvas.addEventListener("click", e => {
  const r = canvas.getBoundingClientRect();
  if (giftScreenPos && Math.hypot(e.clientX - r.left - giftScreenPos.x, e.clientY - r.top - giftScreenPos.y) < 42) openGift();
});
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
/* 最後にチェックインした店の絵（まだの人は長岡）。見本は &store=sendai */
const shop = () => { const id = (PREVIEW && q.get("store")) || (typeof store !== "undefined" && store.s.lastStore); return id === "sendai" ? "sendai" : "nagaoka"; };
const pic = () => "assets/xmas_hero_" + shop() + ".jpg";
function start(img) {
  heroCard.style.backgroundImage = 'url("' + img + '")'; lightsOn = shop() === "nagaoka";
  if (on) return; on = true;
  heroCard.classList.add("xmas");
  if (!canvas.parentNode) { heroCard.append(canvas, giftHint); document.body.append(cutinEl); }
  resize();
  if (still) { giftHint.classList.add("show"); canvas.style.display = "none"; return; }   /* 動きを減らす設定: 絵とボタンだけ */
  if (!running) { running = true; requestAnimationFrame(loop); }
  setTimeout(() => { if (on) spawnSanta(true); }, 900);
}
function stop() { if (!on) return; on = false; heroCard.classList.remove("xmas"); heroCard.style.backgroundImage = ""; giftHint.classList.remove("show"); cutinEl.classList.remove("show"); santa = gift = null; }
async function check() {
  if (PREVIEW) { start(pic()); return; }
  try {
    const r = await fetch("https://firestore.googleapis.com/v1/projects/kakigawatei-franchise/databases/(default)/documents/kakiapp_settings/xmas", { cache: "no-store" });
    if (r.status === 404) { stop(); return; }
    if (!r.ok) return;
    const f = (await r.json()).fields || {}, sv = k => (f[k] && f[k].stringValue) || "", t = window.kakiToday();
    const live = f.on && f.on.booleanValue === true && sv("from") && sv("until") && t >= sv("from") && t <= sv("until");
    const u = sv("img");
    if (!live) { stop(); return; }
    start(/^https:\\/\\/kakigawatei\\.(github\\.io|com)\\/[\\w\\/.-]+\\.(jpg|webp|png)(\\?v=\\d+)?$/.test(u) ? u : pic());
  } catch (e) { console.warn("xmas", e); }
}
check();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
})();
'''
open('xmas.js','w',encoding='utf-8',newline='\n').write(out)
css=h[h.index("  #cutin {"):h.index("  /* テスト用操作バー")].replace('#cutin','#xmasCutin').replace('position: absolute;\n    inset: 0;\n    z-index: 30;','position: fixed;\n    inset: 0;\n    z-index: 65;')
open('xmas.css','w',encoding='utf-8',newline='\n').write('''.hero.xmas { background-position: center; }
.hero.xmas .fallback { display: none; }
.hero.xmas .copy { z-index: 3; pointer-events: none; }
#xmasCanvas { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; display: none; cursor: pointer; }
.hero.xmas #xmasCanvas { display: block; }
#xmasHint { position: absolute; left: 10px; top: 8px; z-index: 4; border: 1px solid rgba(255,224,150,.5); background: rgba(18,26,44,.72); color: #fff3d2; font-family: inherit; font-size: 11px; font-weight: 700; line-height: 1; padding: 10px 12px; border-radius: 999px; opacity: 0; pointer-events: none; transition: opacity .5s; }
.hero.xmas #xmasHint.show { opacity: 1; pointer-events: auto; }
@media (prefers-reduced-motion: reduce) { #xmasCutin * { animation: none !important; } }
'''+css)
