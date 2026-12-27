/* =====================================================================
   lp.js … トップページの「猫が歩く地図」を動かすプログラム
   全体の流れ(下の番号と、各区切りの見出し(「---- 1. 道 ----」など)が対応しています)
     0. 地図の大きさを決める   1. 道・丸・カードの位置を決める(build / layoutCards)
     2. 水彩の景色と、ホバーでにじむ色(build の中)   3. 猫の動き   4. 起動
   ■ よく変える数字
     MAP_MAX … 地図(道・猫)の目盛りの上限 / REGION_MAX … 道とカードを並べる範囲の最大幅
     PC_STRETCH … PCで道を左右に広げる倍率 / DOT_FX … 作品の丸の横位置 / SPEED … 猫の歩く速さ
     ZONE … ポーズを始める距離 / STOPS … カードの文章
   ■ 道具:Math.hypot は距離、Math.min/max は「この範囲に収める」ために使っています。
   ===================================================================== */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var map = document.getElementById('map');
  var cat = document.getElementById('cat');
  var catRot = document.getElementById('catRot'), walkImgs = catRot.querySelectorAll('.w'), poseImg = document.getElementById('pose');
  var cardsBox = document.getElementById('cards');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 0. 地図の大きさ ----
     地図は、画面の幅いっぱい(ヘッダーの左端〜右端と同じ幅)まで広がります。
     SVGの「1目盛り」は、画面の k px です。k は、幅520px相当(MAP_MAX)で止まります。
       PC(幅700px以上):k は 1.3 で固定 / スマホ:k = 地図の幅 ÷ 400(画面が細いほど小さくなる)
     道・丸・カードを並べる「範囲」は、PCでは最大 REGION_MAX px、スマホでは画面の幅の SP_REGION 割。範囲は中央に置き、その外側は景色だけになります。 */
  var LEAVE_MS = 600;    // PC:丸(・ポーズの猫)からマウスが外れて、カードが閉じるまでの待ち時間(ms)。この間に、カードの「くわしく見る」へマウスを動かせば、開いたままになります。短くすると早く閉じます
  var POSE_ROOM = 175;   // PC:丸の中心から、カードまで空けておく横の距離(px)。猫のポーズがここに入ります
  var HIT_SCALE = 1.3;   // 丸のまわりの反応エリアの大きさ(丸の半径の何倍か)。1.3 = 丸より一回り大きい範囲。数字を大きくすると、遠くからでも反応します
  var MAP_MAX = 520;
  var REGION_MAX = 1300;     // PC:道とカードを並べる範囲の最大幅(px)。大きくすると、広い画面でも道が左右に広がります
  var SP_REGION = 0.7;       // スマホ:道とカードを並べる範囲は、画面の幅の何割か(Figmaのスマホ版:390pxのうち273px=0.7)。左右に残りの余白は、景色になります
  var PC_STRETCH = 1.27;     // PC:道の左右のゆれ幅を、スマホの何倍にするか(1にすると、スマホと同じ形)
  var SP_NUM_PX = { START: 12, ME: 13, MAIL: 15 };   // スマホの、丸の中の文字の大きさ(px)。ここに書いていない作品の番号(01〜07)は16px
  var DOT_FX = { pc: { L: 0.0383, R: 0.9617 }, sp: { L: 0.114, R: 0.883 } };   // 作品の丸の横位置(範囲の幅に対する割合。左の丸 L / 右の丸 R)
  var svgEl = document.getElementById('svg');
  function isPC() { return window.matchMedia('(min-width: 700px)').matches; }   // lp.css の @media (min-width: 700px) と同じ条件
  function scale() { return Math.min(map.clientWidth, MAP_MAX) / 400; }         // 1目盛りが、画面の何pxか
  var geo = { k: 1, W: 0, Rw: 0, rx0: 0, pc: true, H: 3600 };                             // いまの地図の寸法(build が書き込みます)

  /* ---- 1. 道:本道(上から下まで)と、作品ごとの枝道 ----
     P は「道の曲がり角」。[横の位置(0〜400)、縦の位置]。横は、範囲の幅に対する割合に直して使います。 */
  var P = [[200,60],[150,170],[215,300],[270,430],[200,590],[130,750],[205,910],[280,1070],[200,1230],
           [125,1390],[200,1550],[275,1710],[200,1870],[130,2030],[205,2190],[275,2350],[200,2510],
           [130,2670],[170,2900],[240,3200],[215,3450]];
  // catmull:点のならびから、なめらかな曲線(SVGの path の d)を作る。道の形はこれで決まります
  function catmull(pts) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ',' +
           (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ',' + p2[0] + ' ' + p2[1];
    }
    return d;
  }
  function sampleOf(el) {                // 道の上の点(長さ3ごと)
    var total = el.getTotalLength(), arr = [];
    for (var s = 0; s < total; s += 3) { var q = el.getPointAtLength(s); arr.push({ x: q.x, y: q.y, l: s }); }
    var e = el.getPointAtLength(total); arr.push({ x: e.x, y: e.y, l: total });
    return { el: el, samples: arr, len: total };
  }
  var guide = document.getElementById('route-guide');
  var paths = [], main = null;           // paths[0] = 本道、paths[1...] = 枝道(build が作ります)
  // nearestIdx:道の上の点のうち、(x,y)にいちばん近いものの番号
  function nearestIdx(samples, x, y) { var best = 0, bd = 1e9; samples.forEach(function (p, k) { var dd = Math.hypot(p.x - x, p.y - y); if (dd < bd) { bd = dd; best = k; } }); return best; }
  // pointAt:道 pid の始点から距離 s 進んだ場所の座標(猫の位置の計算に使う)
  function pointAt(pid, s) {
    var sm = paths[pid].samples, f = Math.max(0, Math.min(s / 3, sm.length - 1)), i = Math.floor(f), j = Math.min(i + 1, sm.length - 1), t = f - i;
    return { x: sm[i].x + (sm[j].x - sm[i].x) * t, y: sm[i].y + (sm[j].y - sm[i].y) * t };
  }

  /* ---- 2. 立ち寄る場所(本道の上の場所と、枝道の先の作品の場所) ---- */
  /* 各場所のカードの中身。
       no=小さな番号 / ttl=題名 / txt=説明文(<br>は改行)
       pi=本道の曲がり角の番号(P の何番目の点の上に丸を置くか) / dy=そこから下へずらす量 / bend=枝道が分かれる曲がり角の番号
       big=PCで、丸もカードも大きくする / kind=カードの種類(hero・profile・contact。幅や置き方がちがう)
       thumb=[画像の横, 縦, PCでの画像の幅(%), 縦長(省略可。trueだと、台の高さを画像に合わせて伸ばす)]。画像は images-1/card-番号.jpg
       work=作品の番号(押すと work0N.html へ移動します)
       info=カードに出す「項目・内容」の組(作品ページに書いてあることだけを入れています。WORK07は作品ページに書いていないので空) */
  var STOPS = [
    { pi: 1, tag: 'START', big: true, kind: 'hero', no: 'WELCOME', ttl: '', txt: 'Figma×Claude×私<br>ポートフォリオにお越しくださり、ありがとうございます。<br>猫といっしょに、散歩しながら作品をご覧ください。' },
    { pi: 3, dy: 15, tag: 'ME', big: true, kind: 'profile', avatar: 'img/profile.png', no: 'PROFILE', ttl: '西原 和奏', txt: '看護師から、未経験でWeb制作に挑戦しています。<br>ヒューマンアカデミー銀座校で運営業務をしながら、バナー・掲示物・SNSの制作を担当しています。誰に見てもらうのかをすり合わせ、依頼のイメージに沿って、遊び心の入れ方も素材ごとに考えています。<br>LPやバナーから、サイト構築まで幅広く学び、チームで成果を出せるデザイナーを目指しています。' },
    { bend: 5,  tag: '01', work: 1, big: true, thumb: [771,400,65.9], no: 'WORK 01', ttl: '江戸川DUCKカヌークラブ ロゴ', txt: 'クラブの顔になるロゴのコンセプト提案。', info: [['使用ツール', 'Illustrator、ChatGPT(壁打ち、構成案)'], ['制作期間', '2026年9月下旬〜現在進行中(実働 約40時間)'], ['目的', 'クラブを外部に印象づける、親しみやすさとかっこよさを兼ね備えたエンブレムとなるロゴ'], ['ターゲット', '所属メンバー(中心は小学校高学年〜中学生)']] },
    { bend: 7,  tag: '02', work: 2, png: true, thumb: [771,310,85.1], no: 'WORK 02', ttl: 'ヒューマンアカデミー 友達紹介カード', txt: '表と裏がつながる、友達紹介のカード', info: [['使用ツール', 'Canva'], ['制作期間', '1日(実働 約5時間)'], ['目的', '正規品ができるまでの代替として使える、紹介カード'], ['ターゲット', '紹介制度を利用する受講生(社会人)']] },
    { bend: 9,  tag: '03', work: 3, thumb: [771,308,85.6], no: 'WORK 03', ttl: 'キャリアコンサルタント養成講座 バナー', txt: '3コースの違いが色で伝わるバナー', info: [['使用ツール', 'Illustrator、Gemini(壁打ち、構成案)'], ['制作期間', '4日(実働 約15時間)'], ['目的', '「朝・夜・終日」のコースを、一目で見分けられるバナー'], ['ターゲット', '30〜40代女性(コースごとにペルソナを設定)']] },
    { bend: 11, tag: '04', work: 4, thumb: [771,194,96.8], no: 'WORK 04', ttl: '掲示板ラベル', txt: '汽車が走る、掲示板ラベル', info: [['使用ツール', 'Illustrator、Gemini(画像生成)'], ['制作期間', '1日(実働 約4時間)'], ['目的', '通路の掲示板が「ここは掲示板だ」と一目で分かるラベル'], ['ターゲット', '校舎を利用する受講生、来校者(社会人)']] },
    { bend: 13, tag: '05', work: 5, png: true, thumb: [729,217,96.8], no: 'WORK 05', ttl: '名刺掲載用写真のレタッチ、差し替え', txt: 'カヌー選手の名刺に載せる写真の加工。', info: [['使用ツール', 'Photoshop、Illustrator'], ['制作期間', '3日(実働 約10時間)'], ['目的', '最新の艇で顔が見える写真への差し替え(名刺のデザインは変えない)'], ['ターゲット', '名刺を受け取る他のカヌー選手、スポンサー']] },
    { bend: 15, tag: '06', work: 6, png: true, thumb: [771,318,82.9], no: 'WORK 06', ttl: 'SNS運用', txt: '校舎のSNS投稿の企画・制作・運用。', info: [['使用ツール', 'Canva、ChatGPT、Gemini(企画の壁打ち)'], ['制作期間', '2026年1月中旬〜現在(1投稿あたり1〜2時間)'], ['目的', '校舎があるメリットを伝え、ターゲットに響く発信をすること'], ['ターゲット', '20代後半女性(運用開始時に指定)']] },
    { bend: 17, tag: '07', work: 7, thumb: [771,474,96.8,true], no: 'WORK 07', ttl: '校舎黒板作品・チラシ', txt: '黒板アートと、セミナー告知のチラシ。' },
    { pi: 19, tag: 'MAIL', kind: 'contact', no: 'CONTACT', ttl: 'お問い合わせ', txt: '<a href="mailto:kaya.nishihara7@gmail.com">kaya.nishihara7@gmail.com</a>' }
  ];
  var branchesG = document.getElementById('branches'), stopsG = document.getElementById('stops'), bleedsG = document.getElementById('bleeds');
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  // 丸・反応エリア・カード・にじむ色の入れ物は、最初に1回だけ作ります(位置と大きさは、build が画面の幅に合わせて決め直します)
  STOPS.forEach(function (st, i) {
    var g = document.createElementNS(NS, 'g');
    st.dot = document.createElementNS(NS, 'circle'); st.dot.setAttribute('class', 'stop-dot');
    st.num = document.createElementNS(NS, 'text');   st.num.setAttribute('class', 'stop-num'); st.num.textContent = st.tag;
    st.hit = document.createElementNS(NS, 'circle'); st.hit.setAttribute('class', 'stop-hit');
    g.appendChild(st.dot); g.appendChild(st.num); g.appendChild(st.hit); stopsG.appendChild(g);
    st.bleed = document.createElementNS(NS, 'g'); st.bleed.setAttribute('class', 'bleed'); st.bleed.setAttribute('filter', 'url(#bleedf)'); bleedsG.appendChild(st.bleed);

    var el = document.createElement('article');   // カード1枚は、それだけで意味が分かるまとまりなので <article>
    el.className = 'card' + (st.big ? ' card--big' : '') + (st.work ? ' card--work' : '') + (st.kind === 'hero' || st.kind === 'profile' ? ' card--lead' : '') + (st.kind ? ' card--' + st.kind : '');
    el.id = 'stop-' + i;
    // 見出し部分(番号+題名)。自己紹介カードは、左に見出し・右にイラストを横にならべ(.card__head)、見出しをイラストの縦の中央にそろえる
    var head = '<p class="card__no">' + st.no + '</p>' + (st.ttl ? '<h2 class="card__ttl">' + st.ttl + '</h2>' : '');   // ttl(題名)が空のカード(WELCOME)は、題名を出さない
    if (st.avatar) head = '<div class="card__head"><div class="card__headtxt">' + head + '</div><img class="card__avatar" src="' + st.avatar + '" alt="ピースサインで笑う女性のイラスト" width="420" height="505" decoding="async"></div>';
    el.innerHTML =
      (st.thumb ? '<div class="card__thumbbox' + (st.thumb[3] ? ' card__thumbbox--auto' : '') + '"><img class="card__thumb" style="--tw:' + st.thumb[2] + '%" src="images-1/card-' + pad2(st.work) + (st.png ? '.png' : '.jpg') + '" alt="" width="' + st.thumb[0] + '" height="' + st.thumb[1] + '" decoding="async"></div>' : '') +   // 薄い緑の台(card__thumbbox)の上に、画像を中央に置く。--tw=PCでの画像の幅(台の幅に対する%)   // 画像の縦横を先に伝えて、読み込み中もカードの高さが変わらないようにする
      head + '<p class="card__txt">' + st.txt + '</p>' +   // ttl(題名)が空のカード(WELCOME)は、題名を出さない
      (st.info ? '<dl class="card__info">' + st.info.map(function (r) { return '<div class="card__row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>' : '') +   // 使用ツール・制作期間・目的・ターゲット
      (st.work ? '<a class="card__more" href="work' + pad2(st.work) + '.html">くわしく見る →</a>' : '');
    // スマホ用の「×」(閉じるボタン)。PCでは CSS で隠しています
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button'; closeBtn.className = 'card__close'; closeBtn.setAttribute('aria-label', 'カードを閉じる'); closeBtn.textContent = '×';
    closeBtn.addEventListener('click', function (e) { e.stopPropagation(); closeCard(st); });   // 押したら、このカードをしまう
    el.appendChild(closeBtn);
    cardsBox.appendChild(el); st.el = el;
  });

  /* ---- 水彩の景色・にじむ色に使う道具(乱数を固定して、毎回同じ見た目にする) ---- */
  // rng:乱数のもと(同じ数字から、いつも同じ並びの乱数が出る。だから景色は毎回同じになります)
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rand = rng(11);   // build のたびに作り直します(同じ数字から、いつも同じ景色が出る)
  function pick(a) { return a[Math.floor(rand() * a.length)]; }
  // blob:中心(cx,cy)・半径r のまるい水彩のしみを1つ描く。fill=色、op=濃さ(0〜1)
  function blob(cx, cy, r, fill, op) {
    var n = 10, pts = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, rr = r * (0.72 + rand() * 0.5); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (0.8 + rand() * 0.3)]); }
    var dd = '';
    for (var j = 0; j < n; j++) {
      var p0 = pts[(j + n - 1) % n], p1 = pts[j], p2 = pts[(j + 1) % n], p3 = pts[(j + 2) % n];
      if (!j) dd = 'M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
      dd += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ',' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ',' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    var el = document.createElementNS(NS, 'path');
    el.setAttribute('d', dd + 'Z'); el.setAttribute('fill', fill); el.setAttribute('opacity', op);
    return el;
  }
  var GREENS = ['#9ccf9a', '#7fbf93', '#b5d98f', '#8ccf8f'], BLUES = ['#8fd3e8', '#7cc0e0', '#a8dcee'], YELLOWS = ['#f2d98a', '#efe3a0', '#f5cf7a'], PINKS = ['#f2b8c0', '#f5c9a8', '#f0a9b8'];
  var COLORS = [[0, [124,199,222]], [0.35, [143,208,168]], [0.65, [240,210,122]], [1, [242,169,184]]];   // 上から下へ:水色→緑→黄→ピンク
  // colorAt:地図の縦位置 y に合わせた色(上から下へ、水色→緑→黄→ピンクに少しずつ変わる)
  function colorAt(y) {
    var t = Math.max(0, Math.min(1, y / 3600));
    for (var i = 0; i < COLORS.length - 1; i++) {
      var a = COLORS[i], b = COLORS[i + 1];
      if (t <= b[0]) { var u = (t - a[0]) / (b[0] - a[0]); return a[1].map(function (v, n) { return Math.round(v + (b[1][n] - v) * u); }); }
    }
    return COLORS[COLORS.length - 1][1];
  }
  function rgb(c, k) { return 'rgb(' + c.map(function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }).join(',') + ')'; }

  /* ---- 道・丸・景色の組み立て(画面の幅が変わったときも、もう一度呼ばれます) ---- */
  function build() {
    var k = scale(), W = map.clientWidth, pc = isPC();
    var Rw = pc ? Math.min(W, REGION_MAX) : W * SP_REGION, rx0 = (W - Rw) / 2;      // 道とカードを並べる範囲(px)
    var sx = pc ? PC_STRETCH : 1, fxs = pc ? DOT_FX.pc : DOT_FX.sp;
    geo = { k: k, W: W, Rw: Rw, rx0: rx0, pc: pc, H: 3600 * k };   // H=地図の高さ(px)
    svgEl.setAttribute('viewBox', '0 0 ' + (W / k).toFixed(2) + ' 3600');
    var X = function (f) { return (rx0 + Rw * f) / k; };                // 範囲の中の割合 f(0〜1)→ 地図の目盛り
    var pts = P.map(function (p) { return [X(0.5 + (p[0] - 200) / 400 * sx), p[1]]; });   // 道の曲がり角(PCは左右に広げる)
    guide.setAttribute('d', catmull(pts));
    paths = [sampleOf(guide)]; main = paths[0];
    branchesG.textContent = '';
    rand = rng(11);

    STOPS.forEach(function (st) {
      st.rpx = pc ? 40 : (st.tag === 'MAIL' ? 22.5 : 20);                  // 丸の半径(px)。PCは全部の丸が同じ大きさ(Figma:直径80px)。スマホは直径40px(MAILだけ45px)
      st.r = st.rpx / k;
      if (st.bend != null) {            // 枝道:本道の曲がり角から、横へ分かれて、作品の丸へ(丸は、範囲の左右の端に近い所)
        var J = main.samples[nearestIdx(main.samples, pts[st.bend][0], pts[st.bend][1])];
        var left = P[st.bend][0] < 200;
        st.at = [X(left ? fxs.L : fxs.R), Math.round(J.y + (pc ? 48 : 34))];
        var dx = st.at[0] - J.x, dy = st.at[1] - J.y;
        var el = document.createElementNS(NS, 'path');
        el.setAttribute('class', 'branch');
        el.setAttribute('d', catmull([[J.x, J.y], [J.x + dx * 0.36, J.y + dy * 0.175], [J.x + dx * 0.74, J.y + dy * 0.586], [st.at[0], st.at[1]]]));
        branchesG.appendChild(el);
        var bp = sampleOf(el); bp.jl = J.l; paths.push(bp);
        st.pid = paths.length - 1; st.s = bp.len;
      } else {                          // 本道の上の場所
        var q = main.samples[nearestIdx(main.samples, pts[st.pi][0], pts[st.pi][1] + (st.dy || 0))];   // dy=曲がり角から縦にずらす量(道の上に乗せます)
        st.at = [q.x, q.y]; st.pid = 0; st.s = q.l;
      }
      // 丸と番号(番号の文字は、丸の大きさに合わせる。3文字以上の START / MAIL は小さめ)
      st.dot.setAttribute('cx', st.at[0]); st.dot.setAttribute('cy', st.at[1]); st.dot.setAttribute('r', st.r.toFixed(2));
      st.num.setAttribute('x', st.at[0]); st.num.setAttribute('y', st.at[1]);
      var fpx = pc ? 32 * (st.tag.length > 2 ? 0.75 : 1) : (SP_NUM_PX[st.tag] || 16);   // 番号の文字(NATS):PCは32px(START・MAILは24px)。スマホは、番号が16px・START 12px・ME 13px・MAIL 15px(SP_NUM_PX)
      st.num.style.letterSpacing = (pc || st.tag.length > 2) ? '.08em' : '.1em';   // 字間(Figma:8%、スマホの数字とMEは10%)
      st.num.style.fontSize = (fpx / k).toFixed(2) + 'px';
    });
    // 反応エリア(見えない円):丸の半径の HIT_SCALE 倍。ただし、いちばん近い丸との距離の半分までに収めて、隣の反応エリアと重ならないようにする
    STOPS.forEach(function (st) {
      var near = Infinity;
      STOPS.forEach(function (o) { if (o !== st) near = Math.min(near, Math.hypot(o.at[0] - st.at[0], o.at[1] - st.at[1])); });
      st.hit.setAttribute('cx', st.at[0]); st.hit.setAttribute('cy', st.at[1]);
      st.hit.setAttribute('r', Math.max(30, Math.min(st.r * HIT_SCALE, near * 0.48)).toFixed(1));
    });

    /* 水彩の景色:道・丸から離れた所に、しみを置く */
    var allPts = [];                    // 景色を置かない範囲:本道と枝道の点
    paths.forEach(function (pp) { for (var i = 0; i < pp.samples.length; i += 2) allPts.push(pp.samples[i]); });
    STOPS.forEach(function (st) { allPts.push({ x: st.at[0], y: st.at[1] }); });
    function distToRoute(x, y) { var m = 1e9; for (var i = 0; i < allPts.length; i++) { var dd = Math.hypot(allPts[i].x - x, allPts[i].y - y); if (dd < m) m = dd; } return m; }
    var inner = document.getElementById('scenery-inner'); inner.textContent = '';
    var Wu = W / k, placed = 0, tries = 0;
    while (placed < 230 && tries < 6000) {   // 景色の数。左右に広げた分、多めに置きます
      tries++;
      var x = -300 + rand() * (Wu + 600), y = 60 + rand() * 3480, r = rand();
      var need = r < 0.18 ? 70 : 54;
      if (distToRoute(x, y) < need) continue;
      var zone = y < 1100 ? 0 : y < 2300 ? 1 : 2;
      if (r < 0.18) inner.appendChild(blob(x, y, 38 + rand() * 30, pick(BLUES), 0.55));
      else if (r < 0.5) { var kk = 3 + Math.floor(rand() * 3); for (var q2 = 0; q2 < kk; q2++) inner.appendChild(blob(x + (rand() - .5) * 34, y + (rand() - .5) * 34, 13 + rand() * 12, pick(GREENS), 0.62)); }
      else if (r < 0.72) inner.appendChild(blob(x, y, 40 + rand() * 40, pick(zone === 2 ? PINKS : YELLOWS), 0.34));
      else { var ff = 5 + Math.floor(rand() * 5); for (var m = 0; m < ff; m++) inner.appendChild(blob(x + (rand() - .5) * 46, y + (rand() - .5) * 46, 3 + rand() * 3.5, pick(PINKS.concat(YELLOWS)), 0.8)); }
      placed++;
    }

    /* ホバーでにじむ水彩:丸のまわりに、上から下へ 水色→緑→黄→ピンク */
    STOPS.forEach(function (st) {
      var base = colorAt(st.at[1]), g = st.bleed;
      g.textContent = '';
      var parts = [[0, 0, 74, 1.0, .62, 0], [-30, 22, 52, 1.07, .5, .12], [32, -24, 46, .94, .5, .24], [-6, 44, 34, 1.1, .42, .36]];
      parts.forEach(function (pt) {
        var b = blob(st.at[0] + pt[0], st.at[1] + pt[1], pt[2], rgb(base, pt[3]), pt[4]);
        b.setAttribute('class', 'b'); b.style.transitionDelay = pt[5] + 's'; g.appendChild(b);
      });
      for (var n = 0; n < 7; n++) {                      // ぽつぽつとはねた色
        var an = rand() * Math.PI * 2, rr = 80 + rand() * 40;
        var sp = blob(st.at[0] + Math.cos(an) * rr, st.at[1] + Math.sin(an) * rr, 3 + rand() * 4, rgb(base, 1.04), .7);
        sp.setAttribute('class', 'b'); sp.style.transitionDelay = (.3 + rand() * .3) + 's'; g.appendChild(sp);
      }
    });
  }

  /* layoutCards:カードの位置を決める(px)。画面の幅が変わるたびに置き直します。
     ・PCの大きいカード(START・ME・01):丸の「反対側」の端にそろえて、丸と同じ高さに出す(猫が座る丸の側とは逆なので、かぶりません)
     ・作品のカード:丸のすぐ下。丸が左なら左端、右なら右端にそろえる
     ・猫のポーズは、丸の上(placePose)に出るので、カードとは上下で分かれます */
  function layoutCards() {
    var k = geo.k, W = geo.W, Rw = geo.Rw, rx0 = geo.rx0, pc = geo.pc;
    STOPS.forEach(function (st) {
      var cx0 = st.at[0] * k;
      st.el.style.width = '';                                  // いったんCSSの幅に戻す
      st.center = false;                                       // PCで「画面の縦の中央に出す」カードか(下で決めます)
      if (st.work && pc) {                                     // PCの作品カード:猫のポーズ(丸の横に出る)にかぶらないよう、画面が狭いときは幅をせまくする
        var onL0 = cx0 < rx0 + Rw / 2, allowed = onL0 ? rx0 + Rw - (cx0 + POSE_ROOM) : (cx0 - POSE_ROOM) - rx0;
        if (allowed < st.el.offsetWidth) st.el.style.width = Math.max(300, Math.floor(allowed)) + 'px';
      }
      var w = st.el.offsetWidth, h = st.el.offsetHeight, cx = st.at[0] * k, cy = st.at[1] * k, r = st.rpx, left, top, side;
      var onLeft = cx < rx0 + Rw / 2;                      // 丸が、範囲の左半分にあるか
      var pinned = onLeft ? rx0 + Rw - w : rx0;            // 丸の反対側の端にそろえたときの、カードの左端
      var clear = onLeft ? pinned >= cx + r + 12 : pinned + w <= cx - r - 12;   // その位置で、丸にかぶらないか
      if (st.kind === 'contact') {
        if (pc) { left = cx - 95 * k - w; top = cy - h / 2 - 20; side = 'L'; }                  // PC:丸の左となり
        else { left = (W - w) / 2; top = cy - r - 24 - h; side = 'above'; }                      // スマホ:丸の上
      } else if (st.work && pc && clear) {                 // PC:作品のカードは、丸の反対側の「半分」に広げる(丸が左なら右半分、右なら左半分)。縦は丸の高さの中央
        left = pinned; top = cy - h / 2; side = 'below'; st.center = true;   // side='below' は猫のポーズ用(丸の上に出る)。カードは丸の反対側なので、ポーズとはかぶりません
        top = Math.max(8, Math.min(geo.H - h - 8, top));   // 地図の上下からはみ出さない
      } else if (st.big && pc && clear) {                  // PC:START・MEの大きいカードは、丸の反対側の端、丸と同じ高さ
        left = pinned; top = cy - 40; side = onLeft ? 'R' : 'L'; st.center = true;
      } else if (st.work) {                                // スマホの作品:丸のすぐ下に、画面の中央にそろえて広げる(自己紹介のカードと同じ)
        left = (W - w) / 2; top = cy + r + 14; side = 'below';
      } else {                                             // START・ME(スマホ・細いPC):丸のすぐ下、中央
        left = (W - w) / 2; top = cy + r + (st.kind === 'profile' ? 8 : 39); side = 'below';
      }
      left = Math.max(0, Math.min(W - w, left));
      st.side = side;
      st.el.style.left = left + 'px'; st.el.style.top = top + 'px';
    });
  }

  var canHover = window.matchMedia('(hover: hover)').matches;
  function setBleed(st, on) { st.bleed.classList.toggle('on', on); }

  /* ---- 3. 猫の移動(道すじを計画して、一定の速さで歩く) ---- */
  var SPEED = 100;      // 猫の歩く速さ(1秒あたり進む距離)。小さくすると、もっとゆっくり歩きます
  var ZONE = 70;        // 領域の広さ(作品の場所までこの距離に入ったら、ポーズを始める)
  /* S = 猫の今いる場所。pid=どの道か(0=本道)、s=その道の始点からの距離、legs=これから歩く道すじ */
  var S = { pid: 0, s: 0, legs: [], dir: 1 };
  var ang = 180, last = 0, raf = 0, tgtStop = null, posedFor = null;

  // plan:猫がいまの場所から目的の場所まで歩く、道すじを決める(必要なら、分かれ道まで戻ってから枝道へ)
  function plan(pid, s, st) {          // 今いる場所から、st の場所までの道すじ(区間のならび)
    var legs = [], tp = st.pid, ts = st.s, ms = s;
    if (pid === tp) legs.push({ pid: pid, a: s, b: ts });
    else {
      if (pid !== 0) { legs.push({ pid: pid, a: s, b: 0 }); ms = paths[pid].jl; }   // 枝道にいるときは、まず分かれ道まで戻る
      if (tp === 0) legs.push({ pid: 0, a: ms, b: ts });
      else { legs.push({ pid: 0, a: ms, b: paths[tp].jl }); legs.push({ pid: tp, a: 0, b: ts }); }
    }
    return legs.filter(function (L) { return Math.abs(L.b - L.a) > 0.01; });
  }
  function adv(T, dist) {              // 道すじに沿って、dist だけ進める
    while (dist > 0 && T.legs.length) {
      var L = T.legs[0];
      if (T.pid !== L.pid) { T.pid = L.pid; T.s = L.a; }
      var dir = L.b >= T.s ? 1 : -1, rem = Math.abs(L.b - T.s);
      T.dir = dir;
      if (rem <= dist) { T.s = L.b; dist -= rem; T.legs.shift(); } else { T.s += dir * dist; dist = 0; }
    }
  }
  function remain(T) {
    if (!T.legs.length) return 0;
    var L = T.legs[0], r = Math.abs(L.b - (T.pid === L.pid ? T.s : L.a));
    for (var i = 1; i < T.legs.length; i++) r += Math.abs(T.legs[i].b - T.legs[i].a);
    return r;
  }
  // inView:その点が、いま画面の中に見えているか
  function inView(p) { var k = scale(), sy = map.getBoundingClientRect().top + p.y * k; return sy > -60 && sy < window.innerHeight + 60; }
  function skipOffscreen() {           // 猫が画面の外にいるときは、画面に入る手前の位置から歩き直す
    if (inView(pointAt(S.pid, S.s))) return;
    var T = { pid: S.pid, s: S.s, legs: S.legs.map(function (L) { return { pid: L.pid, a: L.a, b: L.b }; }), dir: S.dir };
    while (T.legs.length) { adv(T, 6); if (inView(pointAt(T.pid, T.s))) break; }
    S = T;
  }

  /* 作品の場所に入った瞬間、ポーズ(くつろぐ・毛づくろい・下から)をランダムにとる */
  var POSES = [
    { src: 'img/pose-relax.png', w: 128, h: 88 },
    { src: 'img/pose-groom.png', w: 91, h: 116 },
    { src: 'img/pose-below.png', w: 118, h: 94 }
  ];
  var curPose = null, posing = false, lastPose = -1, bag = [], walkIdx = 1, SEQ = [1, 0, 2, 0];
  function placePose() {               // ポーズは、丸の少し上に置く(カードは丸の下や反対側)。画面の外へはみ出さないようにする
    if (!posedFor || !curPose) return;
    var k = geo.k, W = geo.W, st = posedFor, x = st.at[0] * k, y = st.at[1] * k, w = curPose.w, h = curPose.h;
    var onLeft = x < geo.rx0 + geo.Rw / 2;
    var gap = w / 2 + st.rpx - 18;                       // 丸の中心から猫の中心までの横の距離(丸が大きいほど遠く)
    if (st.side === 'R') x -= gap;                       // カードが右 → 猫は丸の左(外側)
    else if (st.side === 'L') x += gap;                  // カードが左 → 猫は丸の右
    else if (st.side === 'above') { x += gap; y += 24; }   // カードが丸の上(スマホのお問い合わせ) → 猫は丸の右下(カードにかぶらない)
    else {                                                // 丸の下にカード → 猫は丸の上。作品は、道のある内側へ少しずらす
      if (st.work) x += (onLeft ? 1 : -1) * w * (geo.pc ? 0.78 : 0.35);
      y = y - st.rpx - h / 2 + (geo.pc ? -12 : 14);
    }
    x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
    poseImg.style.left = x.toFixed(1) + 'px'; poseImg.style.top = y.toFixed(1) + 'px';
  }
  // startPose:ポーズをとらせる。3つのポーズを順番をランダムにして1回ずつ使います
  function startPose(st) {
    if (posing) return;
    if (!bag.length) {                                   // 3つを1回ずつ、順番をランダムに入れ替えて使う(同じポーズが続かず、全部出る)
      bag = [0, 1, 2];
      for (var s = bag.length - 1; s > 0; s--) { var r = Math.floor(Math.random() * (s + 1)), t = bag[s]; bag[s] = bag[r]; bag[r] = t; }
      if (bag[bag.length - 1] === lastPose) { bag.unshift(bag.pop()); }
    }
    var n = bag.pop(); lastPose = n; curPose = POSES[n]; posedFor = st;
    poseImg.src = curPose.src; poseImg.width = curPose.w; poseImg.height = curPose.h;
    placePose();
    poseImg.hidden = false; poseImg.style.animation = 'none'; void poseImg.offsetWidth; poseImg.style.animation = '';
    cat.classList.add('posing'); posing = true;
  }
  function endPose() {
    posedFor = null;
    if (posing) { posing = false; poseImg.hidden = true; cat.classList.remove('posing'); }
  }
  function showWalk(i) { walkImgs.forEach(function (im, n) { im.classList.toggle('on', n === i); }); walkIdx = i; }
  function setTarget(st) {             // ホバー(タップ)した場所まで歩く
    STOPS.forEach(function (o) { if (o !== st) o.dismissed = false; });   // 別の丸を選んだら、他のカードの「自分で閉じた」印を消す
    if (posing && st !== posedFor) endPose();
    tgtStop = st;
    if (posedFor !== st) S.legs = plan(S.pid, S.s, st);
    kick();
  }

  /* centerOpenCards:PCで開いているカードを、「いま見えている画面の縦の中央」に置く(横は、丸の反対側の端のまま)。
     丸が画面の上や下の端にあっても、カードが見切れません。スクロールしても、開いている間は中央に付いてきます。
     ヘッダーの下〜画面の下を「見えている範囲」として、その真ん中にカードの中心を合わせます(カードが高すぎるときは、上をそろえる) */
  function centerOpenCards() {
    if (!geo.pc) return;
    var hdr = document.querySelector('.site-header'), top0 = hdr ? hdr.offsetHeight : 0, vh = window.innerHeight;
    var mapTop = map.getBoundingClientRect().top;
    STOPS.forEach(function (st) {
      if (!st.center || !st.el.classList.contains('on')) return;
      var h = st.el.offsetHeight, vpTop = Math.max(top0 + 8, (top0 + vh) / 2 - h / 2);   // 画面の中での、カードの上端
      st.el.style.top = (vpTop - mapTop).toFixed(1) + 'px';
    });
  }
  var centerQueued = false;
  window.addEventListener('scroll', function () {      // スクロール中は、描き替えを1コマに1回までにする
    if (centerQueued) return; centerQueued = true;
    requestAnimationFrame(function () { centerQueued = false; centerOpenCards(); });
  }, { passive: true });

  function refreshCards() {            // カードは、ホバー中なら先に出る。猫がポーズをとったときも出る
    var anyHov = STOPS.some(function (s) { return s.hov; });
    STOPS.forEach(function (st) {
      var near = !anyHov && !st.dismissed && ((posedFor === st && !canHover) || (!st.work && S.pid === 0 && !S.legs.length && Math.abs(S.s - st.s) < 150));   // dismissed=スマホで、自分で閉じたカードは、猫が近くにいても開き直さない
      st.el.classList.toggle('on', !!st.hov || near);
      if (!canHover) setBleed(st, !!st.hov || near);       // タッチ操作の端末では、タップ中・猫が着いたときににじむ
    });
    centerOpenCards();                                      // 開いたカードを、画面の縦の中央に置く
  }
  STOPS.forEach(function (st) {
    [st.hit, st.el].forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        clearTimeout(st.off); st.hov = true; setBleed(st, true); refreshCards(); setTarget(st);
      });
      el.addEventListener('mouseleave', function () {
        clearTimeout(st.off);
        // 丸からカードへ動かしても、ちらつかないための待ち時間(ms)。PCの作品は、カードが反対の端にあるので長めに待ちます。短くすると、すぐ閉じます
        st.off = setTimeout(function () { st.hov = false; setBleed(st, false); refreshCards(); }, st.work && geo.pc ? LEAVE_MS : 150);
      });
    });
    // スマホ(タッチ):タップの直前に、カードが開いていたかを覚えておく(タップすると、マウスの「ホバー」も同時に起きてしまい、あとでは判別できないため)
    st.hit.addEventListener('pointerdown', function () { st.wasOn = st.el.classList.contains('on'); });
    st.hit.addEventListener('click', function () {
      if (!canHover && st.wasOn) { closeCard(st); return; }            // スマホ:開いているカードの丸をもう一度タップ → カードをしまう(アコーディオン)
      if (!canHover) STOPS.forEach(function (o) { if (o !== st && o.el.classList.contains('on')) closeCard(o); });   // スマホ:ひとつ開いたら、ほかのカードはしまう
      if (st.work && (canHover || posedFor === st)) goWork(st.work);   // マウス操作のPCは、丸を押すとすぐ作品ページへ。タッチ操作は、猫が着いたあとで丸を押すと作品ページへ
      else { st.dismissed = false; st.hov = true; setBleed(st, true); setTarget(st); }
    });
  });
  // closeCard:カードをしまう(スマホ)。dismissed=自分で閉じた印(猫が近くにいても、開き直さない)
  function closeCard(st) { clearTimeout(st.off); st.hov = false; st.dismissed = true; setBleed(st, false); refreshCards(); }
  // スマホ:地図の何もない所をタップしても、開いているカードをしまう(カードの中・丸・ポーズの猫のタップは除く)
  map.addEventListener('click', function (e) {
    if (canHover || e.target.closest('.card, .stop-hit, #pose')) return;
    STOPS.forEach(function (o) { if (o.el.classList.contains('on')) closeCard(o); });
  });
  // ポーズの猫の上にマウスがあるときも、その場所にいる扱い(丸の反応エリアから猫へ動かしても、カードが閉じない)
  poseImg.addEventListener('mouseenter', function () { if (posedFor) { clearTimeout(posedFor.off); posedFor.hov = true; setBleed(posedFor, true); refreshCards(); } });
  poseImg.addEventListener('mouseleave', function () {
    var st = posedFor; if (!st) return;
    clearTimeout(st.off);
    st.off = setTimeout(function () { st.hov = false; setBleed(st, false); refreshCards(); }, st.work && geo.pc ? LEAVE_MS : 150);
  });
  poseImg.addEventListener('click', function () { if (posedFor && posedFor.work) goWork(posedFor.work); });   // ポーズの猫を押しても、作品ページへ
  function goWork(no) { location.href = 'work' + (no < 10 ? '0' : '') + no + '.html'; }

  // frame:1コマごとの処理(猫を少し進める → 向きを変える → カードを出す)。画面の更新のたびに呼ばれます
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now;
    var wasMoving = S.legs.length > 0;
    if (wasMoving) {
      if (reduce) { S.legs.forEach(function (L) { S.pid = L.pid; S.s = L.b; }); S.legs = []; }
      else { skipOffscreen(); adv(S, SPEED * dt); }
    }
    var k = scale(), p = pointAt(S.pid, S.s);
    var da = 0;
    if (wasMoving) {                                             // 進む向きに、猫の頭を向ける
      var p0 = pointAt(S.pid, S.s - S.dir * 4), p1 = pointAt(S.pid, S.s + S.dir * 4);
      var target = Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI + 90;
      da = ((target - ang + 540) % 360) - 180; ang += da * (reduce ? 1 : 1 - Math.exp(-dt / 0.14));
    }
    cat.style.transform = 'translate(' + (p.x * k).toFixed(1) + 'px,' + (p.y * k).toFixed(1) + 'px)';
    catRot.style.transform = 'rotate(' + ang.toFixed(1) + 'deg) scale(' + (geo.pc ? 1.3 : 1) + ')';   // PCの猫は1.3倍(Figmaの 59×182)
    var moving = S.legs.length > 0;
    if (tgtStop && posedFor !== tgtStop && remain(S) <= ZONE) startPose(tgtStop);   // 場所の領域に入った瞬間に、ポーズ
    refreshCards();
    if (moving) {
      var f = reduce ? 1 : SEQ[Math.floor(now / 170) % SEQ.length]; if (f !== walkIdx) showWalk(f);   // 足が左右交互に出る
    } else if (walkIdx !== 1) showWalk(1);
    if (moving || Math.abs(da) > 0.5) kick();
  }
  // kick:次のコマの処理を予約する(動いている間だけ呼び続けるので、止まっているときは、パソコンに負担をかけません)
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  // 画面の幅が変わったら、道と丸を組み立て直す(高さだけが変わるスマホのアドレスバーの出入りでは、組み立て直さない)
  var builtW = 0;
  function relayout() {
    if (map.clientWidth !== builtW) {
      builtW = map.clientWidth; endPose(); tgtStop = null; S = { pid: 0, s: 0, legs: [], dir: 1 };
      build();
    }
    layoutCards(); placePose(); kick();
  }
  window.addEventListener('resize', relayout);

  /* ---- 4. 起動:作品ページの「散歩にもどる」(index.html#back-番号)で戻ってきたときは、その作品の場所に猫を置く ---- */
  function restore() {
    var m = location.hash.match(/^#back-(\d+)$/);
    if (!m || !STOPS[+m[1] + 1] || !STOPS[+m[1] + 1].work) return;
    var st = STOPS[+m[1] + 1], k = scale();
    S = { pid: st.pid, s: st.s, legs: [], dir: 1 }; tgtStop = st; layoutCards(); startPose(st);
    var top = map.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top + st.at[1] * k - window.innerHeight * 0.5));
  }
  var restored = false;
  builtW = map.clientWidth; build(); layoutCards(); restore(); restored = true; kick();
  window.addEventListener('load', relayout);
})();
