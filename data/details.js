/* 作品の詳細ページ(LPの上に開くページ)の中身です。
   作品番号をキーにして、HTMLで書きます。まだ書いていない作品は、スライドの画像が一時的に表示されます。 */
window.DETAILS = {
  4: {
    no: 'WORK 04',
    title: 'ヒューマンアカデミー銀座校<br>掲示板ラベル',
    html: `
      <figure class="d-hero">
        <img src="assets/photos/w4-p1-label.jpg" width="1610" height="397"
             alt="「HA GIN Information station」の掲示板ラベルのデザイン。左に汽車のついたHAGINのロゴ、右に二段の英字。">
      </figure>

      <section class="d-sec">
        <h3>依頼背景・課題</h3>
        <p>受講生にセミナーや就職情報などを届ける方法として、来校者向けの掲示板を設置することになりました。専用の場所がなく通路を使うため、「ここは掲示板だ」と一目で分かるラベルが必要でした。</p>
      </section>

      <section class="d-sec">
        <h3>ターゲット・ペルソナ</h3>
        <p>校舎を利用する受講生、来校者(社会人)</p>
      </section>

      <section class="d-sec">
        <h3>制作概要</h3>
        <dl class="d-spec">
          <div><dt>制作区分</dt><dd>業務内制作(社内依頼)</dd></div>
          <div><dt>担当範囲</dt><dd>企画、ヒアリング、デザイン<br>入稿データ作成、印刷</dd></div>
          <div><dt>制作期間</dt><dd>1日(実働 約4時間)</dd></div>
          <div><dt>使用ツール</dt><dd>Illustrator、Gemini(画像生成)</dd></div>
        </dl>
      </section>

      <section class="d-sec">
        <h3>ラフ</h3>
        <div class="d-pair">
          <figure><img src="assets/photos/w4-p2-rough.jpg" width="392" height="305" alt="付箋に手書きしたラフ案。HAGINのロゴと「Information station」の文字。"></figure>
          <figure><img src="assets/photos/w4-p2-train.jpg" width="731" height="653" alt="蒸気機関車のイラスト(ロゴのモチーフ)"></figure>
        </div>
      </section>

      <section class="d-sec">
        <h3>コンセプト・デザインの工夫</h3>
        <p>上品さの中に遊び心を持たせ、掲示板に興味をもってもらうことをねらいました。</p>
        <h4>進め方</h4>
        <p>ラフ案の段階からスタッフと案を出し合い、希望の「Information station」の表記を取り入れました。</p>
        <h4>アイコン、遊び心</h4>
        <p>「ヒューマンアカデミー」のHAと、銀座校のメールアドレスで使うginを組み合わせ、校舎独自のアイコンにしました。HとAの横ラインを延ばし、「Information station」を二段にして、陸橋を汽車が走るイメージにしました。情報の中を汽車が走る表現です。</p>
        <h4>配色、フォント</h4>
        <p>主役は掲示物なので、目立ちすぎない黒にしました。廊下の壁が白いため、黒でも十分に認識できます。銀座の校舎にふさわしい上品さを保つため、セリフ体を選びました。</p>
      </section>

      <figure class="d-photo">
        <img src="assets/photos/w4-p3-photo.jpg" width="960" height="1080" alt="廊下の壁に設置された「HA GIN Information station」の掲示板ラベル。">
      </figure>

      <section class="d-sec">
        <h3>成果・反応</h3>
        <p>校舎の通路の壁に設置し、現在も掲示板ラベルとして運用しています。目立ちすぎない黒とA3サイズで、掲示物を引き立てる仕上がりになりました。<br>企画から印刷まで、実働4時間で完了しました。</p>
      </section>
    `
  }
};
