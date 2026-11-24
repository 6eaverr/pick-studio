// 매거진 목록: 범위 탭(전체 / 내 매거진) + 상태 칩 + 검색(?q) + 종류. 필터는 주소창에도 반영(새로고침·공유해도 유지).
// 내 매거진에서는 상태 칩에 개수를 보여 주고, 카드마다 "다음 할 일"을 붙여 바로 이어서 작업할 수 있게 합니다.
import { api } from './api.js';
import { mountLayout, myCounts } from './layout.js';
import { $, $$, esc, statusBadge, typeBadge, date, toast, showError, STATUS_LABEL } from './ui.js';
import { drawMagazineCard, drawAllCards } from './cards.js';
import { openBook } from './flipbook.js';
import { STATUS_FLOW } from '/shared/status-rules.js';

const PAGE_SIZE = 24;
const params = new URLSearchParams(location.search);
const state = {
  q: params.get('q') || '',
  status: STATUS_FLOW.includes(params.get('status')) ? params.get('status') : '',
  type: params.get('type') || '',
  mine: params.get('mine') === '1',
};
const controls = { q: $('#q'), type: $('#type') };
controls.q.value = state.q;
controls.type.value = state.type;

await mountLayout(state.mine ? 'mine' : 'list');

let page = 1, loaded = 0, requestId = 0;

function currentQuery() {
  const p = new URLSearchParams();
  const q = controls.q.value.trim();
  if (q) p.set('q', q);
  if (state.status) p.set('status', state.status);
  if (controls.type.value) p.set('type', controls.type.value);
  if (state.mine) p.set('mine', '1');
  return p;
}

function renderChrome() {
  $('#eyebrow').textContent = state.mine ? 'MY WORKSPACE' : 'PICK MAGAZINE ARCHIVE';
  $('#heading').innerHTML = state.mine ? '내 <span>매거진</span>' : '매거진 <span>둘러보기</span>';
  $('#subheading').textContent = state.mine ? '만들고 있는 매거진을 상태별로 모아 봤어요. 카드를 누르면 이어서 작업할 수 있어요.' : '모든 에디터가 만든 매거진을 둘러보세요. 표지를 누르면 자세히, 📖 를 누르면 책처럼 펼쳐볼 수 있어요.';
  for (const [el, on] of [[$('#scopeAll'), !state.mine], [$('#scopeMine'), state.mine]]) { el.classList.toggle('on', on); el.setAttribute('aria-selected', String(on)); }
  renderChips();
}

let counts = null;
function renderChips() {
  const show = n => (state.mine && counts && n !== undefined ? ` <span class="count">${n}</span>` : '');
  const chip = (value, label, n) => `<button type="button" role="radio" data-status="${value}" aria-checked="${state.status === value}" class="${state.status === value ? 'on' : ''}">${label}${show(n)}</button>`;
  $('#statusChips').innerHTML = chip('', '전체', counts?.ALL) + STATUS_FLOW.map(s => chip(s, STATUS_LABEL[s], counts?.[s])).join('');
}

myCounts().then(c => {
  counts = c;
  if (c?.ALL) $('#mineCount').textContent = c.ALL;
  renderChips();
});

// 내 매거진 카드: 다음에 할 일을 한 줄로
const NEXT_HINT = { DRAFT: '이어서 쓰기', REVIEW: '출처 확인 · 승인', APPROVED: '내보낼 수 있어요', PUBLISHED: '게시됨' };
function cardHtml(m) {
  const todo = m.isOwner && state.mine ? `<span class="todo todo-${m.status.toLowerCase()}">${esc(NEXT_HINT[m.status] || '')}</span>` : '';
  return `<div class="cover-wrap"><canvas aria-hidden="true"></canvas><button class="peek" type="button" data-peek="${m.id}" aria-label="${esc(m.title)} 펼쳐보기">📖 펼쳐보기</button></div>
    <strong>${esc(m.title)}</strong>
    <small>${state.mine ? '' : `${esc(m.author.nickname)}${m.isOwner ? ' (나)' : ''} · `}${m._count.cards}장 · ${date(m.updatedAt)}</small>
    <span class="meta">${statusBadge(m.status)}${typeBadge(m.type)}${todo}</span>`;
}

// 내 매거진에서는 상태에 맞는 화면으로 바로 (작성 중 → 편집, 검토 중 → 검토, 승인 이후 → 내보내기)
const OWNER_PAGE = { DRAFT: 'edit', REVIEW: 'review', APPROVED: 'export', PUBLISHED: 'magazine' };
function hrefFor(m) {
  return `/${m.isOwner && state.mine ? OWNER_PAGE[m.status] || 'magazine' : 'magazine'}.html?id=${m.id}`;
}

async function load(reset) {
  const id = ++requestId;
  if (reset) { page = 1; loaded = 0; }
  const query = currentQuery();
  history.replaceState(null, '', query.toString() ? `?${query}` : location.pathname);
  renderChrome();
  query.set('page', page); query.set('limit', PAGE_SIZE);
  let data;
  try {
    data = await api(`/api/magazines?${query}`);
  } catch (err) {
    if (id === requestId && err.status !== 401) showError($('#grid'), err.message);
    return;
  }
  if (id !== requestId) return; // 더 최근 검색이 있으면 버림
  const grid = $('#grid');
  if (reset) grid.innerHTML = '';
  if (!data.total) {
    const filtered = controls.q.value.trim() || state.status || controls.type.value;
    const title = filtered ? '조건에 맞는 매거진이 없습니다' : state.mine ? '아직 만든 매거진이 없어요' : '아직 매거진이 없습니다';
    const text = filtered ? '검색어나 필터를 바꿔 보세요.' : '키워드 하나로 AI 초안을 만들거나, 템플릿에 직접 써 보세요.';
    grid.innerHTML = `<div class="empty-state panel" style="grid-column:1/-1"><b>${title}</b><p>${text}</p>${filtered ? '<button class="secondary" id="clearFilters">필터 지우기</button> ' : ''}<a class="primary" href="/edit.html">＋ 새 매거진</a></div>`;
    $('#clearFilters')?.addEventListener('click', () => { controls.q.value = ''; controls.type.value = ''; state.status = ''; load(true); });
  }
  for (const m of data.magazines) {
    const a = document.createElement('a');
    a.className = 'archive-card';
    a.href = hrefFor(m);
    a.innerHTML = cardHtml(m);
    grid.append(a);
    drawMagazineCard(a.querySelector('canvas'), m, 0);
  }
  loaded += data.magazines.length;
  $('#count').textContent = data.total ? `${data.total}개${loaded < data.total ? ` 중 ${loaded}개` : ''}` : '';
  $('#more').hidden = loaded >= data.total;
}

// 검색어는 입력이 멈추면(0.3초) 검색
let timer;
controls.q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => load(true), 300); });
$('#filters').addEventListener('submit', e => { e.preventDefault(); clearTimeout(timer); load(true); });
controls.type.addEventListener('change', () => load(true));
$('#statusChips').addEventListener('click', e => {
  const b = e.target.closest('[data-status]');
  if (!b) return;
  state.status = b.dataset.status;
  load(true);
});
$$('[data-scope]').forEach(b => b.addEventListener('click', () => {
  const mine = b.dataset.scope === 'mine';
  if (mine === state.mine) return;
  state.mine = mine;
  mountLayout(mine ? 'mine' : 'list');
  load(true);
}));
$('#more').addEventListener('click', () => { page += 1; load(false); });

// 📖 펼쳐보기: 전체 카드를 받아 3D 책으로
$('#grid').addEventListener('click', async e => {
  const btn = e.target.closest('[data-peek]');
  if (!btn) return;
  e.preventDefault();
  if (btn.disabled) return;
  btn.disabled = true; btn.textContent = '펼치는 중…';
  try {
    const { magazine } = await api(`/api/magazines/${btn.dataset.peek}`);
    openBook(await drawAllCards(magazine), magazine.title, 0, btn);
  } catch (err) {
    if (err.status !== 401) toast(err.message);
  } finally {
    btn.disabled = false; btn.textContent = '📖 펼쳐보기';
  }
});

load(true);
