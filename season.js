/* 季節のホームとおみくじ（2026-12-29 masa・最初はお正月）。
   Firestore kakiapp_settings/season を読み、期間内だけホームの上の絵を替える。次の季節からは審査なしで差し替えられる:
     on, from, until（絵の期間） / greet（右上の文字） / sun（後ろの丸・true/false）
     bg_nagaoka, bg_sendai, chara, kujiImg, slip（絵の URL。空なら同梱のお正月の絵） / btn（ボタンの文字）
     kuji = JSON の文字列 {id:"kuji2027", from, until, minVisits, title, list:[{n,p,w,m,a:[["食べもの","…"],…]}]}（w＝出やすさ・p は 1〜100）
   見本: ?season=preview（ポイントは動かない・&r=0〜3 で結果を固定・&store=sendai） */
(() => {
const q = new URLSearchParams(location.search), PREVIEW = q.get("season") === "preview" && !window.Capacitor;
const DEF = { greet: "謹賀新年", btn: "おみくじを引く", sun: true, kuji: { id: "kuji2027", from: "2027-01-01", until: "2027-01-03", minVisits: 1, title: "柿川亭おみくじ", list: [
  { n: "大吉", p: 50, w: 10, m: "今年はいい年になりそう。\n最初の一杯は柿川亭で。", a: [["食べもの", "迷わず いつもの"], ["ご縁", "まぜるほど深まる"]] },
  { n: "中吉", p: 30, w: 25, m: "よく混ぜるほど、いい味に。\n人のご縁も混ざる年。", a: [["食べもの", "新しい味に吉"], ["ご縁", "となりの席にあり"]] },
  { n: "小吉", p: 20, w: 30, m: "小さないいことが続く年。\nあせらず一歩ずつ。", a: [["食べもの", "ひとつ足すと吉"], ["ご縁", "ゆっくり育つ"]] },
  { n: "吉", p: 10, w: 35, m: "いつもの一杯がいちばん。\n変わらず元気な年。", a: [["食べもの", "酢をひと回し"], ["ご縁", "笑顔で近づく"]] }] } };
const hero = document.getElementById("hero"), $ = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };
const box = $("div"); box.id = "seasonBox";
const sun = $("div", "sun", box), chara = $("img", "chara", box), greet = $("div", "greet", box), btn = $("button", "", box); chara.alt = ""; btn.id = "seasonBtn"; btn.type = "button"; btn.hidden = true;
const ov = $("div"); ov.id = "kujiOv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "おみくじ");
const shake = $("img", "shake", ov), slip = $("div", "slip", ov), inn = $("div", "in", slip), close = $("button", "", ov); shake.alt = "おみくじの筒をふるアルパカ"; close.id = "kujiClose"; close.type = "button"; close.textContent = "とじる";
let cfg = null, busy = false;
const okUrl = u => /^https:\/\/kakigawatei\.(github\.io|com)\/[\w\/.-]+\.(jpg|webp|png)(\?v=\d+)?$/.test(u || "") ? u : "";
const shop = () => ((PREVIEW && q.get("store")) || (typeof store !== "undefined" && store.s.lastStore)) === "sendai" ? "sendai" : "nagaoka";
const goodKuji = k => !!k && Array.isArray(k.list) && k.list.length > 0 && k.list.every(x => x && typeof x.n === "string" && Number.isInteger(x.p) && x.p > 0 && x.p <= 100 && x.w > 0);
const saved = id => { try { return JSON.parse(localStorage.getItem("kaki_" + id)); } catch (e) { return null; } };
function drawBtn() {
  const k = cfg && cfg.kuji, st = !k ? "off" : PREVIEW ? "ok" : window.kakiKuji.state(k);
  btn.hidden = st === "off" || (st === "done" && !saved(k.id));
  btn.textContent = st === "done" ? "引いたおみくじを見る" : cfg.btn;
}
function start(c) {
  cfg = c;
  hero.style.backgroundImage = 'url("' + (okUrl(c["bg_" + shop()]) || okUrl(c.bg_nagaoka) || "assets/season_bg_nagaoka.jpg") + '")';
  chara.src = okUrl(c.chara) || "assets/season_chara.webp"; greet.textContent = c.greet; sun.hidden = !c.sun; sun.style.display = c.sun ? "" : "none";
  shake.src = okUrl(c.kujiImg) || "assets/season_kuji.jpg"; const s = okUrl(c.slip); slip.style.backgroundImage = s ? 'url("' + s + '")' : "";
  if (!box.parentNode) { hero.append(box); document.body.append(ov); }
  hero.classList.add("season"); drawBtn();
}
function stop() { if (!cfg) return; cfg = null; hero.classList.remove("season"); hero.style.backgroundImage = ""; ov.className = ""; }
function open(r, title, isNew) {
  inn.textContent = "";
  $("div", "t", inn).textContent = title; $("div", "big", inn).textContent = r.n; $("div", "m", inn).textContent = r.m || "";
  if (Array.isArray(r.a) && r.a.length) { const d = $("dl", "", inn); r.a.slice(0, 3).forEach(x => { $("dt", "", d).textContent = x[0]; $("dd", "", d).textContent = x[1]; }); }
  $("div", "p", inn).textContent = isNew ? "+" + r.p + "P" : r.p + "P 受け取りました";
  ov.className = "show s2"; close.focus();
}
function pick(list) {
  if (PREVIEW && list[+q.get("r")] && q.get("r") !== null) return list[+q.get("r")];
  let x = Math.random() * list.reduce((s, r) => s + r.w, 0);
  for (const r of list) { x -= r.w; if (x < 0) return r; }
  return list[list.length - 1];
}
const SAY = { clock: "時計の確認ができませんでした。電波の良い所でもう一度お試しください。", visit: "おみくじは、来店が1回以上の方が引けます。お店でチェックインしてから、もう一度開いてください。", off: "おみくじの期間は終わりました。", done: "おみくじは、1人1回です。" };
btn.addEventListener("click", async () => {
  if (busy || !cfg) return; busy = true;
  const k = cfg.kuji;
  try {
    let st = PREVIEW ? "ok" : window.kakiKuji.state(k);
    if (st === "done") { const s = saved(k.id); if (s) open(s, k.title, false); else alert(SAY.done); return; }
    if (st !== "ok" && st !== "clock") { alert(SAY[st]); return; }
    ov.className = "show s1";
    const r = pick(k.list), wait = new Promise(f => setTimeout(f, 1700));
    st = PREVIEW ? "ok" : await window.kakiKuji.claim(k, r.p, k.title + "「" + r.n + "」");
    if (st !== "ok") { ov.className = ""; alert(SAY[st]); return; }
    if (!PREVIEW) { try { localStorage.setItem("kaki_" + k.id, JSON.stringify(r)); } catch (e) {} }
    await wait; open(r, k.title, true);
  } finally { busy = false; if (cfg) drawBtn(); }
});
close.addEventListener("click", () => { ov.className = ""; if (cfg) drawBtn(); });
async function check() {
  if (PREVIEW) { start(DEF); return; }
  try {
    const r = await fetch("https://firestore.googleapis.com/v1/projects/kakigawatei-franchise/databases/(default)/documents/kakiapp_settings/season", { cache: "no-store" });
    if (r.status === 404) { stop(); return; }
    if (!r.ok) return;
    await syncClock();
    const f = (await r.json()).fields || {}, sv = k => (f[k] && f[k].stringValue) || "", bv = k => !!(f[k] && f[k].booleanValue === true), t = today();
    if (!(bv("on") && sv("from") && sv("until") && t >= sv("from") && t <= sv("until"))) { stop(); return; }
    let kuji = null; try { kuji = sv("kuji") ? JSON.parse(sv("kuji")) : null; } catch (e) { console.warn("season kuji", e); }
    const c = { greet: sv("greet"), btn: sv("btn") || DEF.btn, sun: bv("sun"), kuji: goodKuji(kuji) ? kuji : null };
    ["bg_nagaoka", "bg_sendai", "chara", "kujiImg", "slip"].forEach(k => { c[k] = sv(k); });
    if (!ov.classList.contains("show")) start(c);
  } catch (e) { console.warn("season", e); }
}
check();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
})();
