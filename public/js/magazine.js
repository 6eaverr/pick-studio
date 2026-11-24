// 매거진 상세: 카드 미리보기(넘겨보기·썸네일) + 펼쳐보기(3D 책) + 캡션·출처·말투 점수
// 본인 글일 때만 수정·검토·내보내기·삭제 버튼을 보여 줍니다(서버도 403 으로 막음).
import { api } from './api.js';
import { mountLayout, mountMagazineBar, nextStep } from './layout.js';
import { $, $$, esc, date, toast, action, confirmDialog, showError } from './ui.js';
import { drawAllCards } from './cards.js';
import { openBook } from './flipbook.js';

await mountLayout('list');
const content = $('#content');
const id = new URLSearchParams(location.search).get('id');

if (!/^\d+$/.test(id || '')) {
  showError(content, '주소에 매거진 번호가 없습니다.');
} else {
  try {
    const { magazine } = await api(`/api/magazines/${id}`);
    render(magazine);
  } catch (err) {
    if (err.status !== 401) showError(content, err.status === 404 ? '삭제되었거나 없는 매거진입니다.' : err.message);
  }
}

function render(m) {
  document.title = `${m.title} · PICK Studio`;
  mountMagazineBar(m, 'view');
  const step = m.isOwner ? nextStep(m) : null;
  const verified = m.sources.filter(s => s.verified).length;
  // 소유자: 진행 체크리스트 + 다음 할 일 버튼 하나 (Shopify 설정 가이드 방식)
  const checklist = m.isOwner ? `
    <section class="info-block panel next-card" aria-labelledby="nextTitle">
      <div class="next-head"><span class="eyebrow">NEXT STEP</span><h2 id="nextTitle">${esc(step.label)}</h2><p class="muted">${esc(step.hint)}</p></div>
      <ul class="readiness">
        <li class="ok"><span class="dot" aria-hidden="true"></span>카드 ${m.cards.length}장<small>5~8장</small></li>
        <li class="${m.caption ? 'ok' : 'warn'}"><span class="dot" aria-hidden="true"></span>피드 캡션<small>${m.caption ? `${m.caption.length}자` : '비어 있음'}</small></li>
        <li class="${m.sources.length && verified === m.sources.length ? 'ok' : 'warn'}"><span class="dot" aria-hidden="true"></span>출처 확인<small>${verified}/${m.sources.length}</small></li>
        <li id="voiceRow" class="wait"><span class="dot" aria-hidden="true"></span>말투 점수<small>검사 중…</small></li>
      </ul>
      <a class="primary next-cta" href="/${step.tab}.html?id=${m.id}">${esc(step.label)} →</a>
    </section>` : `
    <section class="info-block panel"><h2>매거진 정보</h2>
      <dl class="facts"><dt>에디터</dt><dd>${esc(m.author.nickname)}</dd><dt>키워드</dt><dd>${esc(m.keyword)}</dd><dt>카드</dt><dd>${m.cards.length}장</dd><dt>수정</dt><dd>${date(m.updatedAt)}</dd></dl>
      <div id="voiceRow" class="voice-inline muted">말투 점수 검사 중…</div>
    </section>`;
  content.innerHTML = `
    <div class="detail-layout">
      <section class="viewer panel" aria-label="카드 미리보기">
        <div class="viewer-stage" id="stage"><p class="muted">카드를 그리는 중…</p></div>
        <div class="viewer-nav"><button id="prev" aria-label="이전 카드">‹</button><span id="pos">-</span><button id="next" aria-label="다음 카드">›</button></div>
        <div class="thumbs" id="thumbs"></div>
        <button class="secondary" id="bookBtn" style="width:100%;margin-top:12px">📖 매거진처럼 펼쳐보기</button>
      </section>
      <div class="info-stack">
        ${checklist}
        <section class="info-block panel"><h2>캡션</h2>${m.caption ? `<p class="caption-text">${esc(m.caption)}</p>` : `<p class="muted">캡션이 없습니다.${m.isOwner && m.status !== 'PUBLISHED' ? ` <a class="text-link" href="/edit.html?id=${m.id}&tab=caption">캡션 쓰기 →</a>` : ''}</p>`}</section>
        <section class="info-block panel"><h2>출처 <span class="muted">${verified}/${m.sources.length} 확인</span></h2>
          ${m.sources.length ? `<ul class="source-list">${m.sources.map(s => `<li><span class="mark ${s.verified ? 'ok' : 'no'}">${s.verified ? '✓ 확인' : '· 미확인'}</span><span><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a> <small>${esc(s.outlet)}</small></span></li>`).join('')}</ul>` : '<p class="muted">등록된 출처가 없습니다.</p>'}
        </section>
        ${m.isOwner ? '<div class="danger-zone"><span class="muted">더 이상 필요 없나요?</span><button class="quiet danger-text" id="deleteBtn">매거진 삭제</button></div>' : ''}
      </div>
    </div>`;

  if (m.isOwner) $('#deleteBtn').onclick = action(async () => {
    if (!(await confirmDialog('매거진 삭제', `‘${m.title}’과(와) 카드 ${m.cards.length}장, 출처 ${m.sources.length}개를 삭제합니다. 되돌릴 수 없습니다.`, { ok: '삭제', danger: true }))) return;
    await api(`/api/magazines/${m.id}`, { method: 'DELETE' });
    toast('삭제했습니다.');
    location.href = '/magazines.html?mine=1';
  });

  loadViewer(m);
  loadVoice(m);
}

async function loadViewer(m) {
  const stage = $('#stage'), thumbs = $('#thumbs');
  const total = m.cards.length, pages = [];
  let index = 0;
  const main = document.createElement('canvas');
  main.width = 1080; main.height = 1350;
  main.setAttribute('role', 'img');
  thumbs.innerHTML = m.cards.map((_, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}번째 카드 보기" disabled></button>`).join('');
  const buttons = $$('button', thumbs);
  buttons.forEach((b, i) => { b.onclick = () => show(i); });
  // 한 장 그려질 때마다 썸네일을 채우고, 첫 장은 바로 크게 보여 줌
  const drawing = drawAllCards(m, (i, page) => {
    pages[i] = page;
    const t = document.createElement('canvas'); t.width = 216; t.height = 270;
    t.getContext('2d').drawImage(page, 0, 0, 216, 270);
    buttons[i].append(t); buttons[i].disabled = false;
    if (i === 0) { stage.innerHTML = ''; stage.append(main); show(0); }
    else if (i === index) show(i);
  });
  function show(i) {
    index = Math.max(0, Math.min(total - 1, i));
    if (!pages[index]) return; // 아직 그리는 중이면 다 그린 뒤 표시
    main.getContext('2d').drawImage(pages[index], 0, 0);
    main.setAttribute('aria-label', `${index + 1}번째 카드: ${m.cards[index]?.headline || ''}`);
    $('#pos').textContent = `${index + 1} / ${total}`;
    $('#prev').disabled = index === 0; $('#next').disabled = index === total - 1;
    buttons.forEach((b, k) => b.setAttribute('aria-current', String(k === index)));
  }
  $('#prev').onclick = () => show(index - 1);
  $('#next').onclick = () => show(index + 1);
  // 펼쳐보기는 모든 카드를 다 그린 뒤에
  const book = async opener => openBook(await drawing, m.title, index, opener);
  main.onclick = () => book(main);
  $('#bookBtn').onclick = action(async () => {
    $('#bookBtn').textContent = pages.filter(Boolean).length < total ? '카드를 준비하는 중…' : '📖 매거진처럼 펼쳐보기';
    await book($('#bookBtn'));
    $('#bookBtn').textContent = '📖 매거진처럼 펼쳐보기';
  });
  addEventListener('keydown', e => {
    if (document.querySelector('.book-viewer, dialog[open]') || e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });
  await drawing;
}

async function loadVoice(m) {
  const row = $('#voiceRow');
  try {
    const v = await api(`/api/magazines/${m.id}/voice`);
    const total = v.cards.reduce((n, c) => n + c.issues.length, 0) + v.overall.length;
    if (m.isOwner) {
      row.className = v.score >= 80 ? 'ok' : 'warn';
      row.innerHTML = `<span class="dot" aria-hidden="true"></span>말투 점수 <b>${v.score}</b><small>${total ? `고칠 곳 ${total}군데` : '깔끔해요'}</small>`;
    } else {
      row.innerHTML = `말투 점수 <b>${v.score}</b> / 100`;
    }
  } catch (err) {
    row.innerHTML = m.isOwner ? `<span class="dot" aria-hidden="true"></span>말투 점수<small>${esc(err.message)}</small>` : esc(err.message);
  }
}
