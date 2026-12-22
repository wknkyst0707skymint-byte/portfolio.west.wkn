/* =====================================================================
   作品一覧メニューの開閉(スマホのタップ・キーボード操作のため)
   PC:マウスを乗せると、CSSだけで開きます(css/site-header.css)。
   スマホ・キーボード:ボタンを押すたびに、開く/閉じるを切り替えます。
   ===================================================================== */
(function () {
  'use strict';
  var menu = document.querySelector('.works-menu');
  if (!menu) return;
  var button = menu.querySelector('.works-menu__button');

  function setOpen(open) {
    menu.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));   // 読み上げソフト向けに、開閉の状態を伝える
  }

  button.addEventListener('click', function () { setOpen(!menu.classList.contains('is-open')); });

  // メニューの外を押したとき、Escキーを押したときは閉じる
  document.addEventListener('click', function (e) { if (!menu.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
})();
