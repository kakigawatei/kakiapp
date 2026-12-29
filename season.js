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
const ov = $("div"); ov.id = "kujiOv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "おみくじ"); ov.setAttribute("aria-modal", "true");
const shake = $("img", "shake", ov), slip = $("div", "slip", ov), inn = $("div", "in", slip), close = $("button", "", ov); shake.alt = "おみくじの筒をふるアルパカ"; close.id = "kujiClose"; close.type = "button"; close.textContent = "とじる";
inn.setAttribute("role", "status");
let cfg = null, busy = false, back = null;
const okUrl = u => /^https:\/\/kakigawatei\.(github\.io|com)\/[\w\/.-]+\.(jpg|webp|png)(\?v=\d+)?$/.test(u || "") ? u : "";
const shop = () => ((PREVIEW && q.get("store")) || (typeof store !== "undefined" && store.s.lastStore)) === "sendai" ? "sendai" : "nagaoka";
const goodKuji = k => !!k && Array.isArray(k.list) && k.list.length > 0 && typeof k.title === "string" && !!k.title && k.list.every(x => x && typeof x.n === "string" && Number.isInteger(x.p) && x.p > 0 && x.p <= 100 && typeof x.w === "number" && x.w > 0) && /^kuji[0-9a-z]{1,12}$/.test(k.id || "") && Number.isInteger(k.minVisits) && k.list.every(x => !/\s/.test(x.n)) && [k.from, k.until].every(d => /^\d{4}-\d{2}-\d{2}$/.test(d || ""));
/* 記録（日付・運勢・ポイント）から紙を組み立てる。言葉は、今の設定→同梱の順に探す */
const paper = rec => { if (!rec) return null; const f = l => l.find(x => x.n === rec.n), t = (cfg && cfg.kuji && f(cfg.kuji.list)) || f(DEF.kuji.list) || {}; return { n: rec.n, p: rec.p, m: t.m, a: t.a, d: rec.d }; };
const drawn = k => paper(window.kakiKuji.drawn(k.id));
/* マイページの「おみくじの記録」。期間中は決まり（期間・条件・出やすさ）も出す */
window.kakiKujiCard = () => {
  const card = document.getElementById("kujiCard"), list = document.getElementById("kujiList"), rule = document.getElementById("kujiRule"); if (!card) return;
  const all = window.kakiKuji.all(), k = cfg && cfg.kuji, live = !!k && !["off", "clock"].includes(PREVIEW ? "ok" : window.kakiKuji.state(k));
  card.hidden = !all.length && !live; list.textContent = "";
  all.forEach(rec => { const row = $("div", "itemrow", list); $("span", "", row).textContent = rec.d.slice(0, 4) + "年　" + rec.n + "　+" + rec.p + "P"; const b = $("button", "kujiSee", row); b.type = "button"; b.textContent = "見る"; b.onclick = () => { if (!ov.parentNode) document.body.append(ov); open(paper(rec), DEF.kuji.title, false); }; });
  if (!all.length && live) $("div", "muted", list).textContent = "まだ引いていません。ホームの「" + cfg.btn + "」から引けます。";
  const md = d => d.replace(/^\d+-0?(\d+)-0?(\d+)$/, "$1/$2"), sum = live ? k.list.reduce((x, y) => x + y.w, 0) : 1;
  rule.textContent = live ? "引ける期間 " + md(k.from) + "〜" + md(k.until) + "・1人1回" + (k.minVisits ? "・来店" + k.minVisits + "回以上の方" : "") + "・無料\n" + k.list.map(x => x.n + " " + x.p + "P（" + Math.round(x.w / sum * 100) + "%）").join("／") + "\nこの企画は柿川亭が行うもので、Apple・Google は関係ありません。" : "";
};
function drawBtn() {
  const k = cfg && cfg.kuji, st = !k ? "off" : PREVIEW ? "ok" : window.kakiKuji.state(k);
  btn.hidden = st === "off" || (st === "done" && !drawn(k));
  btn.textContent = st === "done" ? "引いたおみくじを見る" : cfg.btn;
}
function start(c) {
  cfg = c;
  /* 絵が読めない時は同梱の絵 */
  const bg = okUrl(c["bg_" + shop()]) || okUrl(c.bg_nagaoka), own = "assets/season_bg_nagaoka.jpg", setBg = u => { hero.style.backgroundImage = 'url("' + u + '")'; };
  setBg(bg || own); if (bg) { const t = new Image(); t.onerror = () => { if (cfg === c) setBg(own); }; t.src = bg; }
  chara.onerror = () => { chara.onerror = null; chara.src = "assets/season_chara.webp"; }; shake.onerror = () => { shake.onerror = null; shake.src = "assets/season_kuji.jpg"; };
  chara.src = okUrl(c.chara) || "assets/season_chara.webp"; greet.textContent = c.greet; sun.hidden = !c.sun; sun.style.display = c.sun ? "" : "none";
  shake.src = okUrl(c.kujiImg) || "assets/season_kuji.jpg"; const s = okUrl(c.slip); slip.style.backgroundImage = s ? 'url("' + s + '")' : "";
  if (!box.parentNode) { hero.append(box); document.body.append(ov); }
  hero.classList.add("season"); drawBtn(); window.kakiKujiCard();
}
function stop() { if (!cfg) return; cfg = null; hero.classList.remove("season"); hero.style.backgroundImage = ""; ov.className = ""; window.kakiKujiCard(); }
function open(r, title, isNew) {
  inn.textContent = "";
  $("div", "t", inn).textContent = title; $("div", "big", inn).textContent = r.n; $("div", "m", inn).textContent = r.m || "";
  if (Array.isArray(r.a) && r.a.length) { const d = $("dl", "", inn); r.a.slice(0, 3).forEach(x => { $("dt", "", d).textContent = x[0]; $("dd", "", d).textContent = x[1]; }); }
  $("div", "p", inn).textContent = isNew ? "+" + r.p + "P" : r.p + "P 受け取りました";
  if (!isNew && r.d) $("div", "dt2", inn).textContent = r.d.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1年$2月$3日に引きました");
  if (!back) back = document.activeElement; ov.className = "show s2"; close.focus();
}
function pick(list) {
  if (PREVIEW && list[+q.get("r")] && q.get("r") !== null) return list[+q.get("r")];
  let x = Math.random() * list.reduce((s, r) => s + r.w, 0);
  for (const r of list) { x -= r.w; if (x < 0) return r; }
  return list[list.length - 1];
}
const SAY = { clock: "時計の確認ができませんでした。電波の良い所でもう一度お試しください。", visit: "おみくじは、来店が1回以上の方が引けます。お店でチェックインしてから、もう一度開いてください。", off: "おみくじの期間は終わりました。", done: "おみくじは、1人1回です。", net: "通信できませんでした。電波の良い所で、もう一度お試しください。", denied: "保存できませんでした。アプリを開き直して、もう一度お試しください。" };
btn.addEventListener("click", async () => {
  if (busy || !cfg) return; busy = true;
  const k = cfg.kuji;
  try {
    let st = PREVIEW ? "ok" : window.kakiKuji.state(k);
    if (st === "done") { const s = drawn(k); if (s) open(s, k.title, false); else alert(SAY.done); return; }
    if (st !== "ok" && st !== "clock") { alert(SAY[st]); return; }
    ov.className = "show s1";
    const r = pick(k.list), wait = new Promise(f => setTimeout(f, 1700));
    const got = PREVIEW ? { st: "ok" } : await window.kakiKuji.claim(k, r);
    await wait;
    const show = PREVIEW ? r : (got.st === "ok" || got.st === "done") && paper(window.kakiKuji.read(got.rec));
    if (show) open(show, k.title, got.st === "ok");
    else { ov.className = ""; alert(SAY[got.st] || SAY.net); }
  } catch (e) { console.warn("kuji", e); ov.className = ""; alert(SAY.net);
  } finally { busy = false; if (cfg) drawBtn(); }
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && ov.classList.contains("s2")) close.click(); });
close.addEventListener("click", () => { ov.className = ""; if (cfg) drawBtn(); if (back && back.focus) back.focus(); back = null; });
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
    if (hero.classList.contains("xmas")) return;   /* クリスマスの絵が出ている間は重ねない */
    if (!ov.classList.contains("show")) start(c);
  } catch (e) { console.warn("season", e); }
}
check();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
})();
