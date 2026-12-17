(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var map = document.getElementById('map');
  var cat = document.getElementById('cat');
  var catRot = document.getElementById('catRot'), walkImgs = catRot.querySelectorAll('.w'), poseImg = document.getElementById('pose');
  var cardsBox = document.getElementById('cards');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 1. 道(なめらかな曲線) ---- */
  var P = [[200,60],[150,170],[215,300],[270,430],[200,590],[130,750],[205,910],[280,1070],[200,1230],
           [125,1390],[200,1550],[275,1710],[200,1870],[130,2030],[205,2190],[275,2350],[200,2510],
           [130,2670],[170,2900],[240,3200],[215,3450]];
  function catmull(pts) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ',' +
           (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ',' + p2[0] + ' ' + p2[1];
    }
    return d;
  }
  var d = catmull(P);
  var guide = document.getElementById('route-guide');
  guide.setAttribute('d', d);
  var total = guide.getTotalLength();
  var samples = [];                      // 道の上の点(長さ3ごと)
  for (var s = 0; s <= total; s += 3) { var q = guide.getPointAtLength(s); samples.push({ x: q.x, y: q.y, l: s }); }

  /* ---- 2. 立ち寄る場所とカード ---- */
  var STOPS = [
    { at: [150,170], tag: 'START', hero: true, no: 'WELCOME', ttl: '西原 和奏', txt: '未経験からWeb制作に挑戦中です。猫といっしょに、散歩しながら作品を見てください。(仮の文章)' },
    { at: [270,430], tag: 'ME', no: 'PROFILE', ttl: '自己紹介', txt: 'ここに、自己紹介の文章が入ります。(仮)' },
    { at: [130,750], tag: '01', no: 'WORK 01', ttl: '江戸川DUCKカヌークラブ ロゴ', txt: 'クラブの顔になるロゴのコンセプト提案。', link: '#/1/1' },
    { at: [280,1070], tag: '02', no: 'WORK 02', ttl: 'ヒューマンアカデミー 友達紹介カード', txt: '紹介特典を伝える、カードのデザイン。', link: '#/2/1' },
    { at: [125,1390], tag: '03', no: 'WORK 03', ttl: 'キャリアコンサルタント養成講座 バナー', txt: '夜・朝・終日の3コースを伝えるバナー。', link: '#/3/1' },
    { at: [275,1710], tag: '04', no: 'WORK 04', ttl: '掲示板ラベル', txt: '校舎の掲示板「Information station」のラベル。', link: '#/4/1' },
    { at: [130,2030], tag: '05', no: 'WORK 05', ttl: '名刺掲載用写真のレタッチ、差し替え', txt: 'カヌー選手の名刺に載せる写真の加工。', link: '#/5/1' },
    { at: [275,2350], tag: '06', no: 'WORK 06', ttl: 'SNS運用', txt: '校舎のSNS投稿の企画・制作・運用。', link: '#/6/1' },
    { at: [130,2670], tag: '07', no: 'WORK 07', ttl: '校舎黒板作品・チラシ', txt: '黒板アートと、セミナー告知のチラシ。', link: '#/7/1' },
    { at: [240,3200], tag: 'MAIL', no: 'CONTACT', ttl: 'お問い合わせ', txt: 'ここに、連絡先が入ります。(仮)' }
  ];
  var stopsG = document.getElementById('stops');
  STOPS.forEach(function (st, i) {
    var best = 0, bd = 1e9;
    samples.forEach(function (p, k) { var dd = Math.hypot(p.x - st.at[0], p.y - st.at[1]); if (dd < bd) { bd = dd; best = k; } });
    st.len = samples[best].l; st.y = samples[best].y;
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

    var el = document.createElement('section');
    el.className = 'card' + (st.hero ? ' card--hero' : '');
    el.id = 'stop-' + i;
    el.innerHTML = '<p class="card__no">' + st.no + '</p><h2 class="card__ttl">' + st.ttl + '</h2><p class="card__txt">' + st.txt + '</p>' +
      (st.link ? '<a href="slides.html' + st.link + '">スライド版で見る →</a>' : '');
    cardsBox.appendChild(el); st.el = el;
  });

  function layoutCards() {
    var k = map.clientWidth / 400;
    STOPS.forEach(function (st) {
      var w = st.el.offsetWidth, h = st.el.offsetHeight, cx = st.at[0] * k, cy = st.at[1] * k;
      var left;
      if (st.hero) { left = (map.clientWidth - w) / 2; cy = 330 * k; }
      else if (st.at[0] < 200) left = cx + 26 * k;
      else left = cx - 26 * k - w;
      left = Math.max(8, Math.min(map.clientWidth - w - 8, left));
      st.el.style.left = left + 'px';
      st.el.style.top = (cy - h / 2) + 'px';
    });
  }

  /* ---- 3. 水彩の景色(乱数を固定して、毎回同じ見た目にする) ---- */
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rand = rng(11);
  function pick(a) { return a[Math.floor(rand() * a.length)]; }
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
  function distToRoute(x, y) { var m = 1e9; for (var i = 0; i < samples.length; i += 2) { var dd = Math.hypot(samples[i].x - x, samples[i].y - y); if (dd < m) m = dd; } return m; }
  var scenery = document.getElementById('scenery'); var inner = document.createElementNS(NS, 'g'); inner.setAttribute('filter', 'url(#wc)'); scenery.appendChild(inner);
  var GREENS = ['#9ccf9a', '#7fbf93', '#b5d98f', '#8ccf8f'], BLUES = ['#8fd3e8', '#7cc0e0', '#a8dcee'], YELLOWS = ['#f2d98a', '#efe3a0', '#f5cf7a'], PINKS = ['#f2b8c0', '#f5c9a8', '#f0a9b8'];
  var placed = 0, tries = 0;
  while (placed < 64 && tries < 900) {
    tries++;
    var x = 10 + rand() * 380, y = 60 + rand() * 3480, r = rand();
    var need = r < 0.18 ? 70 : 54;
    if (distToRoute(x, y) < need) continue;
    var zone = y < 1100 ? 0 : y < 2300 ? 1 : 2;
    if (r < 0.18) inner.appendChild(blob(x, y, 38 + rand() * 30, pick(BLUES), 0.55));
    else if (r < 0.5) { var k = 3 + Math.floor(rand() * 3); for (var q2 = 0; q2 < k; q2++) inner.appendChild(blob(x + (rand() - .5) * 34, y + (rand() - .5) * 34, 13 + rand() * 12, pick(GREENS), 0.62)); }
    else if (r < 0.72) inner.appendChild(blob(x, y, 40 + rand() * 40, pick(zone === 2 ? PINKS : YELLOWS), 0.34));
    else { var f = 5 + Math.floor(rand() * 5); for (var m = 0; m < f; m++) inner.appendChild(blob(x + (rand() - .5) * 46, y + (rand() - .5) * 46, 3 + rand() * 3.5, pick(PINKS.concat(YELLOWS)), 0.8)); }
    placed++;
  }

  /* ---- 4. ホバーでにじむ水彩 ---- */
  var COLORS = [[0, [124,199,222]], [0.35, [143,208,168]], [0.65, [240,210,122]], [1, [242,169,184]]];   // 上から下へ:水色→緑→黄→ピンク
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
  function refreshCards() {          // カードは、ホバー中なら先に出る。猫が近くに着いたときも出る
    var anyHov = STOPS.some(function (s) { return s.hov; });   // ホバー中は、そのカードだけを出す
    STOPS.forEach(function (st) {
      var near = !anyHov && Math.abs(st.len - catLen) < 150;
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
      el.addEventListener('click', function () { setTarget(st); });
    });
  });

  /* ---- 5. スクロールで歩く(猫は、少し遅れてついてくる) ---- */
  var SPEED = 100;      // 猫の歩く速さ(1秒あたり進む距離)。小さくすると、もっとゆっくり歩きます
  var Y0 = samples[0].y;
  var curY = Y0, tgtY = Y0, ang = 180, faceUp = false, last = 0, raf = 0, catLen = 0;
  function posFor(unitsY) {
    var lo = 0, hi = samples.length - 1;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (samples[mid].y < unitsY) lo = mid + 1; else hi = mid; }
    return lo;
  }
  /* 制作ポイントの「領域」に入った瞬間、ポーズ(くつろぐ・毛づくろい・下から)をランダムにとる */
  var ZONE = 70;        // 領域の広さ(制作ポイントからこの距離に入ったら、ポーズを始める)。大きいほど、手前でポーズに切り替わります
  var POSES = [
    { src: 'img/pose-relax.png', w: 128, h: 88 },
    { src: 'img/pose-groom.png', w: 91, h: 116 },
    { src: 'img/pose-below.png', w: 118, h: 94 }
  ];
  var tgtStop = null, posedFor = null, curPose = null, posing = false, lastPose = -1, bag = [], walkIdx = 1, SEQ = [1, 0, 2, 0];
  function placePose() {          // ポーズは、制作ポイントの上に置く(カードと重ならないよう、反対側へ少しずらす)
    if (!posedFor || !curPose) return;
    var k = map.clientWidth / 400, st = posedFor;
    var side = st.hero ? 0 : (st.at[0] < 200 ? -1 : 1);
    poseImg.style.left = (st.at[0] * k + side * (curPose.w / 2 - 4)).toFixed(1) + 'px';
    poseImg.style.top = (st.at[1] * k).toFixed(1) + 'px';
  }
  function startPose(st) {
    if (posing) return;
    if (!bag.length) {                                   // 3つを1回ずつ、順番をランダムに入れ替えて使う(同じポーズが続かず、全部出る)
      bag = [0, 1, 2];
      for (var s = bag.length - 1; s > 0; s--) { var r = Math.floor(Math.random() * (s + 1)), t = bag[s]; bag[s] = bag[r]; bag[r] = t; }
      if (bag[bag.length - 1] === lastPose) { bag.unshift(bag.pop()); }   // 前回のポーズが、続けて出ないように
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
  function setTarget(st) { if (posing && st !== posedFor) endPose(); tgtStop = st; tgtY = st.y; kick(); }      // ホバー(タップ)した作品の場所まで歩く
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now;
    var k = map.clientWidth / 400, diff = tgtY - curY, moving = Math.abs(diff) > 0.4;
    if (moving && !reduce) {                               // 猫が画面の外に出ていたら、画面に入る手前の位置から歩き直す
      var mtop = map.getBoundingClientRect().top + window.scrollY, M = 50;
      var vTop = (window.scrollY - mtop) / k - M, vBot = (window.scrollY + window.innerHeight - mtop) / k + M;
      if (curY < vTop) curY = Math.min(tgtY, vTop);
      else if (curY > vBot) curY = Math.max(tgtY, vBot);
      diff = tgtY - curY; moving = Math.abs(diff) > 0.4;
    }
    if (reduce || !moving) curY = reduce ? tgtY : (moving ? curY : tgtY);
    else {                                                 // 最後まで、同じ速さで歩く
      var stp = SPEED * dt;
      curY += Math.abs(diff) <= stp ? diff : (diff < 0 ? -stp : stp);
    }
    if (Math.abs(diff) > 6) faceUp = diff < 0;            // 上へ戻るときは、向きを変えて上へ歩く
    var i = posFor(curY), p = samples[i];
    var a = samples[Math.min(i + 4, samples.length - 1)], b = samples[Math.max(i - 4, 0)];
    var target = Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI + 90 + (faceUp ? 180 : 0);
    var da = ((target - ang + 540) % 360) - 180; ang += da * (reduce ? 1 : 1 - Math.exp(-dt / 0.14));
    cat.style.transform = 'translate(' + (p.x * k).toFixed(1) + 'px,' + (p.y * k).toFixed(1) + 'px)';
    catRot.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
    catLen = p.l;
    refreshCards();
    cat.classList.toggle('walking', moving);
    if (tgtStop && posedFor !== tgtStop && Math.abs(tgtY - curY) <= ZONE) startPose(tgtStop);   // 領域に入った瞬間に、ポーズ
    if (moving) {
      var f = reduce ? 1 : SEQ[Math.floor(now / 170) % SEQ.length]; if (f !== walkIdx) showWalk(f);   // 足が左右交互に出る
    } else {
      if (walkIdx !== 1) showWalk(1);
    }
    if (moving || Math.abs(da) > 0.5) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    window.addEventListener('resize', function () { layoutCards(); placePose(); kick(); });

  document.querySelectorAll('[data-jump]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var st = STOPS[+a.getAttribute('data-jump')], k = map.clientWidth / 400;
      var top = map.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + st.at[1] * k - window.innerHeight * 0.5, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
  /* スライド版から「#back-作品番号」でもどってきたときは、その作品の場所に猫を置いて、ポーズから始める */
  function restoreFromSlides() {
    var m = location.hash.match(/^#back-(\d+)$/);
    if (!m || !STOPS[+m[1] + 1] || +m[1] < 1) return;
    var st = STOPS[+m[1] + 1], k = map.clientWidth / 400;
    curY = tgtY = st.y; tgtStop = st;
    var top = map.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, Math.max(0, top + st.at[1] * k - window.innerHeight * 0.5));
  }
  layoutCards(); restoreFromSlides(); kick();
  window.addEventListener('load', function () { layoutCards(); restoreFromSlides(); kick(); });
})();
