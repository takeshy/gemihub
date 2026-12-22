# 街案内の開発

Agent と Hybrid は `town/` に統合しました。案内サイトと管理画面は同じ店舗一覧を読み込み、店舗の公開ページ、予約、オーナー管理には gemihub の店舗サーバーを使います。

## 本番

- [街案内](https://gemihub.net/town/) は [town.shops.gemihub.net](https://town.shops.gemihub.net/) に転送します。案内サイトの Service Worker はこのホスト内だけで動きます。
- [運営管理](https://gemihub.net/admin) から [街案内の管理](https://gemihub.net/admin/town/) を開けます。gemihub の `ADMIN_EMAILS` に登録した運営者アカウントでログインしてください。店主の管理画面は引き続き [gemihub.net](https://gemihub.net/) です。
- 管理画面で「＋ 店を追加」から公開店舗の URL を読み込み、掲載情報を確認して保存します。「街案内の管理」で地図ごとの掲載対象も選べます。

### 旧 Agent のサンプル

本番イメージでは `TOWN_SAMPLES=true` により、初回の一覧に次の5店を用意します。一度管理画面から保存した一覧は、空の一覧も含めて再起動後も優先します。

- [炉端 灯](https://sample.shops.gemihub.net/s/akari/)・[トラットリア ソーレ](https://sample.shops.gemihub.net/s/trattoria-sole/)・[広東 龍](https://sample.shops.gemihub.net/s/kanton-ryu/) で空席の照会と予約を試せます。架空の店舗なので、氏名と電話番号にはテスト用の値を入力してください。予約は専用のメモリ内に限り、再起動でリセットされます。お店への通知や決済は行いません。
- [文具と器 こまど](https://sample.shops.gemihub.net/s/komado/) は商品と営業時間を問い合わせられる架空の雑貨店です。
- [Num05](https://nail.takeshy.work/) は既存のネイルサロンのデモサイトです。案内からは公開ページにリンクします。

架空4店の写真・デザイン・日英の記事は gemihub-agent の `865b8f7` から取り込みました。5店のエリアは横浜・大倉山です。[大倉山の街案内](https://town.shops.gemihub.net/?town=okurayama) が既定の街です。公開済みの店舗選択と地図がある場合は、そちらを優先します。

Docker イメージは `TOWN_ENABLED=true` で起動します。`SITE_DOMAIN` のワイルドカード内で `town` を案内サイト用に使います。店舗一覧・資料・地図・デザインは既存の非公開バケット `STOREFRONT_BUCKET` の `town/objects/` に保存し、Firestore の `setting/townRelease` で公開する版を指定します。アプリの再起動時に公開中の版を復元します。街案内だけを無効にする場合は環境変数 `TOWN_ENABLED=false` を指定します。

## 起動

Node.js 24 以上を使い、初回はリポジトリのルートで次を実行します。

```sh
npm ci
npm run build:all
npm run dev:town
```

これまでの `npm run dev:agent` と `npm run dev:hybrid` も同じ環境を起動します。いずれか一つを実行してください。

| 画面 | 開発用 URL |
| --- | --- |
| 街案内、端末AI、地図のダウンロード | [localhost:8090](http://localhost:8090/) |
| 街案内の管理画面 | [127.0.0.1:8091](http://127.0.0.1:8091/) |
| 店主の管理画面 | [127.0.0.1:8092](http://127.0.0.1:8092/) |
| 店舗ページの例 | [炉端 灯](http://127.0.0.1:8092/s/akari/) |

`FINDER_PORT`、`ADMIN_PORT`、`SHOP_PORT` で各ポートを変更できます。埋め込みの許可と Cookie の分離にホスト名を使うため、表の `localhost` と `127.0.0.1` を使い分けてください。以前の 8088 番ポートは使いません。

## 同じ画面で相談方法を切り替える

- **通常のAI** が初期設定です。運営側の Gemini 設定または利用者自身の API キーを使い、地域の資料や店舗を検索できます。空席確認・予約はオンラインで行います。詳しくは[飲食店の予約エージェント](restaurant-agent.md)を参照してください。
- **端末AI** は対応ブラウザの LanguageModel API を使います。ダウンロードが必要な場合は「端末AIを準備する」を押します。質問を端末内で処理し、掲載店の紹介・住所・営業時間などを回答します。端末で回答できない場合も、質問を自動でクラウドに転送しません。
- **オフライン地図** では「大倉山をダウンロード」から容量を確認して保存します。通信できないときは同じ URL で保存版が開きます。接続中は「保存した街を開く」から確認できます。保存版に最新の掲載内容を反映するには更新が必要です。地図の作成は[オフライン地図の手順](../town/offline/README.md)を参照してください。

標準の端末AIと地図には Firebase の設定は不要です。端末AIは対応する実機とモデルが必要です。保存版で Firebase AI Logic を使う場合は、`town/firebase.public.example.json` を `town/firebase.public.json` にコピーし、Web アプリの公開設定と App Check のサイトキーを記入して再ビルドします。秘密鍵やサーバー用 API キーは含めないでください。

## 店舗一覧と管理画面

運営者の Google ログインやサーバー側の AI を設定する場合は `town/.env.example` を参考に `town/.env` を用意します。ルートの `.env` はこの起動コマンドでは自動で読み込みません。「街案内の管理」から公開する街を作成し、同じ管理画面の登録店を選択します。特定の街の公開 URL は `/?town=<id>`、保存版は `/saved/<id>/` です。

初回起動時に `town/site/shops.json` からデモ用の一覧を作り、店舗ページと予約先を店舗サーバーのポートに合わせます。管理画面で変更した一覧・公開デザインと地図の設定は `town/tmp/town-<店舗ポート>/` に残ります。デモ店舗と予約はサーバー再起動でリセットされます。

## 既存の店舗サーバー

従来の `npm run build` と `npm start` は店舗サーバー単体を対象にします。永続環境での店舗ファイルは、`SHOP_STORAGE` と `SHOP_FILES_BUCKET` が未指定なら Google Drive に保存します。公開ページ用の `STOREFRONT_BUCKET` だけでは保存先は変わりません。

- `SHOP_STORAGE=drive` は Google Drive を明示的に選びます。
- `SHOP_STORAGE=gcs` または `SHOP_STORAGE` 未指定で `SHOP_FILES_BUCKET` を設定すると、Cloud Storage を使います。専用の非公開バケットを `SHOP_FILES_BUCKET` で指定できます。

設定変更で既存データは移行されません。旧デモ環境のインフラや認証情報はこの構成に含みません。

## 確認方法

```sh
npm run build:all
npm run check:all
npm run check:i18n
npm run test:all
```

`npm run dev:town` を起動した状態で、別のターミナルからブラウザ確認を実行できます。必要に応じて `CHROMIUM_PATH` を指定します。

```sh
npm run test:admin -w town
npm run test:shop-frame -w town
npm run test:device -w town
npm run test:saved-device -w town
npm run test:offline -w town
npm run test:areas -w town
```

`test:device` と `test:saved-device` は既定で端末モデルを模擬します。`test:areas` は一時的な管理画面で地図の公開と更新を検証します。`npm ci` は `vendor/agentify-website/` から共通ランタイムを配置します。再配置には `npm run prepare:town` を使います。

統合元は gemihub の `5ea1198`、gemihub-agent の `865b8f7`、gemihub-hybrid の `38e02eb` です。
