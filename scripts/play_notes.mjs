// Play のリリース準備の画面にリリースノートを入れる: node play_notes.mjs <文のファイル>
import fs from "node:fs";
const base = "http://127.0.0.1:9224"; const txt = fs.readFileSync(process.argv[2], "utf8").replace(/\r/g, "").trim();
const t = (await (await fetch(base + "/json/list")).json()).find(x => /\/releases\/\d+\/prepare/.test(x.url));
const ws = new WebSocket(t.webSocketDebuggerUrl); let n = 0; const P = {}; ws.onmessage = e => { const m = JSON.parse(e.data); P[m.id]?.(m.result) };
const q = (method, params = {}) => new Promise(r => { P[++n] = r; ws.send(JSON.stringify({ id: n, method, params })) });
await new Promise(r => ws.onopen = r); setTimeout(() => { console.log("timeout"); process.exit(1) }, 30000);
const ev = async x => (await q("Runtime.evaluate", { expression: x, returnByValue: true })).result.value;
console.log("focus", await ev(`(()=>{const a=document.querySelector('textarea[aria-label="リリースノート"]');if(!a)return 'none '+[...document.querySelectorAll('textarea')].map(a=>a.getAttribute('aria-label')).join();a.scrollIntoView({block:'center'});a.focus();a.select();return 'ok old='+a.value})()`));
await q("Input.insertText", { text: `<ja-JP>\n${txt}\n</ja-JP>` });
await new Promise(r => setTimeout(r, 3000));
console.log(await ev(`document.querySelector('textarea[aria-label="リリースノート"]').value+' ## '+[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim()+(b.disabled?'(off)':'')).slice(-4).join('|')+' ## '+[...document.querySelectorAll('input')].map(i=>i.value).filter(Boolean).join('|')+' ## '+(document.body.innerText.match(/リリースノート: \\d+[^\\n]*|エラー[^\\n]*/g)||[]).join('|')`));
process.exit(0);
