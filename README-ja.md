# ポートフォリオサイト 本番用一式

iPad と iPhone だけで、Claude を使わずに編集・公開できる作りです。
サイトの言葉は英語、表示は全て小文字です（設定で切り替え可）。

## 中身

- `index.html` / `assets/` … サイト本体（5ページ＋imprint / privacy）
- `content/` … 文字・写真・リンクの中身。編集画面から書き換わります
- `images/uploads/` … 写真と動画。今入っているのは全てサンプルです
- `fonts/` … Questrial（無料、OFL ライセンス。ライセンス文も同梱）
- `admin/` … 編集画面（Sveltia CMS）。`https://自分のドメイン/admin` で開きます

## 仕組み

1. ファイルは GitHub（無料）に置きます。非公開のまま使えます
2. Cloudflare Pages（無料）が GitHub の中身をサイトとして表示します
3. 編集画面で保存すると GitHub が書き換わり、1分ほどでサイトに反映されます

アカウント作り（GitHub・Cloudflare）は、ご自身で行う手順です。

## 手順（iPad の Safari で）

### 1. GitHub に置く（iPad の Safari だけで）

準備：このファイル一式の zip を「ファイル」アプリに保存し、タップして展開します（portfolio-site というフォルダができます）

1. github.com でアカウントを作る
2. 右上の「＋」→ New repository → 名前 `portfolio-site`、**Private** を選ぶ、「Add a README file」にチェック → Create repository
3. 一番上の階層：Add file → Upload files → `index.html` と `README-ja.md` を選ぶ → Commit changes
4. フォルダは1つずつ作ります。Add file → Create new file → 名前の欄に `assets/keep.txt` と打つ（`/` を打つとフォルダになります）→ 中身に `x` と書く → Commit changes
5. できた `assets` フォルダを開く → Add file → Upload files → ファイルアプリの `portfolio-site/assets` の中身を全部選ぶ → Commit changes
6. 4〜5を残りのフォルダでもくり返します

| 名前の欄に打つもの | 入れるファイル |
|---|---|
| `assets/keep.txt` | style.css, site.js |
| `fonts/keep.txt` | questrial.woff2, OFL-Questrial.txt |
| `content/keep.txt` | .json 7つ |
| `admin/keep.txt` | index.html, config.yml |
| `images/uploads/keep.txt` | 写真と動画のサンプル 15個 |

7. `admin/config.yml` を開き、鉛筆マークで `YOUR-GITHUB-NAME` を自分の GitHub の名前に書き換え → Commit changes

### 2. Cloudflare Pages で表示する
- Cloudflare のアカウントを作ります
- Workers & Pages → 作成 → Pages → Git に接続 → このリポジトリを選ぶ
- ビルドの設定は「なし」、出力先は `/` のまま → 保存
- `〇〇.pages.dev` という仮のアドレスでサイトが見られます
- 画面の名前は変わることがあります

### 3. 編集画面に入れるようにする
- `admin/config.yml` の `repo:` を `GitHubのユーザー名/リポジトリ名` に、`site_url:` を自分のアドレスに書き換えます
- GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens で鍵を作ります
  - Repository access：このリポジトリだけ
  - Permissions：Contents を Read and write
  - 有効期限を付け、パスワード管理アプリに保存します。他の人には渡さないでください
- `https://（サイトのアドレス）/admin` を開き、Sign in with token で鍵を貼り付けます
- ホーム画面に追加しておくと、アプリのように開けます

### 3-2. 動画の置き場所（Cloudflare R2）を作る

本編の動画は大きいので、サイトとは別に R2 に置きます。10GB まで無料です。

1. Cloudflare → R2 → 使い始める（カードの登録を求められた場合は、ご自身で入れます）
2. 「バケットを作成」→ 名前を `portfolio-videos` にする
3. 4.（ドメインをつなぐ）が終わったら、バケットの設定 → カスタムドメイン → `media.自分のドメイン` を追加
4. バケットの設定 → CORS ポリシーに、次を入れます（`example.com` は自分のドメイン）
```
[{"AllowedOrigins":["https://example.com","https://www.example.com"],"AllowedMethods":["GET","PUT","HEAD","DELETE"],"AllowedHeaders":["*"],"MaxAgeSeconds":3600}]
```
5. R2 → API トークンを管理 → トークンを作成：権限は「オブジェクトの読み取りと書き込み」、対象は `portfolio-videos` だけ
6. 表示される「アクセスキー ID」「シークレット」と、R2 の画面に出ている「アカウント ID」を控えます
7. `admin/config.yml` の `account_id`・`access_key_id`・`public_url` を書き換えます
8. シークレットは設定ファイルに書きません。編集画面で動画を初めて入れる時に聞かれるので、そこで貼り付けます（その端末のブラウザにだけ保存されます）

動画は iPhone や iPad の写真アプリから mp4 のまま入れられます。1080p で十分きれいです。

### 4. 今のドメインをつなぐ（管理会社：iwantmyname）

おすすめは、ドメインの「住所録」（ネームサーバー）を Cloudflare に移す方法です。`example.com` と `www.example.com` の両方で新しいサイトが開きます。

1. Cloudflare で「ドメインを追加」→ 今のドメインを入れる → 無料プランを選ぶ
2. Cloudflare が今の設定を読み込んで一覧にします。**メールの設定（MX、TXT）が一覧に入っているか必ず確かめます**
3. Cloudflare が示す2つのネームサーバー名を控えます
4. iwantmyname のダッシュボード → そのドメイン → ネームサーバーの変更 → 2つを入れて保存
5. 切り替わるまで数時間〜最大2日ほどかかります
6. Cloudflare Pages のプロジェクト → Custom domains → `example.com` と `www.example.com` を追加

もう一つの方法は、iwantmyname のまま `www` だけを CNAME で `〇〇.pages.dev` に向ける方法です。この場合、`www` なしのアドレスでは新しいサイトが開きません。

### 共通の注意
- Cloudflare Pages のプロジェクト → Custom domains → ドメインを追加 → 表示される設定をドメインの管理会社で入れます
- **そのドメインでメールを使っている場合**、メールの設定（MX レコード）を消さないでください。消すとメールが届かなくなります
- 切り替えた瞬間に今のサイトは見られなくなるので、新しいサイトの中身がそろってから切り替えます

## 公開前に入れ替えるもの

- 写真（top・extra・clients・contact）
- 動画：本編の mp4（R2 に入ります）
- クライアント名とリンク
- 連絡先（拠点の都市を増やす、地域ごとの窓口を足す、なども編集画面から行を足すだけでできます）
- `index.html` の `example.com` を本番のドメインに書き換え（リンクを送った時に出る写真と説明に使われます）
- imprint / privacy：本名と、法律上の連絡先住所が必要です。内容は専門家に確認してもらってください

## 動画のしくみ

- ページを開くと、本編が音なしで流れ始めます。YouTube のマークは出ません
- 押すと音が出ます。スマホでは全画面で横長の本編が流れます
- 自分の置き場所から流すので、YouTube の同意の表示はいりません
- 動画ファイルがない作品だけ、YouTube / Vimeo のリンクを入れておくと、同意の表示のあとに流れます

## フォント

- 本物の ITC Avant Garde を使うには、ウェブ用の利用権（Adobe Fonts など）が必要です
- 利用権を得た場合は、`assets/style.css` の一番上にそのフォントを足すと自動でそちらが優先されます
