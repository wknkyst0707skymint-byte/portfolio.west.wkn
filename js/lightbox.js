/* =====================================================================
   lightbox.js … スマホで、作品ページの画像をタップすると、画面いっぱいに拡大して見せる
   ・拡大するのは、スマホの幅(700px未満)のときだけです。PCでは何も起きません。
     PCでも拡大したいときは、下の「isPhone()」の中身を「return true;」にします。
   ・拡大したくない場所には、タグに data-lightbox="off" を書きます(ページ全体なら <main>、1か所なら、その枠に)。
   ・閉じるとき:画面のどこかをタップ / 右上の×ボタン / Escキー
   ・表示には <dialog>(ダイアログ用のタグ)を使っています。開いている間は、うしろのページは動きません。
   ===================================================================== */
(function () {
  'use strict';
  var work = document.querySelector('.work');
  if (!work || !window.HTMLDialogElement) return;     // 作品ページ以外・古いブラウザでは、何もしない

  function isPhone() { return window.matchMedia('(max-width: 699px)').matches; }

  // 拡大用の入れ物を、ページの最後に1つだけ作る
  var dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', '画像の拡大表示');
  dialog.innerHTML =
    '<button class="lightbox__close" type="button" aria-label="閉じる">×</button>' +
    '<img class="lightbox__img" alt="">';
  document.body.appendChild(dialog);
  var big = dialog.querySelector('.lightbox__img');

  function open(img) {
    big.src = img.currentSrc || img.src;               // いま表示している画像と同じファイルを大きく出す
    big.alt = img.alt;
    document.documentElement.classList.add('lightbox-open');   // うしろのページが、スクロールしないようにする
    dialog.showModal();
  }
  function close() { if (dialog.open) dialog.close(); }

  // 画像をタップ → 拡大(.work の中の画像すべて。1か所で、まとめて受け取っています)
  work.addEventListener('click', function (e) {
    var img = e.target.closest('img');
    if (!img || !isPhone()) return;
    if (img.closest('[data-lightbox="off"]')) return;   // data-lightbox="off" がついた場所の画像は、拡大しない
    open(img);
  });
  // 拡大中は、どこをタップしても閉じる
  dialog.addEventListener('click', close);
  dialog.addEventListener('close', function () {
    document.documentElement.classList.remove('lightbox-open');
    big.removeAttribute('src');
  });
})();
