/* ポートフォリオの中身（作品・ページ数・表紙の窓リンク）を、ここで管理します。
   作品やページを増やすときは、このファイルに書き足すだけです。 */
window.PORTFOLIO = {
  title: "PORTFOLIO",
  name: "西原　和奏",
  works: [
    { no: "01", title: "江戸川DUCKカヌークラブロゴ",               pages: 4 },
    { no: "02", title: "ヒューマンアカデミー友達紹介カード",         pages: 3 },
    { no: "03", title: "ヒューマンアカデミー銀座校\nキャリアコンサルタント養成講座バナー", pages: 4 },
    { no: "04", title: "ヒューマンアカデミー銀座校掲示板ラベル",     pages: 3 },
    { no: "05", title: "名刺掲載用写真のレタッチ、差し替え",         pages: 4 },
    { no: "06", title: "SNS運用",                                   pages: 5 },
    { no: "07", title: "校舎黒板作品、\nヒューマンアカデミー銀座校チラシ", pages: 4 }
  ],
  /* 表紙の窓（4列×5行）のうち、クリックできる窓。row/col は 0 から数えます。
     work は上の works の番号（1から）、page はその作品の何ページ目に飛ぶか。 */
  windows: [
    { row: 0, col: 0, work: 7, page: 3, label: "チラシ" },
    { row: 0, col: 2, work: 1, page: 1, label: "江戸川DUCKカヌークラブロゴ" },
    { row: 1, col: 1, work: 3, page: 1, label: "キャリアコンサルタント養成講座バナー" },
    { row: 1, col: 3, work: 6, page: 1, label: "SNS運用" },
    { row: 2, col: 0, work: 5, page: 1, label: "名刺掲載用写真のレタッチ、差し替え" },
    { row: 2, col: 2, work: 4, page: 1, label: "掲示板ラベル" },
    { row: 3, col: 1, work: 2, page: 1, label: "友達紹介カード" },
    { row: 3, col: 3, work: 7, page: 1, label: "黒板作品" }
  ]
};
