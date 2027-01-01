// 柿川亭アプリ 設定（数字は全部ここで変える。アプリ本体のコードは触らない）
// 本番ではこの値をFirestoreの settings ドキュメントに移し、ノーリリースで変更できるようにする
window.KAKI_CONFIG = {
  // 1P = 1円換算
  itemCatalog: [
    { id: "topping50", name: "トッピング（50円のもの）", points: 50 },
    { id: "topping120", name: "トッピング（120円のもの）", points: 120 },
    { id: "namimori", name: "油そば 並盛", points: 850 },
    { id: "oomori", name: "油そば 大盛", points: 900 },
    { id: "tokumori", name: "油そば 特盛", points: 950 },
  ],

  // 来店ガチャ（各席QR・1日1回・ハズレなし）期待値17.5P
  visitGacha: {
    costInfo: "来店で1回無料",
    table: [
      { points: 10, rate: 0.80 },
      { points: 30, rate: 0.10 },
      { points: 50, rate: 0.07 },
      { points: 100, rate: 0.03 },
    ],
  },

  // 毎日ルーレット（来店不要・1日1回・小口P）※マス構成はmasa確認中の仮値
  roulette: {
    segments: [1, 2, 3, 5, 1, 2, 3, 10],
  },

  // ログインボーナス（仮値）
  loginBonus: { points: 1 },

  // 来店判定（GPS）: 店舗リスト。新店はここに1行足す。半径はメートル
  // hours＝来店チェックインを受け付ける営業時間（masa 決定 2026-11-11「食べていない人の来店ポイントは不正」）。days は 0=日 1=月 … 6=土。
  // 受付は開店 checkinGrace.before 分前〜閉店 checkinGrace.after 分後。🟥 Firestore ルール（storeOpen）にも同じ時間が書いてある＝変えるときは両方を同じ日に直す。正典 kakigawatei-aeo/entity_dictionary.md
  stores: [
    { id: "nagaoka", name: "柿川亭 長岡本店", lat: 37.443615, lng: 138.849167, radius: 50,  // 南町1-10-16（公式サイト住所・国土地理院ジオコーダ）。半径 150→50m（masa 2026-11-11 13:27「距離50mにして」）
      hours: [{ days: [0, 1, 2, 3, 4, 5, 6], open: "11:00", close: "14:30" }, { days: [0, 1, 2, 3, 4, 5, 6], open: "17:00", close: "20:00" }] },   // 不定休＝曜日の制限なし
    { id: "sendai", name: "柿川亭 仙台連坊店", lat: 38.251450, lng: 140.889099, radius: 80,  // 仙台市若林区連坊小路81 熊谷ビル103（公式サイト住所・国土地理院ジオコーダ 2026-09-03）
      hours: [{ days: [0, 2, 3, 4, 5, 6], open: "11:00", close: "14:15" }, { days: [2, 4, 5, 6], open: "18:00", close: "23:00" }] },   // 火木金土 昼夜・水日 昼のみ・月曜定休（2026-10-20 店長確認）
  ],
  checkinGrace: { before: 15, after: 30 },
  // 混み具合カード「いまの○○」（ホーム上部・2026-12-03 masa 案A）。店ごとに1行＝この表だけ直せば店を足せる。enabled:true の店だけカードを出す
  // doc＝Firestore kakiapp_settings/<doc>（店のカメラ判定が書く・読むのは誰でも・書くのは運営だけ）。hours＝カメラ判定が動いている時間（外は「営業時間外」）
  // staleMin 分より古い・health が ok でない時は「いまは分かりません」（間違った色を出さない）
  // 色＝人数の合計（カウンター＋小上がり）yellow 未満🟢／yellow 以上🟡／red 以上🔴・お待ちがある or 席が全部埋まっていたら🔴。小上がりの人数が届かない時は1卓 perTable 人で数える
  crowdStores: [
    { storeId: "nagaoka", name: "長岡本店", doc: "crowd_nagaoka", enabled: true, counterMax: 6, tables: 2, perTable: 3, staleMin: 5, yellow: 6, red: 12,
      openText: "11:00〜14:30／17:00〜20:00",
      closedDays: ["2027-01-01", "2027-01-02"],   // 店の休みの日（YYYY-MM-DD）。その日は終日「本日はお休みです」。店のカメラ側（Pi の closed_days.txt）にも同じ日を入れる
      hours: [{ days: [0, 1, 2, 3, 4, 5, 6], open: "10:50", close: "14:50" }, { days: [0, 1, 2, 3, 4, 5, 6], open: "16:50", close: "20:45" }] },
    // 仙台連坊店（カメラ設置済み・営業時間と席数は未確認＝確かめてから enabled:true にする）
    // { storeId: "sendai", name: "仙台連坊店", doc: "crowd_sendai", enabled: false, counterMax: ?, tables: ?, perTable: 3, staleMin: 5, yellow: ?, red: ?, openText: "", hours: [] },
  ],
  // 公式サイト・インスタ（マイページ下の「公式サイト・Instagram」・2026-10-18 お客様の要望）。店ごとのインスタは id で stores と対応
  links: {
    site: "https://kakigawatei.com/",
    instagram: [
      { id: "nagaoka", name: "長岡本店", url: "https://www.instagram.com/kakigawatei/" },
      { id: "sendai", name: "仙台連坊店", url: "https://www.instagram.com/kakigawatei_sendai/" },
    ],
    // Google の口コミを書くページ（ビジネスプロフィール「クチコミを依頼」の短縮リンク・2026-10-18 確認。
    // 長岡本店→placeid ChIJgd_jur-p9V8RXvNCeL8Sz6Q／仙台連坊店→ChIJoz_RSQApil8RGBDSGZENxnE）。
    // 🟥口コミの見返りにポイント・特典は出さない（Google の決まりで禁止）
    googleReview: [
      { id: "nagaoka", name: "長岡本店", url: "https://g.page/r/CV7zQni_Es-kEBM/review" },
      { id: "sendai", name: "仙台連坊店", url: "https://g.page/r/CRgQ0hmRDcZxEBM/review" },
    ],
  },
  // 開発用: trueにするとGPS判定を常に成功させる
  devSkipGeo: false,

  // visitPoints＝来店1回ごとに固定でつくP（ガチャとは別・2026-09-16 masa決定: 見習い1/常連5/猛者10/油神10）
  // ランク（累計来店数）名称はたたき台。bonus＝そのランクに上がった瞬間に1回だけ入るポイント（2026-09-10 masa「ランクアップボーナス」・masa決定 2026-09-10 12:50: 100/150/250/350/500）
  ranks: [
    { id: "bronze", name: "油そば見習い", minVisits: 0, badge: "assets/badge_bronze.png", visitPoints: 1 },
    { id: "silver", name: "常連", minVisits: 5, badge: "assets/badge_silver.png", bonus: 100, visitPoints: 5 },
    { id: "gold", name: "猛者", minVisits: 15, badge: "assets/badge_gold.png", bonus: 150, visitPoints: 10 },
    { id: "rainbow", name: "油神", minVisits: 40, badge: "assets/badge_rainbow.png", bonus: 250, visitPoints: 10 },
    { id: "king", name: "伝説の油神", minVisits: 100, badge: "assets/badge_king.png", bonus: 350, visitPoints: 10 },   // 2026-09-03 masa「伝説の〇〇／至高の〇〇がいい」
    { id: "founder", name: "血液が米油", minVisits: 200, badge: "assets/badge_founder.png", bonus: 500, visitPoints: 10 },  // masa案 2026-09-03
  ],

  // 学校対抗 来店バトル（masa 決定 2026-09-21）: 第0回＝お試し（10/15〜10/31・エントリー10/22まで・報酬少なめ。2026-10-07 masa 🇨 で後ろ倒し）、第1回＝11月から本番・以後毎月・エントリーは月末まで。
  // 報酬の対象＝そのシーズンに来店1回以上（登録だけでは出ない）。数字は admin の「シーズン設定」（Firestore kakiapp_settings/teamBattle）で月ごとに上書きできる
  teamBattle: {
    seasons: { "2026-10": { round: 0, trial: true, start: "2026-10-15", entryUntil: "2026-10-22", rewards: { r1: 50, r2: 0, r3: 0, mvp: 0 } } },
    firstRealMonth: "2026-11",
    defaultRewards: { r1: 200, r2: 100, r3: 50, mvp: 50 },
    defaultEntryDay: 15,   // 2026-11-01 masa 🇦: 本番の月のエントリー締切＝15日（それ以降に入った人はその月のごほうび対象外）
    minMembersForRank: 2,
  },

  // 友だち紹介キャンペーン（masa 決定 2026-10-08）: 紹介された人が初めて来店ガチャを回したら、紹介した人・された人の両方に points。
  // 紹介した人がもらえるのは maxPerReferrer 人まで。期間＝from〜until（日本時間・サーバー時刻）。from は登録日の下限（それより前からの会員は「紹介された」にならない）
  // 🟥 until を延ばすときは Firestore ルール（kakiapp_referrals の期限）も同じ日に直す
  referral: { from: "2026-10-08", until: "2026-10-31", points: 50, maxPerReferrer: 10 },

  // Google マップの口コミへの案内（masa 決定 2026-11-15）。ポイントは付けない・見返りを匂わせない（Google 規約）。
  // places＝店の口コミ入力画面 https://search.google.com/local/writereview?placeid=<ID> の Place ID（Google 検索の店パネルから取得・2026-11-15。writereview が正しい店に開くことを確認）。無い店は出さない。
  // A＝みんなの一杯の投稿直後のシート（11/15 作り変え。afterMin は廃止・未使用）・店ごとに maxPerStore 回まで・gapDays 日あける・「もう書いた」で以後出さない）／B＝みんなの一杯の投稿後のボタン
  googleReview: {
    afterMin: 30, maxPerStore: 3, gapDays: 14,
    places: { nagaoka: "ChIJgd_jur-p9V8RXvNCeL8Sz6Q", sendai: "ChIJoz_RSQApil8RGBDSGZENxnE" },
  },

  // みんなの一杯（写真の掲示板・masa 決定 2026-09-21／2026-10-08 確認）: その日に来店チェックインした人だけ・1日1投稿・投稿で points（1日1回）。
  // maxChars＝ひとことの文字数（🟥 Firestore ルールの text.size() <= 30 と揃える）。hideAfterReports＝この数の通報で自動的に見えなくなる（admin で表示に戻せる）
  // ngWords＝投稿できない言葉（ひとこと・ニックネーム）。masa が足したいときはここに1語ずつ足す（ひらがな・カタカナは別々に書く）
  board: {
    points: 15, igBonus: 5, maxChars: 30, hideAfterReports: 2,   // 2026-11-14 masa 🇦: 投稿 15P＋インスタ紹介OK で +5P（計 20P）
    // 投稿回数の称号（masa 2026-11-15）。n＝その回数の投稿で取れる。ポイントは付けない。口コミとは無関係
    titles: [{ n: 1, name: "はじめの一杯" }, { n: 5, name: "一杯の常連" }, { n: 10, name: "一杯の語り部" }, { n: 30, name: "一杯の伝道師" }],
    ngWords: ["死ね", "しね", "殺す", "ころす", "うんこ", "セックス", "ちんこ", "まんこ", "バカ", "ばか", "アホ", "あほ", "キモい", "きもい"],
  },
};
