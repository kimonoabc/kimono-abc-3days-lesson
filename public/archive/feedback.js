'use strict';
(() => {
  const root = document.querySelector('#lesson-feedback');
  if (!root) return;
  const lessons = { all: 'レッスン全体・サイトについて', juban: '長襦袢の着方', kimono: '着物の着方', nagoya: '名古屋帯の結び方' };
  const lessonId = document.body.dataset.lesson || 'all';
  root.innerHTML = `<h2>質問・気になるところ・感想</h2>
    <p>分かりにくかったところや、写真・説明で気になったこと、やってみた感想をお聞かせください。<br>届いた内容は、まずさきこだけが確認します。</p>
    <div class="feedback-actions"><button type="button" class="feedback-button" data-feedback-open>質問・感想を送る</button><a class="feedback-link" href="#lesson-qa">みんなの質問と回答を見る ↓</a></div>
    <section class="feedback-faq" id="lesson-qa" aria-labelledby="qa-heading"><h3 id="qa-heading">みんなの質問と回答</h3><div id="qa-list"></div></section>`;
  const list = root.querySelector('#qa-list');
  const qa = (window.LESSON_QA || []).filter(q => lessonId === 'all' || q.lesson === lessonId || q.lesson === 'all');
  const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  if (!qa.length) list.append(el('p', '掲載する質問と回答がまとまったら、こちらでご紹介します。', 'feedback-empty'));
  for (const q of qa) {
    const details = document.createElement('details');
    details.append(el('summary', 'Q. ' + q.question));
    if (lessonId === 'all') details.append(el('p', lessons[q.lesson] || '', 'qa-location'));
    if (q.location) details.append(el('p', q.location, 'qa-location'));
    details.append(el('p', 'A. ' + q.answer, 'qa-answer')); list.append(details);
  }
  const dialog = document.createElement('dialog'); dialog.id = 'feedback-dialog'; dialog.setAttribute('aria-labelledby', 'feedback-title');
  dialog.innerHTML = `<button type="button" class="feedback-close" aria-label="質問フォームを閉じる">×</button>
    <h2 id="feedback-title">質問・感想を送る</h2>
    <p>投稿内容はほかの受講生さんには表示されません。<br>お名前・連絡先などの個人情報は、本文に書かずにお送りください。</p>
    <form class="feedback-form">
      <div class="feedback-row"><label>講座<select name="lesson" required>${Object.entries(lessons).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select></label>
      <label>種類<select name="category" required><option value="question">質問</option><option value="correction">写真・説明で気になった点</option><option value="impression">感想</option></select></label></div>
      <label>どこのことですか？ <small>任意・動画の時刻、図解や写真の番号など</small><input name="location" maxlength="160" placeholder="例：動画 25:27／実践写真 08"></label>
      <label>内容 <small>必須・2〜3,000文字</small><textarea name="message" required minlength="2" maxlength="3000" rows="5" placeholder="分からなかったこと、気になったこと、感想などを書いてください。"></textarea></label>
      <span class="feedback-counter" aria-live="off">0 / 3,000文字</span>
      <label>お名前・ニックネーム <small>任意・空欄でも送れます</small><input name="nickname" maxlength="40" autocomplete="off"></label>
      <label class="feedback-consent"><input name="allowQa" type="checkbox"><span>この内容を整理し、お名前を伏せて「質問と回答」に掲載してもかまいません。<br><small>任意です。チェックしなくても送信できます。</small></span></label>
      <label class="feedback-hp" aria-hidden="true">この欄は空欄にしてください<input name="website" tabindex="-1" autocomplete="off"></label>
      <p class="feedback-status" role="status" aria-live="polite"></p>
      <button type="submit" class="feedback-button">さきこに送る</button>
    </form><div class="feedback-success" hidden role="status" tabindex="-1"><p></p></div>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form'), field = name => form.elements.namedItem(name), status = dialog.querySelector('.feedback-status'), success = dialog.querySelector('.feedback-success'), send = form.querySelector('[type=submit]');
  let submissionId = null, inFlight = false, returnFocus = null;
  const resetId = () => { submissionId = null; };
  form.addEventListener('input', resetId);
  form.addEventListener('change', resetId);
  field('message').addEventListener('input', () => { dialog.querySelector('.feedback-counter').textContent = field('message').value.length.toLocaleString() + ' / 3,000文字'; });
  function open(trigger) {
    if (inFlight) return;
    if (location.hostname === 'kimono-abc-3days-lesson.pages.dev') {
      location.assign('https://kimono-abc-lesson.pages.dev/' + (lessonId === 'all' ? '' : lessonId + '.html') + '#lesson-feedback');
      return;
    }
    returnFocus = trigger;
    if (form.hidden) { form.reset(); form.hidden = false; success.hidden = true; submissionId = null; dialog.querySelector('.feedback-counter').textContent = '0 / 3,000文字'; }
    status.textContent = '';
    field('lesson').value = lessonId;
    if (trigger.dataset.feedbackLocation) field('location').value = trigger.dataset.feedbackLocation;
    else if (!field('location').value) {
      const hash = new URLSearchParams(location.hash.slice(1)), view = hash.get('view'), t = Number(hash.get('t'));
      field('location').value = view === 'photos' && hash.get('step') ? '実践写真 ' + hash.get('step') : view === 'diagram' ? '図解で見る' : view === 'summary' ? '図解でまとめて見る' : view === 'video' && t > 0 ? `動画 ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : '';
    }
    dialog.showModal();
  }
  document.addEventListener('click', e => { const trigger = e.target.closest('[data-feedback-open]'); if (trigger) open(trigger); });
  dialog.querySelector('.feedback-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => returnFocus?.focus());
  dialog.addEventListener('cancel', e => { if (inFlight) e.preventDefault(); });
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (inFlight || !form.reportValidity()) return;
    inFlight = true; send.disabled = true; send.textContent = '送信しています…'; status.textContent = ''; status.dataset.error = 'false';
    const body = { id: submissionId || crypto.randomUUID(), lesson: field('lesson').value, category: field('category').value, location: field('location').value.trim(), message: field('message').value.trim(), nickname: field('nickname').value.trim(), allowQa: field('allowQa').checked, website: field('website').value };
    submissionId = body.id;
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
    for (const control of form.elements) control.disabled = true;
    try {
      const response = await fetch('/api/lesson-feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || '送信を確認できませんでした。');
      form.hidden = true; success.hidden = false;
      success.querySelector('p').textContent = `お送りいただき、ありがとうございます。さきこが確認します。\n受付番号：${result.receipt.slice(0, 8)}\n${body.allowQa ? '掲載する場合は、お名前を伏せ、回答と一緒にご紹介します。' : '投稿内容は、ほかの受講生さんには公開されません。'}`;
      field('message').value = ''; field('nickname').value = ''; success.focus();
    } catch (error) {
      status.dataset.error = 'true'; status.textContent = (error.name === 'AbortError' ? '送信結果を確認できませんでした。' : error.message) + '\n入力した内容は残っています。通信状況を確認して、もう一度お試しください。';
    } finally {
      clearTimeout(timer); inFlight = false;
      for (const control of form.elements) control.disabled = false;
      send.textContent = 'さきこに送る';
    }
  });
})();
