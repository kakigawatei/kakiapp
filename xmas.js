/* クリスマス（ホームの上の絵・2026-12-11 masa）。scripts/build_xmas.py で作る。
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
const warmMessages = [
  "寒い夜も、あったかい灯りを。\nいつも柿川亭をありがとう。",
  "雪の降る帰り道、\nあなたの心まであたたかく\nなりますように。",
  "今年もたくさんの一杯を\nご一緒できて幸せでした。\n素敵なクリスマスを。",
  "忙しい年末の合間に、\nほっとひと息つける\n夜になりますように。",
  "冬の夜に、やさしい光を。\nメリークリスマス。"
];
let msgIdx = 0;

function resize() {
  const rect = heroCard.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);

// 雪
const flakes = Array.from({ length: 42 }, () => ({
  x: Math.random() * 400,
  y: Math.random() * 250,
  r: 0.9 + Math.random() * 1.9,
  vy: 0.25 + Math.random() * 0.55,
  vx: -0.18 + Math.random() * 0.36,
  phase: Math.random() * Math.PI * 2,
  a: 0.45 + Math.random() * 0.48
}));

// キラキラ星くず（ソリの後ろに舞う）
const sparkles = [];

// 屋根＆庇のイルミネーション位置
const lights = [];
for (let i = 0; i < 7; i++) {
  const t = i / 6;
  lights.push({ x: 0.42 + t * 0.255, y: 0.47 - t * 0.125, p: i * 0.6, warm: i % 2 === 0 });
}
for (let i = 1; i < 7; i++) {
  const t = i / 6;
  lights.push({ x: 0.675 + t * 0.30, y: 0.345 + t * 0.09, p: (i + 7) * 0.6, warm: i % 2 === 1 });
}
for (let i = 0; i < 8; i++) {
  const t = i / 7;
  lights.push({ x: 0.505 + t * 0.365, y: 0.575, p: i * 0.8 + 1.2, warm: true });
}

// サンタ＆プレゼント
let santa = null;
let gift = null;

function spawnSanta(immediateDrop = false) {
  const w = heroCard.clientWidth;
  const h = heroCard.clientHeight;
  santa = {
    x: -75,
    y: h * 0.21,
    vx: 0.82,
    dropped: false,
    dropX: immediateDrop ? w * 0.38 : w * (0.30 + Math.random() * 0.24)
  };
}

function dropGift(x, y) {
  gift = {
    x,
    y,
    vy: 0.40,
    sway: 0,
    landed: false,
    bounce: 0,
    life: 0
  };
  giftHint.classList.add('show');
}

// 起動してすぐ可愛いサンタ登場


// 4芒星を描くヘルパー
function drawStar4(cx, cy, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.fill();
  ctx.restore();
}

// 角丸四角ヘルパー
function roundRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// 絵本風の可愛いサンタ＆トナカイ
function drawSanta(x, y, t) {
  const bob = Math.sin(t * 0.0055) * 3.2;
  const tilt = Math.cos(t * 0.0055) * 0.04;
  const gallop = Math.sin(t * 0.017);
  const wave = Math.sin(t * 0.011);

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(tilt);
  ctx.scale(0.92, 0.92);

  // やわらかな光のオーラ
  const aura = ctx.createRadialGradient(8, -4, 4, 8, -4, 58);
  aura.addColorStop(0, 'rgba(255, 238, 190, 0.34)');
  aura.addColorStop(0.6, 'rgba(255, 220, 150, 0.10)');
  aura.addColorStop(1, 'rgba(255, 220, 150, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(8, -4, 58, 0, Math.PI * 2);
  ctx.fill();

  // ===== 1. 手綱（奥） =====
  ctx.strokeStyle = 'rgba(247, 214, 130, 0.85)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-4, -5);
  ctx.quadraticCurveTo(14, 4, 34, -5);
  ctx.stroke();

  // ===== 2. ソリに積んだプレゼント袋＆小箱 =====
  // クリーム色のふわふわ袋
  ctx.fillStyle = '#f6e7c8';
  ctx.strokeStyle = '#c8aa7a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(-34, -10, 11, 10, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 袋の口
  ctx.beginPath();
  ctx.moveTo(-39, -18);
  ctx.quadraticCurveTo(-36, -24, -32, -20);
  ctx.quadraticCurveTo(-29, -23, -28, -17);
  ctx.closePath();
  ctx.fill();
  // 袋の赤いリボン
  ctx.strokeStyle = '#d93829';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-39, -17);
  ctx.lineTo(-29, -16);
  ctx.stroke();

  // ぴょこんと見える緑のプレゼント箱
  ctx.save();
  ctx.translate(-24, -16);
  ctx.rotate(0.18);
  roundRectPath(-5, -5, 10, 9, 2);
  ctx.fillStyle = '#3b8c52';
  ctx.fill();
  ctx.fillStyle = '#f8d778';
  ctx.fillRect(-1.2, -5, 2.4, 9);
  ctx.fillRect(-5, -1.2, 10, 2.4);
  ctx.restore();

  // ===== 3. 可愛いサンタさん =====
  ctx.save();
  ctx.translate(-12, -11);

  // ふっくら赤い体
  ctx.fillStyle = '#e03a2f';
  ctx.beginPath();
  ctx.ellipse(0, 5, 10.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 白いふわふわベルト＆ボタン風ファー
  ctx.fillStyle = '#fffaf2';
  ctx.beginPath();
  ctx.ellipse(0, 2, 10.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 手を振る右腕（元気にちょこちょこ動く）
  ctx.save();
  ctx.translate(6, 0);
  ctx.rotate(-0.65 + wave * 0.28);
  ctx.strokeStyle = '#e03a2f';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(7, -6);
  ctx.stroke();
  // 袖の白いファー
  ctx.fillStyle = '#fffaf2';
  ctx.beginPath();
  ctx.arc(6.5, -5.5, 2.8, 0, Math.PI * 2);
  ctx.fill();
  // 白いミトン手
  ctx.fillStyle = '#ffe2cc';
  ctx.beginPath();
  ctx.arc(8.5, -7.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // まんまるお顔
  ctx.fillStyle = '#ffe3cc';
  ctx.beginPath();
  ctx.arc(1, -6, 8.2, 0, Math.PI * 2);
  ctx.fill();

  // ぽわっとピンクのほっぺ
  ctx.fillStyle = 'rgba(255, 130, 145, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-2.5, -4.5, 2.3, 1.5, 0, 0, Math.PI * 2);
  ctx.ellipse(5.8, -4.5, 2.3, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // ふわふわモコモコの白いおヒゲ
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-2.2, -0.5, 4.2, 0, Math.PI * 2);
  ctx.arc(2.0, 0.8, 4.6, 0, Math.PI * 2);
  ctx.arc(6.0, -0.6, 3.8, 0, Math.PI * 2);
  ctx.arc(1.8, -2.0, 4.0, 0, Math.PI * 2);
  ctx.fill();

  // 可愛い口ヒゲ
  ctx.fillStyle = '#fffdf8';
  ctx.beginPath();
  ctx.ellipse(-0.4, -3.1, 3.1, 1.6, -0.2, 0, Math.PI * 2);
  ctx.ellipse(4.4, -3.1, 3.1, 1.6, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // にっこり笑顔の目（^ ^）
  ctx.strokeStyle = '#4a2b20';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-1.6, -6.5, 1.7, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4.8, -6.5, 1.7, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // ちょこんと丸いピンクのお鼻
  ctx.fillStyle = '#ff9b9b';
  ctx.beginPath();
  ctx.arc(2.0, -4.6, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // 赤い三角帽子（ふわっと後ろへ）
  ctx.fillStyle = '#e03a2f';
  ctx.beginPath();
  ctx.moveTo(-6.5, -10.5);
  ctx.quadraticCurveTo(-2, -22, 6, -15);
  ctx.quadraticCurveTo(0, -18, -11, -13 + wave * 1.1);
  ctx.quadraticCurveTo(-8, -12, -6.5, -10.5);
  ctx.fill();
  // 帽子のメイン山
  ctx.beginPath();
  ctx.moveTo(-6.8, -10.2);
  ctx.quadraticCurveTo(-1, -21, 7.2, -10.5);
  ctx.closePath();
  ctx.fill();

  // 帽子の白いふわふわフチ
  ctx.fillStyle = '#ffffff';
  for (let i = -6; i <= 7; i += 3.2) {
    ctx.beginPath();
    ctx.arc(i, -10.4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // 揺れる白いポンポン
  ctx.beginPath();
  ctx.arc(-11.5, -12.5 + wave * 1.2, 3.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // サンタ終了

  // ===== 4. 絵本風の赤いソリ本体（サンタの下半分を包む） =====
  // そりの刃（金色のランナー）
  ctx.strokeStyle = '#f8d778';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-40, 11);
  ctx.lineTo(4, 11);
  ctx.quadraticCurveTo(13, 11, 14, 4);
  ctx.quadraticCurveTo(14.5, 0, 10.5, 0);
  ctx.stroke();
  // ランナーの支柱
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-31, 5);
  ctx.lineTo(-31, 11);
  ctx.moveTo(-5, 5);
  ctx.lineTo(-5, 11);
  ctx.stroke();

  // ソリ本体の深紅グラデーション
  const sledGrad = ctx.createLinearGradient(0, -10, 0, 8);
  sledGrad.addColorStop(0, '#e34234');
  sledGrad.addColorStop(1, '#9e1f18');
  ctx.fillStyle = sledGrad;
  ctx.beginPath();
  ctx.moveTo(-41, -7);
  ctx.quadraticCurveTo(-45, 7, -28, 7);
  ctx.lineTo(1, 7);
  ctx.quadraticCurveTo(10, 7, 11, -3);
  ctx.quadraticCurveTo(3, -1, -2, -6);
  ctx.lineTo(-22, -5);
  ctx.quadraticCurveTo(-30, -13, -41, -7);
  ctx.closePath();
  ctx.fill();

  // ソリの金色トリム
  ctx.strokeStyle = '#fae08c';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // ソリ側面の小さな星飾り
  drawStar4(-16, 1, 3.2, '#fff0b3', 0.95);

  // ===== 5. 可愛いちびトナカイさん =====
  ctx.save();
  ctx.translate(39, -3);

  // 後ろ足（パタパタ動く）
  ctx.strokeStyle = '#8f5530';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, 4);
  ctx.lineTo(-12 - gallop * 3.5, 11 + Math.abs(gallop) * 1.5);
  ctx.moveTo(-4, 4);
  ctx.lineTo(-7 + gallop * 3.5, 12);
  ctx.stroke();

  // 前足（元気に駆ける）
  ctx.beginPath();
  ctx.moveTo(6, 3);
  ctx.lineTo(12 + gallop * 4, 10 - gallop * 1.5);
  ctx.moveTo(3, 4);
  ctx.lineTo(7 - gallop * 3.5, 12);
  ctx.stroke();

  // 白いふわふわしっぽ
  ctx.fillStyle = '#fff5e6';
  ctx.beginPath();
  ctx.arc(-12, -1, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 丸っこいキャラメルブラウンの体
  const deerGrad = ctx.createLinearGradient(0, -8, 0, 8);
  deerGrad.addColorStop(0, '#c98452');
  deerGrad.addColorStop(1, '#9b5c34');
  ctx.fillStyle = deerGrad;
  ctx.beginPath();
  ctx.ellipse(-1, 1, 11.5, 7.2, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // クリーム色のお腹
  ctx.fillStyle = '#f5dfc4';
  ctx.beginPath();
  ctx.ellipse(0, 4.5, 6.8, 3.0, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // なびく赤いマフラー
  ctx.fillStyle = '#e03a2f';
  ctx.beginPath();
  ctx.moveTo(3, -3);
  ctx.quadraticCurveTo(-4, -5 + wave * 2.2, -10, -2 + wave * 2.5);
  ctx.lineTo(-9, 1.5 + wave * 2.2);
  ctx.quadraticCurveTo(-2, -1, 4, 0.5);
  ctx.closePath();
  ctx.fill();
  // 首輪部分
  ctx.strokeStyle = '#e03a2f';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(3, -4);
  ctx.lineTo(9, -1);
  ctx.stroke();
  // 金色の鈴
  ctx.fillStyle = '#ffe07d';
  ctx.beginPath();
  ctx.arc(8.5, 0.8, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // やさしいツノ（左右）
  ctx.strokeStyle = '#6b4024';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // 左ツノ
  ctx.moveTo(8, -14);
  ctx.lineTo(5, -21);
  ctx.moveTo(6.5, -17.5);
  ctx.lineTo(3, -18.5);
  ctx.moveTo(6, -19);
  ctx.lineTo(8.5, -21);
  // 右ツノ
  ctx.moveTo(12, -14);
  ctx.lineTo(14, -21);
  ctx.moveTo(13, -17.5);
  ctx.lineTo(16.5, -18.5);
  ctx.moveTo(13.2, -19);
  ctx.lineTo(11, -21);
  ctx.stroke();

  // ぴょこんと丸い耳
  ctx.fillStyle = '#b97445';
  ctx.beginPath();
  ctx.ellipse(4.5, -12.5, 3.6, 2.2, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5c2b8';
  ctx.beginPath();
  ctx.ellipse(4.8, -12.3, 2.0, 1.1, -0.6, 0, Math.PI * 2);
  ctx.fill();

  // ちびキャラ風の大きめ丸顔
  ctx.fillStyle = '#c98452';
  ctx.beginPath();
  ctx.arc(11.5, -9, 7.6, 0, Math.PI * 2);
  ctx.fill();
  // クリーム色の口まわり
  ctx.fillStyle = '#f5dfc4';
  ctx.beginPath();
  ctx.ellipse(15.2, -7.2, 4.4, 3.5, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // つぶらな黒目＋白いハイライト
  ctx.fillStyle = '#2b1810';
  ctx.beginPath();
  ctx.arc(12.2, -10.2, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(12.8, -10.9, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // ぽわっとピンクのほっぺ
  ctx.fillStyle = 'rgba(255, 130, 145, 0.55)';
  ctx.beginPath();
  ctx.ellipse(10.2, -7.2, 2.1, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // ほんのり光る真っ赤な鼻！
  const noseGlow = ctx.createRadialGradient(19.2, -8.2, 0.5, 19.2, -8.2, 8);
  noseGlow.addColorStop(0, 'rgba(255, 90, 80, 0.85)');
  noseGlow.addColorStop(1, 'rgba(255, 90, 80, 0)');
  ctx.fillStyle = noseGlow;
  ctx.beginPath();
  ctx.arc(19.2, -8.2, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(19.0, -8.2, 2.8, 0, Math.PI * 2);
  ctx.fill();
  // 鼻のツヤ
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(19.6, -9.0, 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // トナカイ終了
  ctx.restore(); // 全体終了
}

// 可愛いプレゼント（落下中は小さなパラシュート付き）
function drawGift(g, t) {
  ctx.save();
  const gx = g.x + Math.sin(g.sway) * 6;
  const bounceY = g.landed ? -Math.abs(Math.sin(t * 0.006)) * 2.5 : 0;
  const gy = g.y + bounceY;
  ctx.translate(gx, gy);

  // タップしたくなる光のリング
  const pulse = 1 + Math.sin(t * 0.008) * 0.14;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 25 * pulse);
  glow.addColorStop(0, 'rgba(255, 228, 155, 0.8)');
  glow.addColorStop(1, 'rgba(255, 228, 155, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 25 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // 落下中だけ小さなパラシュート
  if (!g.landed) {
    ctx.strokeStyle = 'rgba(255, 245, 225, 0.75)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-11, -18);
    ctx.lineTo(-4, -8);
    ctx.moveTo(11, -18);
    ctx.lineTo(4, -8);
    ctx.moveTo(0, -19);
    ctx.lineTo(0, -8);
    ctx.stroke();

    ctx.fillStyle = '#fff5e6';
    ctx.beginPath();
    ctx.arc(0, -18, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e03a2f';
    ctx.beginPath();
    ctx.arc(0, -18, 12, Math.PI * 1.32, Math.PI * 1.68);
    ctx.lineTo(0, -18);
    ctx.closePath();
    ctx.fill();
  }

  // 角丸の可愛い箱
  roundRectPath(-10, -8, 20, 17, 3.5);
  ctx.fillStyle = '#d93829';
  ctx.fill();
  // フタ
  roundRectPath(-11, -10, 22, 5, 2.5);
  ctx.fillStyle = '#eb4b3c';
  ctx.fill();

  // ゴールドリボン
  ctx.fillStyle = '#fae08c';
  ctx.fillRect(-2.2, -10, 4.4, 19);
  ctx.fillRect(-10, -2, 20, 3.6);
  // 上のふっくらリボン結び
  ctx.beginPath();
  ctx.ellipse(-4.5, -12, 4.2, 2.6, -0.35, 0, Math.PI * 2);
  ctx.ellipse(4.5, -12, 4.2, 2.6, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0be52';
  ctx.beginPath();
  ctx.arc(0, -11.2, 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return { x: gx, y: gy };
}

let giftScreenPos = null;

function loop(t) {
  if (!on) { running = false; return; }
  if (t - lastT < 14) { requestAnimationFrame(loop); return; }
  lastT = t;
  const w = heroCard.clientWidth;
  const h = heroCard.clientHeight;
  ctx.clearRect(0, 0, w, h);

  // イルミネーション
  for (const l of lightsOn ? lights : []) {
    const tw = 0.55 + 0.45 * Math.sin(t * 0.0032 + l.p);
    const lx = l.x * w;
    const ly = l.y * h;
    const r = 6 + tw * 4;
    const grad = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, r);
    if (l.warm) {
      grad.addColorStop(0, `rgba(255, 244, 200, ${0.95 * tw})`);
      grad.addColorStop(0.45, `rgba(255, 196, 98, ${0.55 * tw})`);
      grad.addColorStop(1, 'rgba(255, 160, 60, 0)');
    } else {
      grad.addColorStop(0, `rgba(255, 248, 230, ${0.9 * tw})`);
      grad.addColorStop(0.45, `rgba(255, 130, 95, ${0.42 * tw})`);
      grad.addColorStop(1, 'rgba(255, 100, 70, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // キラキラ星くず更新＆描画
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const s = sparkles[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life -= 0.022;
    if (s.life <= 0) {
      sparkles.splice(i, 1);
      continue;
    }
    drawStar4(s.x, s.y, s.r * s.life, s.color, s.life * 0.9);
  }

  // サンタ移動
  if (santa) {
    santa.x += santa.vx;
    if (Math.random() < 0.45) {
      sparkles.push({
        x: santa.x - 38 + (Math.random() - 0.5) * 8,
        y: santa.y + 4 + (Math.random() - 0.5) * 12,
        vx: -0.35 - Math.random() * 0.35,
        vy: 0.1 + (Math.random() - 0.5) * 0.25,
        r: 2.5 + Math.random() * 3.0,
        life: 1,
        color: Math.random() < 0.65 ? '#ffe89e' : '#ffffff'
      });
    }
    drawSanta(santa.x, santa.y, t);
    if (!santa.dropped && santa.x >= santa.dropX) {
      santa.dropped = true;
      dropGift(santa.x - 20, santa.y + 10);
    }
    if (santa.x > w + 95) {
      santa = null;
      setTimeout(() => { if (on && !santa && !gift) spawnSanta(false); }, 8000);
    }
  }

  // プレゼント落下・待機
  if (gift) {
    gift.life += 1;
    if (!gift.landed) {
      gift.y += gift.vy;
      gift.sway += 0.04;
      if (gift.y >= h * 0.78) {
        gift.y = h * 0.78;
        gift.landed = true;
      }
    }
    giftScreenPos = drawGift(gift, t);
  } else {
    giftScreenPos = null;
  }

  // 雪
  ctx.fillStyle = '#ffffff';
  for (const f of flakes) {
    f.y += f.vy;
    f.x += f.vx + Math.sin(t * 0.0012 + f.phase) * 0.2;
    if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
    if (f.x < -4) f.x = w + 4;
    if (f.x > w + 4) f.x = -4;
    ctx.globalAlpha = f.a;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  requestAnimationFrame(loop);
}
// 控えめなオルゴール和音
function playChime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ac.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + 1.5);
    });
  } catch (_) {}
}


let opening = false;
async function openGift() {
  if (opening) return; opening = true;
  gift = null; giftHint.classList.remove("show");
  let got = 0;
  if (PGIFT) got = 50; else if (!PREVIEW && window.kakiGift) { try { got = await window.kakiGift.claim(); } catch (e) { console.warn("xmas", e); } }
  cutinMsgEl.textContent = got ? "メリークリスマス。\nサンタから " + got + "P の\nプレゼントです。" : warmMessages[msgIdx++ % warmMessages.length];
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
    start(/^https:\/\/kakigawatei\.(github\.io|com)\/[\w\/.-]+\.(jpg|webp|png)(\?v=\d+)?$/.test(u) ? u : pic());
  } catch (e) { console.warn("xmas", e); }
}
check();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
})();
