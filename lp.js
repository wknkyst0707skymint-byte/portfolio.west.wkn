/* =====================================================================
   lp.js … トップページの「猫が歩く地図」を動かすプログラム
   全体の流れ(下の番号と、各区切りの見出し(「---- 1. 道 ----」など)が対応しています)
     0. 地図の大きさを決める   1. 道を描く   2. 立ち寄る場所とカードを作る
     3. 水彩の景色を描く       4. ホバーでにじむ色   5. 猫の動き   6. 起動
   ■ よく変える数字
     MAP_MAX … 地図(道・猫)の最大の大きさ / SPEED … 猫の歩く速さ / ZONE … ポーズを始める距離 / STOPS … カードの文章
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
     ただし、道や猫の大きさは、幅520px相当で止めます(MAP_MAX を大きくすると、PCで道や文字が大きくなり、縦にも長くなります)。
     幅が広いときは、道の左右に、景色だけを足して広げます(viewBoxの左右を広げる)。 */
  var MAP_MAX = 520;
  var svgEl = document.getElementById('svg');
  function scale() { return Math.min(map.clientWidth, MAP_MAX) / 400; }          // 地図の1目盛りが、画面の何pxか
  function offX() { return (map.clientWidth / scale() - 400) / 2; }              // 左右に足した、景色だけの幅(目盛り)
  function applyViewBox() { var o = offX(); svgEl.setAttribute('viewBox', (-o).toFixed(2) + ' 0 ' + (400 + o * 2).toFixed(2) + ' 3600'); }

  /* ---- 1. 道:本道(上から下まで)と、作品ごとの枝道 ---- */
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
  guide.setAttribute('d', catmull(P));
  var paths = [sampleOf(guide)];         // paths[0] = 本道、paths[1...] = 枝道
  var main = paths[0];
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
       thumb=カードの上に出る画像の縦横の比率(横385:縦○○)。画像は images-1/card-番号.jpg
       work=作品の番号(押すと work0N.html へ移動します) */
  var STOPS = [
    { at: [150,170], tag: 'START', hero: true, no: 'WELCOME', ttl: '西原 和奏', txt: 'Figma×Claude×私<br>ポートフォリオにお越しくださり、ありがとうございます。<br>猫といっしょに、散歩しながら作品をご覧ください。' },
    { at: [270,430], tag: 'ME', no: 'PROFILE', ttl: '自己紹介', txt: '看護師から、未経験でWeb制作に挑戦しています。<br>ヒューマンアカデミー銀座校で運営業務をしながら、バナー・掲示物・SNSの制作を担当しています。誰に見てもらうのかをすり合わせ、依頼のイメージに沿って、遊び心の入れ方も素材ごとに考えています。<br>LPやバナーから、サイト構築まで幅広く学び、チームで成果を出せるデザイナーを目指しています。' },
    { bend: [130,750],  tag: '01', work: 1, thumb: [385,180], no: 'WORK 01', ttl: '江戸川DUCKカヌークラブ ロゴ', txt: 'クラブの顔になるロゴのコンセプト提案。' },
    { bend: [280,1070], tag: '02', work: 2, thumb: [385,155], no: 'WORK 02', ttl: 'ヒューマンアカデミー 友達紹介カード', txt: '表と裏がつながる、友達紹介のカード' },
    { bend: [125,1390], tag: '03', work: 3, thumb: [385,154], no: 'WORK 03', ttl: 'キャリアコンサルタント養成講座 バナー', txt: '3コースの違いが色で伝わるバナー' },
    { bend: [275,1710], tag: '04', work: 4, thumb: [385,110], no: 'WORK 04', ttl: '掲示板ラベル', txt: '汽車が走る、掲示板ラベル' },
    { bend: [130,2030], tag: '05', work: 5, thumb: [385,127], no: 'WORK 05', ttl: '名刺掲載用写真のレタッチ、差し替え', txt: 'カヌー選手の名刺に載せる写真の加工。' },
    { bend: [275,2350], tag: '06', work: 6, thumb: [385,160], no: 'WORK 06', ttl: 'SNS運用', txt: '校舎のSNS投稿の企画・制作・運用。' },
    { bend: [130,2670], tag: '07', work: 7, thumb: [385,162], no: 'その他', ttl: '校舎黒板作品・チラシ', txt: '黒板アートと、セミナー告知のチラシ。' },
    { at: [240,3200], tag: 'MAIL', no: 'CONTACT', ttl: 'お問い合わせ', txt: '<a href="mailto:kaya.nishihara7@gmail.com">kaya.nishihara7@gmail.com</a>' }
  ];
  var branchesG = document.getElementById('branches');
  STOPS.forEach(function (st) {
    if (st.bend) {                       // 枝道:本道の曲がり角から、横へ分かれて、作品の場所へ
      var ji = nearestIdx(main.samples, st.bend[0], st.bend[1]), J = main.samples[ji];
      var dir = st.bend[0] < 200 ? -1 : 1;
      st.at = [dir < 0 ? 46 : 354, Math.round(J.y + 34)];
      var el = document.createElementNS(NS, 'path');
      el.setAttribute('class', 'branch');
      el.setAttribute('d', catmull([[J.x, J.y], [J.x + dir * 30, J.y + 6], [J.x + dir * 62, J.y + 20], [st.at[0], st.at[1]]]));
      branchesG.appendChild(el);
      var bp = sampleOf(el); bp.jl = J.l; paths.push(bp);
      st.pid = paths.length - 1; st.s = bp.len;
    } else {                             // 本道の上の場所
      var k0 = nearestIdx(main.samples, st.at[0], st.at[1]);
      st.pid = 0; st.s = main.samples[k0].l;
    }
  });
  var stopsG = document.getElementById('stops');
  STOPS.forEach(function (st, i) {
    var g = document.createElementNS(NS, 'g');
    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('class', 'stop-dot'); c.setAttribute('cx', st.at[0]); c.setAttribute('cy', st.at[1]); c.setAttribute('r', 16);
    var t = document.createElementNS(NS, 'text');
    t.setAttribute('class', 'stop-num'); t.setAttribute('x', st.at[0]); t.setAttribute('y', st.at[1]);
    if (st.tag.length > 2) t.setAttribute('style', 'font-size:8px');
    t.textContent = st.tag;
    var hit = document.createElementNS(NS, 'circle');
    hit.setAttribute('class', 'stop-hit'); hit.setAttribute('cx', st.at[0]); hit.setAttribute('cy', st.at[1]); hit.setAttribute('r', 30);
    g.appendChild(c); g.appendChild(t); g.appendChild(hit); stopsG.appendChild(g); st.hit = hit;

    var el = document.createElement('article');   // カード1枚は、それだけで意味が分かるまとまりなので <article>
    el.className = 'card' + (st.hero ? ' card--hero' : '');   // hero=いちばん上のカード(幅が広い)
    el.id = 'stop-' + i;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    el.innerHTML =
      (st.thumb ? '<img class="card__thumb" src="images-1/card-' + pad(st.work) + '.jpg" alt="" width="' + st.thumb[0] + '" height="' + st.thumb[1] + '" decoding="async">' : '') +   // 画像の縦横を先に伝えて、読み込み中もカードの高さが変わらないようにする
      '<p class="card__no">' + st.no + '</p><h2 class="card__ttl">' + st.ttl + '</h2><p class="card__txt">' + st.txt + '</p>' +
      (st.work ? '<a class="card__more" href="work' + pad(st.work) + '.html">くわしく見る →</a>' : '');
    cardsBox.appendChild(el); st.el = el;
  });

  // layoutCards:カードの位置を決める。画面の幅が変わるたびに、場所の丸の近くへ置き直します
  function layoutCards() {
    applyViewBox();
    var k = scale(), W = map.clientWidth, ox = offX();
    STOPS.forEach(function (st) {
      var w = st.el.offsetWidth, h = st.el.offsetHeight, cx = (st.at[0] + ox) * k, cy = st.at[1] * k, left, top;
      if (st.work) {                                       // 作品:枝道の先の場所の、すぐ下に出す
        left = Math.max(8, Math.min(W - w - 8, cx - w / 2)); top = cy + 30 * k;
      } else if (st.hero) { left = (W - w) / 2; top = 330 * k - h / 2; }
      else { left = st.at[0] < 200 ? cx + 26 * k : cx - 26 * k - w; left = Math.max(8, Math.min(W - w - 8, left)); top = cy - h / 2; }
      st.el.style.left = left + 'px'; st.el.style.top = top + 'px';
    });
  }

  /* ---- 3. 水彩の景色(乱数を固定して、毎回同じ見た目にする) ---- */
  // rng:乱数のもと(同じ数字から、いつも同じ並びの乱数が出る。だから景色は毎回同じになります)
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rand = rng(11);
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
  var allPts = [];                       // 景色を置かない範囲:本道と枝道の点
  paths.forEach(function (pp) { for (var i = 0; i < pp.samples.length; i += 2) allPts.push(pp.samples[i]); });
  STOPS.forEach(function (st) { allPts.push({ x: st.at[0], y: st.at[1] }); });
  function distToRoute(x, y) { var m = 1e9; for (var i = 0; i < allPts.length; i++) { var dd = Math.hypot(allPts[i].x - x, allPts[i].y - y); if (dd < m) m = dd; } return m; }
  var scenery = document.getElementById('scenery'); var inner = document.createElementNS(NS, 'g'); inner.setAttribute('filter', 'url(#wc)'); scenery.appendChild(inner);
  var GREENS = ['#9ccf9a', '#7fbf93', '#b5d98f', '#8ccf8f'], BLUES = ['#8fd3e8', '#7cc0e0', '#a8dcee'], YELLOWS = ['#f2d98a', '#efe3a0', '#f5cf7a'], PINKS = ['#f2b8c0', '#f5c9a8', '#f0a9b8'];
  var placed = 0, tries = 0;
  while (placed < 230 && tries < 6000) {   // 景色の数。左右に広げた分、多めに置きます
    tries++;
    var x = -500 + rand() * 1400, y = 60 + rand() * 3480, r = rand();
    var need = r < 0.18 ? 70 : 54;
    if (distToRoute(x, y) < need) continue;
    var zone = y < 1100 ? 0 : y < 2300 ? 1 : 2;
    if (r < 0.18) inner.appendChild(blob(x, y, 38 + rand() * 30, pick(BLUES), 0.55));
    else if (r < 0.5) { var kk = 3 + Math.floor(rand() * 3); for (var q2 = 0; q2 < kk; q2++) inner.appendChild(blob(x + (rand() - .5) * 34, y + (rand() - .5) * 34, 13 + rand() * 12, pick(GREENS), 0.62)); }
    else if (r < 0.72) inner.appendChild(blob(x, y, 40 + rand() * 40, pick(zone === 2 ? PINKS : YELLOWS), 0.34));
    else { var ff = 5 + Math.floor(rand() * 5); for (var m = 0; m < ff; m++) inner.appendChild(blob(x + (rand() - .5) * 46, y + (rand() - .5) * 46, 3 + rand() * 3.5, pick(PINKS.concat(YELLOWS)), 0.8)); }
    placed++;
  }

  /* ---- 4. ホバーでにじむ水彩 ---- */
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
  var bleedsG = document.getElementById('bleeds');
  STOPS.forEach(function (st) {
    var base = colorAt(st.at[1]);
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'bleed'); g.setAttribute('filter', 'url(#bleedf)');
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
    bleedsG.appendChild(g); st.bleed = g;
  });
  var canHover = window.matchMedia('(hover: hover)').matches;
  function setBleed(st, on) { st.bleed.classList.toggle('on', on); }

  /* ---- 5. 猫の移動(道すじを計画して、一定の速さで歩く) ---- */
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
  function placePose() {               // ポーズは、場所の少し上に置く(カードは、場所の下)。画面の外へはみ出さないようにする
    if (!posedFor || !curPose) return;
    var k = scale(), W = map.clientWidth, st = posedFor, x = (st.at[0] + offX()) * k, y = st.at[1] * k;
    if (st.work) { x = Math.max(curPose.w / 2 + 6, Math.min(W - curPose.w / 2 - 6, x)); y = y - curPose.h / 2 + 16; }
    else { var side = st.hero ? 0 : (st.at[0] < 200 ? -1 : 1); x += side * (curPose.w / 2 - 4); }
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
    if (posing && st !== posedFor) endPose();
    tgtStop = st;
    if (posedFor !== st) S.legs = plan(S.pid, S.s, st);
    kick();
  }

  function refreshCards() {            // カードは、ホバー中なら先に出る。猫がポーズをとったときも出る
    var anyHov = STOPS.some(function (s) { return s.hov; });
    STOPS.forEach(function (st) {
      var near = !anyHov && (posedFor === st || (!st.work && S.pid === 0 && !S.legs.length && Math.abs(S.s - st.s) < 150));
      st.el.classList.toggle('on', !!st.hov || near);
      if (!canHover) setBleed(st, !!st.hov || near);       // タッチ操作の端末では、タップ中・猫が着いたときににじむ
    });
  }
  STOPS.forEach(function (st) {
    [st.hit, st.el].forEach(function (el) {
      el.addEventListener('mouseenter', function () {
        clearTimeout(st.off); st.hov = true; setBleed(st, true); refreshCards(); setTarget(st);
      });
      el.addEventListener('mouseleave', function () {
        clearTimeout(st.off);
        st.off = setTimeout(function () { st.hov = false; setBleed(st, false); refreshCards(); }, 150);   // 丸からカードへ動かしても、ちらつかない
      });
    });
    st.hit.addEventListener('click', function () {
      if (st.work && posedFor === st) goWork(st.work);   // 猫が着いたあとで丸を押すと、作品ページへ
      else { st.hov = true; setBleed(st, true); setTarget(st); }
    });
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
    cat.style.transform = 'translate(' + ((p.x + offX()) * k).toFixed(1) + 'px,' + (p.y * k).toFixed(1) + 'px)';
    catRot.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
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
  window.addEventListener('resize', function () { layoutCards(); placePose(); kick(); });

  /* ---- 6. 起動:作品ページの「散歩にもどる」(index.html#back-番号)で戻ってきたときは、その作品の場所に猫を置く ---- */
  function restore() {
    var m = location.hash.match(/^#back-(\d+)$/);
    if (!m || !STOPS[+m[1] + 1] || !STOPS[+m[1] + 1].work) return;
    var st = STOPS[+m[1] + 1], k = scale();
    S = { pid: st.pid, s: st.s, legs: [], dir: 1 }; tgtStop = st; startPose(st);
    var top = map.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top + st.at[1] * k - window.innerHeight * 0.5));
  }
  var restored = false;
  layoutCards(); restore(); restored = true; kick();
  window.addEventListener('load', function () { layoutCards(); placePose(); kick(); });
})();
