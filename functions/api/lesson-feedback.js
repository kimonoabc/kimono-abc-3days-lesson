// Write-only inbox. Reading submissions is restricted to the owner's Cloudflare dashboard.
const HOST = 'kimono-abc-lesson.pages.dev';
const MAX_BYTES = 24000;
function reply(status, body) {
  return Response.json(body, { status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Allow': 'POST', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'"
  }});
}
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.hostname !== HOST) return reply(404, { error: '見つかりません。' });
  if (request.method !== 'POST') return reply(405, { error: '送信フォームからご利用ください。' });
  if (request.headers.get('Origin') !== url.origin) return reply(403, { error: '講座のページから送信してください。' });
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')) return reply(415, { error: '送信形式を確認してください。' });
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES) return reply(413, { error: '内容を短くして送信してください。' });
  let body;
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400, { error: '内容を入力してください。' });
    const chunks = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); return reply(413, { error: '内容を短くして送信してください。' }); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch { return reply(400, { error: '送信内容を確認してください。' }); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, { error: '送信内容を確認してください。' });
  if (body.website) return reply(400, { error: '送信できませんでした。ページを開き直してください。' });
  const fields = { nickname: 40, location: 160, message: 3000 };
  for (const [key, max] of Object.entries(fields)) {
    if (typeof body[key] !== 'string' || body[key].length > max) return reply(400, { error: '文字数と入力内容を確認してください。' });
    body[key] = body[key].trim();
  }
  if (!['juban', 'kimono', 'nagoya', 'all'].includes(body.lesson) ||
      !['question', 'correction', 'impression'].includes(body.category) ||
      body.message.length < 2 || typeof body.allowQa !== 'boolean' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id || '')) {
    return reply(400, { error: '講座・種類・内容を確認してください。内容は2文字以上で入力してください。' });
  }
  if (!env.LESSON_FEEDBACK) return reply(503, { error: 'ただいま受付を利用できません。入力した内容を控えて、時間をおいてお試しください。' });
  try {
    await env.LESSON_FEEDBACK.prepare(
      'INSERT OR IGNORE INTO lesson_feedback (id, received_at, lesson, category, nickname, location, message, allow_qa) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(body.id, new Date().toISOString(), body.lesson, body.category, body.nickname, body.location, body.message, body.allowQa ? 1 : 0).run();
    return reply(201, { ok: true, receipt: body.id });
  } catch {
    // Do not put message contents or database errors in responses/logs.
    return reply(503, { error: '保存を確認できませんでした。入力した内容を控えて、もう一度お試しください。' });
  }
}
