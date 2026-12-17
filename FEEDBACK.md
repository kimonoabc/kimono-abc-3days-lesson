# 質問・感想の運用

本人決定（2026-12-17）：投稿はまずさきこさんだけが読む。役立つ質問は、あとから回答と一緒に掲載する。

## 投稿を確認

- Cloudflareの本人アカウントで、D1 `kimono-abc-lesson-feedback` のExplore Dataを開く。
- 管理画面：https://dash.cloudflare.com/ed58c8e47db79a754259df3bc80877f7/workers/d1/databases/d04f5c78-752f-4428-9322-f0f98094426c/studio
- `inbox` ビューは日本語の見出し、`lesson_feedback` は元テーブル。Consoleで `SELECT * FROM inbox;` でも確認できる。
- 受信メール通知は付けていない。Cloudflareへログインして確認する。投稿原文・名前をGitHub、公開ファイル、公開スクリーンショットへ保存しない。
- `status` はnew/reviewed/answered、`answer_draft` は非公開の下書き。いずれを変更しても自動公開はされない。

## 回答を掲載

1. 掲載同意 `allow_qa = 1` の質問から選び、本人が回答を確認する。同意なしは別途本人同意を得るまで掲載しない。
2. 氏名や個人が分かる記述を除き、質問を整理する。感想の自動転載はしない。
3. `public/archive/lesson-qa.js` の `window.LESSON_QA` へ必要な質問と回答だけ追加。
4. 項目は `{ id: 'qa-001', lesson: 'juban', question: '承認された質問', answer: '本人確認済みの回答', location: '実践写真 08' }`。lessonはjuban/kimono/nagoya/all。
5. GitHub mainへ差分確認後pushし、Cloudflareで反映確認。全体目次と該当講座に表示される。

## 実装

- 書込専用 `POST /api/lesson-feedback`。GETは405で、公開の一覧・個別取得APIは作らない。
- 本番Pages `kimono-abc-lesson` のみD1接続 `LESSON_FEEDBACK` を設定。旧募集LPは変更しない。旧archiveのフォームボタンは現行サイトへ移動する。
- DB ID：d04f5c78-752f-4428-9322-f0f98094426c。schemaは `database/lesson-feedback.sql`。
- 投稿値はSQLパラメーターで保存。本文ログなし。表示時のQ&AはtextContentを使う。
- 任意名40文字・対象場面160文字・本文2〜3,000文字、本文24KB上限、型・種類・Originを検査、スパム向けの空欄項目、UUIDで同じ送信の再試行による二重保存を防ぐ。
- 投稿フォームはログイン不要。専用のボット認証・送信頻度制限は未追加。必要になったら受信状況を踏まえ追加する。
- 公開保存先には原文や回答下書きを含めない。公開QAは別の静的ファイルに限る。プレビューにはD1を接続しない。
