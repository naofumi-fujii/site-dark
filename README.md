# site-dark

選んだサイトを暗い配色で表示する Chrome 拡張です。[はてなブックマーク](https://b.hatena.ne.jp/) と [Kibela](https://kibe.la/) は最初から暗くなります。

An unofficial Chrome extension that shows the sites you choose in dark colors, starting with Hatena Bookmark and Kibela.

個人が作った非公式の拡張で、はてなや Kibela の提供元とは関係ありません。

## インストール

1. このリポジトリを clone する（または「Code」→「Download ZIP」で取得して展開する）
2. Chrome で `chrome://extensions` を開き、右上の「デベロッパーモード」をオンにする
3. フォルダごと画面にドラッグする（または「パッケージ化されていない拡張機能を読み込む」でフォルダを選ぶ）

読み込んだあとは、フォルダを移動したり消したりしないでください。Chrome がその場所を直接読みます。

## 使い方

- 暗くしたいサイトでツールバーのアイコンを押すと、そのサイトが暗くなります。次に開いたときも暗いままです
- もう一度押すと元の配色に戻り、それも覚えます
- 暗くしているサイトでは、アイコンに「ON」と出ます
- 切り替えはサイトごとです。ほかのサイトには影響しません
- はてなブックマークと Kibela 以外では、最初に押したときに Chrome が許可を求めます。断ると何も変わりません

サイトはホスト名で区別します（`www.example.com` と `blog.example.com` は別のサイトです）。Kibela だけは、すべてのチームをまとめて切り替えます。

### kibela-dark も入れている場合

[kibela-dark](https://github.com/naofumi-fujii/kibela-dark) も入れていると、この拡張で Kibela をオフにしても暗いままです。kibela-dark の配色が残るためです。どちらか片方だけを使ってください。

## 仕組み

- 画面全体の色を反転し、画像・動画・埋め込みだけもう一度反転して元に近い色へ戻します（少し暗くなります）
- サイトのクラス名には頼らないので、画面の作りが変わっても壊れにくい方式です。それで足りないところだけ、サイトごとの小さな CSS で補います
- ページが描かれる前に配色を当てるので、読み込み中に白く光りません
- 印刷には影響しません

もともと暗いサイトは、反転すると明るくなります。背景として置かれた画像は、サイトごとの CSS が無いと色が反転したままになることがあります。

## サイトごとの CSS を足す

1. `sites/` に CSS ファイルを置く（書き方は [`sites/b.hatena.ne.jp.css`](sites/b.hatena.ne.jp.css) を参照）
2. [`sites.js`](sites.js) に1行足す

最初から暗くするなら、`manifest.json` の `host_permissions` にも同じ形で足します。

## 権限とデータ

- インストールした時点で動くのは `https://b.hatena.ne.jp/*` と `https://*.kibe.la/*` だけです
- ほかのサイトは、アイコンを押して許可したものだけに動きます。すべてのサイトへの許可をまとめて求めることはありません
- 許可は `chrome://extensions` のこの拡張の「詳細」からいつでも取り消せます
- 保存するのはサイトごとのオン・オフだけで、外部への送信はしません

## License

[MIT](LICENSE)
