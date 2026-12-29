// Play Console のリリース準備の画面に AAB を渡す（Mac Chrome 9224）
// node play_attach.mjs <AAB の絶対パス> <"17 (1.0.16)">
// ファイル選択の窓を横取り → アップロードのボタンを実クリック → setFileInputFiles
const base = "http://127.0.0.1:9224"; const sleep = ms => new Promise(r => setTimeout(r, ms));
const [FILE, REL] = process.argv.slice(2);
setTimeout(() => { console.log("HARD_TIMEOUT"); process.exit(9); }, 560000);
const list = await (await fetch(base + "/json/list")).json();
const t = list.find(x => x.type === "page" && /\/releases\/\d+\/prepare/.test(x.url)); if (!t) { console.log("NO_TAB"); process.exit(2); }
await fetch(base + "/json/activate/" + t.id);
const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const pend = new Map(); let chooser = null;
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === "Page.fileChooserOpened") chooser = m.params; if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}, ms = 20000) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ error: "timeout " + method }); } }, ms); });
const ev = async x => (await send("Runtime.evaluate", { expression: x, returnByValue: true })).result?.result?.value;
await new Promise(r => ws.onopen = r);
await send("Page.enable"); await send("Runtime.enable");
await send("Page.setInterceptFileChooserDialog", { enabled: true });
const pos = JSON.parse(await ev(`(()=>{const b=[...document.querySelectorAll('button,[role=button]')].find(x=>{const t=(x.innerText||'').trim();return x.offsetParent&&t.length<25&&/アップロード$/.test(t)&&!/App Bundle/.test(t)});if(!b)return '{}';b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return JSON.stringify({x:r.x+r.width/2,y:r.y+r.height/2})})()`) || "{}");
console.log("pos", JSON.stringify(pos)); if (!pos.x) process.exit(4);
for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: pos.x, y: pos.y, button: "left", clickCount: 1 });
for (let i = 0; i < 20 && !chooser; i++) await sleep(500);
if (!chooser) { console.log("NO_CHOOSER"); process.exit(3); }
const r = await send("DOM.setFileInputFiles", { files: [FILE], backendNodeId: chooser.backendNodeId });
console.log("set", JSON.stringify(r.error || "ok"));
await send("Page.setInterceptFileChooserDialog", { enabled: false });
for (let i = 0; i < 100; i++) {
  await sleep(5000);
  const s = await ev("document.body.innerText") || "";
  if (s.includes(REL)) { console.log("DONE", REL); break; }
  const m = s.match(/エラー[^\n]*/); if (m) { console.log("STATE", m[0]); break; }
}
ws.close(); process.exit(0);
