(function () {
  "use strict";
  var D = window.PORTFOLIO;
  var $ = function (s) { return document.querySelector(s); };
  var stage = $("#stage"), cover = $("#cover"), viewer = $("#viewer"), pageImg = $("#page");
  var W = 1920, H = 1080;

  /* ---- 画面サイズに合わせて、ステージを拡大縮小して中央に置く ---- */
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = Math.min(vw / W, vh / H);
    stage.style.transform = "translate(" + ((vw - W * s) / 2) + "px," + ((vh - H * s) / 2) + "px) scale(" + s + ")";
    var portrait = vh > vw && vw < 820;
    if (portrait && !fit.dismissed) $("#rotate-hint").hidden = false; else $("#rotate-hint").hidden = true;
  }
  $("#rotate-close").addEventListener("click", function () { fit.dismissed = true; fit(); });
  window.addEventListener("resize", fit);

  /* ---- 画像のファイル名：assets/pages/w{作品}-p{ページ}.jpg ---- */
  function src(w, p) { return "assets/pages/w" + w + "-p" + p + ".jpg"; }

  /* ---- 目次を作る ---- */
  var toc = $("#toc");
  D.works.forEach(function (w, i) {
    var a = document.createElement("a");
    a.href = "#/" + (i + 1) + "/1";
    a.innerHTML = '<span class="no"></span><span class="t"></span>';
    a.querySelector(".no").textContent = w.no;
    a.querySelector(".t").textContent = w.title;
    toc.appendChild(a);
  });

  /* ---- 表紙の窓を作る（リンクのある窓だけ） ---- */
  var wins = $("#windows");
  D.windows.forEach(function (w) {
    var x = w.col * 225 + 78, y = w.row * 225 + 52;
    var a = document.createElement("a");
    a.className = "win";
    a.href = "#/" + w.work + "/" + w.page;
    a.setAttribute("aria-label", w.label + "を見る");
    a.style.left = x + "px"; a.style.top = y + "px";
    a.style.backgroundPosition = (-x) + "px " + (-y) + "px";
    wins.appendChild(a);
  });

  /* ---- 表示の切り替え ---- */
  var slides = {};
  Array.prototype.forEach.call(document.querySelectorAll(".slide[data-work]"), function (el) {
    slides[el.dataset.work + "-" + el.dataset.page] = el;
  });
  var cur = { work: 0, page: 0 };
  function show(work, page, dir) {
    if (!work) { // 表紙
      viewer.hidden = true; cover.hidden = false; cur = { work: 0, page: 0 };
      document.title = "西原 和奏 | PORTFOLIO"; return;
    }
    var n = D.works[work - 1].pages;
    page = Math.max(1, Math.min(n, page));
    cur = { work: work, page: page };
    cover.hidden = true; viewer.hidden = false;
    // HTMLで作ったスライドがあればそれを表示し、なければ画像を表示する
    var slide = slides[work + "-" + page];
    Object.keys(slides).forEach(function (k) { slides[k].hidden = true; });
    var anim = dir === "prev" ? "in-prev" : dir === "next" ? "in-next" : "in-cover";
    if (slide) {
      pageImg.hidden = true; pageImg.removeAttribute("src");
      slide.hidden = false; slide.className = slide.className.replace(/ ?in-(next|prev|cover)/g, "");
      void slide.offsetWidth; slide.className += " " + anim;
    } else {
      pageImg.hidden = false; pageImg.className = "";
      void pageImg.offsetWidth; // アニメーションをやり直す
      pageImg.src = src(work, page);
      pageImg.alt = D.works[work - 1].title.replace(/\n/g, " ") + "（" + page + "/" + n + "）";
      pageImg.className = anim;
    }
    document.title = D.works[work - 1].title.replace(/\n/g, " ") + " | 西原 和奏 PORTFOLIO";
    // 前後のページを先に読み込んでおく
    [page - 1, page + 1].forEach(function (p) { if (p >= 1 && p <= n) { (new Image()).src = src(work, p); } });
  }

  function go(hash) { if (location.hash !== hash) location.hash = hash; else route(); }
  function next() {
    if (!cur.work) return;
    var n = D.works[cur.work - 1].pages;
    if (cur.page >= n) { go("#/"); } else { go("#/" + cur.work + "/" + (cur.page + 1)); lastDir = "next"; }
  }
  function prev() {
    if (!cur.work) return;
    if (cur.page <= 1) { go("#/"); } else { go("#/" + cur.work + "/" + (cur.page - 1)); lastDir = "prev"; }
  }
  var lastDir = "cover";

  function route() {
    var m = location.hash.match(/^#\/(\d+)\/(\d+)$/);
    if (m && D.works[+m[1] - 1]) { show(+m[1], +m[2], lastDir); } else { show(0); }
    lastDir = "cover";
  }
  window.addEventListener("hashchange", route);

  /* ---- 操作：クリック（右半分＝次、左半分＝前）、キー、スワイプ ---- */
  // 画面の右半分をクリック＝次へ、左半分＝前へ。ただし文字を選択したときは動かさない。
  viewer.addEventListener("click", function (e) {
    var sel = window.getSelection && window.getSelection().toString();
    if (sel) return;
    var r = viewer.getBoundingClientRect();
    if (e.clientX - r.left > r.width / 2) { lastDir = "next"; next(); } else { lastDir = "prev"; prev(); }
  });
  viewer.addEventListener("mousemove", function (e) { // 押せる向きを、カーソルの矢印で知らせる
    var r = viewer.getBoundingClientRect();
    viewer.className = "screen " + (e.clientX - r.left > r.width / 2 ? "go-next" : "go-prev");
  });
  document.addEventListener("keydown", function (e) {
    if (!cur.work) return;
    if (e.key === "ArrowRight") { lastDir = "next"; next(); }
    else if (e.key === "ArrowLeft") { lastDir = "prev"; prev(); }
    else if (e.key === "Escape" || e.key === "Home") { go("#/"); }
  });
  var tx = 0, ty = 0, swiped = false;
  viewer.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; swiped = false; }, { passive: true });
  viewer.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swiped = true; if (dx < 0) { lastDir = "next"; next(); } else { lastDir = "prev"; prev(); }
      e.preventDefault();
    }
  });

  /* ブラウザの「戻る」で作品内を戻ったときも、向きを合わせる */
  fit(); route();
})();
