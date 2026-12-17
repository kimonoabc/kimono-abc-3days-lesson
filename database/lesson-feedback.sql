-- Private inbox, read through the authenticated Cloudflare dashboard only.
CREATE TABLE IF NOT EXISTS lesson_feedback (
  id TEXT PRIMARY KEY,
  received_at TEXT NOT NULL,
  lesson TEXT NOT NULL CHECK(lesson IN ('juban','kimono','nagoya','all')),
  category TEXT NOT NULL CHECK(category IN ('question','correction','impression')),
  nickname TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  allow_qa INTEGER NOT NULL DEFAULT 0 CHECK(allow_qa IN (0,1)),
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewed','answered')),
  answer_draft TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS feedback_received ON lesson_feedback(received_at DESC);
CREATE VIEW IF NOT EXISTS inbox AS
SELECT id AS '受付番号', datetime(received_at, '+9 hours') AS '受信日時_日本時間',
  CASE lesson WHEN 'juban' THEN '長襦袢' WHEN 'kimono' THEN '着物' WHEN 'nagoya' THEN '名古屋帯' ELSE '全体' END AS '講座',
  CASE category WHEN 'question' THEN '質問' WHEN 'correction' THEN '気になる点' ELSE '感想' END AS '種類',
  nickname AS 'お名前', location AS '対象の場面', message AS '内容',
  CASE allow_qa WHEN 1 THEN '同意あり' ELSE '同意なし' END AS '匿名Q&A掲載',
  status AS '確認状態', answer_draft AS '回答下書き'
FROM lesson_feedback ORDER BY received_at DESC;
