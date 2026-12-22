# Agent と Hybrid の開発

店舗・予約・管理画面はルートの `server/` と `src/` で共通です。街の案内サイトは npm ワークスペースとして切り替えます。

| 起動コマンド | 開く場所 | 機能 |
| --- | --- | --- |
| `npm run dev:agent` | [お店さがし](http://localhost:8090/) | 店舗の比較、店舗ページの埋め込み、空席の確認と予約 |
| `npm run dev:hybrid` | [街の案内](http://localhost:8088/) | 架空の店舗、街の保存、オフラインの地図と検索、Firebase AI Logic 連携 |

## 初回の準備

Node.js 24 以上を使い、リポジトリのルートで実行します。

```sh
npm ci
npm run build:all
```

次に上の表から起動コマンドを選びます。デモ店舗と予約はメモリ上にあり、サーバーの再起動で初期状態に戻ります。ブラウザに保存した街はそのブラウザのストレージに残ります。

### Agent

親サイトは `agent/` です。起動すると[親の管理画面](http://127.0.0.1:8091/)と[店舗デモ](http://127.0.0.1:8092/s/akari/)も開けます。埋め込みの許可と Cookie の分離にホスト名を使うため、表とリンクの `localhost` と `127.0.0.1` を使い分けてください。

ポートは `FINDER_PORT`、`ADMIN_PORT`、`SHOP_PORT` で変更できます。デモでは起動時に `agent/tmp/demo-<店舗ポート>/` で店舗一覧と接続先を再構築します。

サーバー側の AI や管理者の認証を使う場合は、`agent/.env.example` を参考に `agent/.env` を用意します。この起動コマンドではルートの `.env` を自動で読み込みません。公開するエージェント、予約確認、親との通信の詳細は[飲食店の予約エージェント](restaurant-agent.md)を参照してください。

### Hybrid

`hybrid/` の起動コマンドはブラウザ用バンドルと街の保存用データを生成し、店舗ページも同じポートで配信します。地図・検索と店舗の閲覧には Firebase の設定は不要です。

クラウド推論を使う場合は利用先の Firebase で AI Logic と App Check を設定し、`hybrid/firebase.public.example.json` を `hybrid/firebase.public.json` にコピーします。Web アプリの公開設定、reCAPTCHA Enterprise のサイトキー、利用するモデルを記入して再起動します。この設定はブラウザに配信されます。サービスアカウントの秘密鍵やサーバー用の API キーを入れないでください。端末内推論の可否はブラウザと端末に依存します。

標準のデモでは永続的な街の管理機能は無効です。有効にする場合は `HYBRID_TOWN_ADMIN` と `HYBRID_FIREBASE_PROJECT` に加え、`hybrid/scripts/hybrid-server.mjs` が検証する専用プロジェクトの認証・保存先・メール設定が必要です。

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

`npm run prepare:town` は共通の `vendor/agentify-website/` から各ワークスペースのランタイムを配置します。`npm ci` と上記の一括コマンドでも実行されます。生成先の `site/runtime/` と各ワークスペース内の `vendor/` は Git の管理対象外です。

統合元は gemihub の `5ea1198`、gemihub-agent の `865b8f7`、gemihub-hybrid の `38e02eb` です。店舗側のエージェントは `server/agentic.ts` と `agentic/site/` を共用し、Hybrid 固有の表示と通信を `agentic/hybrid/` で切り替えます。
