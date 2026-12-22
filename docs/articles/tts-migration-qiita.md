---
title: "OpenAI tts-1 が2027年1月6日に終了予定：MP3定期生成を止めないための移行チェック"
tags: [OpenAI, API, TTS, JavaScript, migration]
---

私は公開の API Deprecation Archive を運営しています。この記事は公式告知の読み解きと、架空の音声生成ジョブを使った移行の検証案です。OpenAI公式の記事ではありません。

## いつ、何が終了するか

2026年12月22日時点の[公式廃止一覧](https://developers.openai.com/api/docs/deprecations)では、2027年1月6日に `tts-1`、`tts-1-hd`、`gpt-4o-mini-tts`（掲載の日時付きスナップショットを含む）が終了予定です。Speech APIそのものの全廃とは別の話です。OpenAIの案内する `gpt-realtime-2.1-mini` は `/v1/audio/speech` にそのまま指定しても移行になりません。Realtime APIで使う必要があります（[公式TTSガイド](https://developers.openai.com/api/docs/guides/text-to-speech)、[Realtimeガイド](https://developers.openai.com/api/docs/guides/realtime-conversations)）。

実際、openHABの[Issue #22829](https://github.com/openhab/openhab-addons/issues/22829)には既定モデルと呼び出し方式が同時に問題になる例があります。これは修正PRへ進んだ公開事例であり、現時点の未解決案件や購入者と見なしていません。

## 1. 依存箇所を特定する

リポジトリを自分の端末で確認します。出力に設定の秘密値が含まれる場合は共有しないでください。

```sh
rg -n 'tts-1|tts-1-hd|gpt-4o-mini-tts|/v1/audio/speech'
```

SDKのデフォルト、環境変数、ジョブスケジューラ、n8n等のワークフローも確認します。ヒットなし＝未使用とは限りません。

## 2. 出力形式ではなく処理全体を設計する

Realtimeからの分割音声は完了イベントを確認して結合し、必要な形式へ変換する処理が要ります。直接MP3が必要なら、組織で採用可能な別のTTSサービスも候補です（例：[Google CloudのMP3出力例](https://docs.cloud.google.com/text-to-speech/docs/samples/tts-quickstart)）。言語・声質、利用規約、費用、データ処理条件は個別に確認します。特に原稿を厳密に読み上げる必要があるとき、実際の全録音との照合が必要です。この記事では音声生成・品質・料金を測っていません。

## 3. 失敗時の二重処理を先に試す

以下は Node.js のみで実行できる状態遷移の最小例です。`node replay.cjs` として実行します。メモリ上の擬似アーティファクトで、実音声もネットワーク送信もありません。`false` は再送ではなく、外部で既に確認した受領を模擬します。実装では永続状態、原子的な保存、配信先の照合を用意してください。

```js
const files = new Map(), index = new Set(), events = new Map();
function job(id, loseAck = false) {
  if (!files.has(id)) files.set(id, "synthetic-complete-artifact");
  index.add(id);
  if (!events.has(id)) events.set(id, "unknown"); // sent; ACK may be lost
  if (!loseAck) events.set(id, "confirmed"); // stand-in for confirmed delivery
  return { files: files.size, index: index.size, state: events.get(id) };
}
console.log(job("demo-job", true));
console.log(job("demo-job", false));
```

期待結果：1回目 `files: 1, index: 1, state: unknown`、照合後 `files: 1, index: 1, state: confirmed`。本番ではこの前後にコード、ファイルデコード、全文の聞き取り、再試行、代替手段を確認します。HTTP成功だけを合格にしないことが重要です。

## 4. 切替前の判定

- 対象の5モデルIDを特定し、旧モデルへ戻す運用を期限後の代替手段としない。
- 旧処理と同じプレーヤーで再生し、途切れ・読み間違い・無音を検査。
- 認識できない配信結果は調査してから再送する。
- 本番実行前に費用とデータ条件を承認する。

[無料のMP3移行ガイド](https://api-deprecation-archive.pages.dev/migration-review/openai-tts-1/?utm_source=qiita&utm_medium=article&utm_campaign=tts-migration-20270106)にはモデル検索もあります。単純な呼び出しなら無料ガイドで十分かもしれません。複数工程を持つ定期ジョブには、1工程を対象に依存箇所、代替候補、切替判定、失敗時対応を整理する任意のUS$149（目安）の個別レビューも用意しています。導入作業やAPI費用は含まず、作業範囲・納期は見積で確認します。問い合わせは同ガイドの非公開窓口から、公開モデル名と架空の処理例だけでお願いします。
