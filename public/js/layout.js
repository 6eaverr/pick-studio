// 로그인 후 화면 공통 틀
//  - 왼쪽 내비게이션(데스크톱) / 아래 탭 바(휴대폰, 인스타그램 앱처럼 가운데 ＋ 버튼)
//  - 매거진 화면 공통 상단 바(mountMagazineBar): 제목 · 진행 단계 · 탭(미리보기/편집/검토/내보내기) · "다음 할 일" 버튼 하나
// 로그인 안 됐으면 api() 가 401 을 받아 로그인 화면으로 보냅니다.
import { api } from './api.js';
import { $, esc, action, toast, statusBadge, typeBadge } from './ui.js';
import { STATUS_FLOW, STATUS_LABEL, approvalBlockers, canExport } from '/shared/status-rules.js';

const ICON = {
  list: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
  mine: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
  templates: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
};

// 내 매거진 상태별 개수 (사이드바 배지·목록 칩에 같이 씀, 화면당 한 번만 요청)
let countsPromise;
export function myCounts() {
  countsPromise ??= Promise.all(['', ...STATUS_FLOW].map(s => api(`/api/magazines?mine=1&limit=1${s ? `&status=${s}` : ''}`).then(r => [s || 'ALL', r.total])))
    .then(Object.fromEntries)
    .catch(() => null);
  return countsPromise;
}

export async function mountLayout(active) {
  const { user } = await api('/auth/me');
  const nav = (key, href, label, extra = '') => `<a data-nav="${key}" class="nav${active === key ? ' active' : ''}" href="${href}"${active === key ? ' aria-current="page"' : ''}><span aria-hidden="true">${ICON[key]}</span> ${label}${extra}</a>`;
  $('#sidebar').innerHTML = `
    <a class="brand" href="/magazines.html" aria-label="PICK Studio 홈"><span class="ring"><img src="/assets/pick-logo.jpg" alt="PICK 로고"></span><span>pick<span class="brand-dot">.</span><small>EDITORIAL STUDIO</small></span></a>
    <a class="primary new-button${active === 'new' ? ' active' : ''}" href="/edit.html">＋ 새 매거진</a>
    <div class="nav-label">WORKSPACE</div>
    ${nav('list', '/magazines.html', '둘러보기')}
    ${nav('mine', '/magazines.html?mine=1', '내 매거진', '<span class="nav-count" id="navCount" hidden></span>')}
    ${nav('templates', '/templates.html', '템플릿 6종')}
    <div class="profile"><span class="ring"><img src="/assets/pick-logo.jpg" alt=""></span>
      <div><span class="profile-name">${esc(user.nickname)}</span><small>${esc(user.email)}</small></div>
      <button class="quiet logout" id="logoutBtn">로그아웃</button></div>`;

  // 휴대폰: 아래 탭 바 (엄지로 닿는 곳에 주요 메뉴, 가운데는 만들기)
  document.querySelector('.tabbar')?.remove();
  const tab = (key, href, label) => `<a data-nav="${key}" href="${href}" class="${active === key ? 'on' : ''}"${active === key ? ' aria-current="page"' : ''}><span aria-hidden="true">${ICON[key]}</span>${label}</a>`;
  document.body.insertAdjacentHTML('beforeend', `<nav class="tabbar" aria-label="하단 메뉴">
    ${tab('list', '/magazines.html', '둘러보기')}
    <a href="/edit.html" class="tab-new${active === 'new' ? ' on' : ''}" aria-label="새 매거진 만들기"><span aria-hidden="true">${ICON.plus}</span></a>
    ${tab('mine', '/magazines.html?mine=1', '내 매거진')}
  </nav>`);

  $('#logoutBtn').onclick = action(async () => {
    await api('/auth/logout', { method: 'POST' });
    toast('로그아웃했습니다.');
    location.href = '/login.html';
  });
  document.body.classList.remove('loading');

  // 진행 중(작성 중 + 검토 중) 개수를 내 매거진 옆에 (기다리지 않음)
  myCounts().then(c => {
    const n = c ? (c.DRAFT || 0) + (c.REVIEW || 0) : 0;
    const el = $('#navCount');
    if (el && n) { el.textContent = n; el.title = `진행 중 ${n}개`; el.hidden = false; }
  });
  return user;
}

// 화면을 그린 뒤 메뉴 강조만 바꿀 때 (예: 상세 화면이 내 매거진이면 '내 매거진')
export function setActiveNav(key) {
  document.querySelectorAll('[data-nav]').forEach(a => {
    const on = a.dataset.nav === key;
    a.classList.toggle(a.classList.contains('nav') ? 'active' : 'on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

// ── 매거진 공통 상단 바 ──
// 지금 상태에서 사용자가 해야 할 "다음 할 일" 하나 (Shopify·GitHub PR 처럼 버튼 하나로 안내)
export function nextStep(m) {
  if (m.status === 'DRAFT') return { tab: 'review', label: '검토 요청하기', hint: '원고를 다 썼다면 검토로 넘겨요.' };
  if (m.status === 'REVIEW') {
    return approvalBlockers(m.sources).length
      ? { tab: 'review', label: '출처 확인하기', hint: `출처 ${m.sources.filter(s => s.verified).length}/${m.sources.length}개 확인됨. 모두 확인하면 승인할 수 있어요.` }
      : { tab: 'review', label: '승인하기', hint: '출처를 모두 확인했어요. 승인하면 내보낼 수 있어요.' };
  }
  if (m.status === 'APPROVED') return { tab: 'export', label: '카드 내보내기', hint: '카드 이미지 ZIP을 받아 인스타그램에 올리세요.' };
  return { tab: 'export', label: '다시 내려받기', hint: '게시 완료된 매거진입니다.' };
}

const TAB_HREF = { view: 'magazine', edit: 'edit', review: 'review', export: 'export' };
const hrefFor = (tab, id) => `/${TAB_HREF[tab]}.html?id=${id}`;

// m: 매거진(상세 응답), active: 'view' | 'edit' | 'review' | 'export'
// beforeNavigate: 편집 화면처럼 떠나기 전에 저장이 필요할 때
export function mountMagazineBar(m, active, { beforeNavigate } = {}) {
  const bar = $('#magbar');
  if (!bar) return;
  const owner = m.isOwner;
  setActiveNav(owner ? 'mine' : 'list');
  const at = STATUS_FLOW.indexOf(m.status);
  const step = owner ? nextStep(m) : null;
  const tabs = owner ? [
    ['view', '미리보기'],
    ['edit', m.status === 'PUBLISHED' ? '원고 보기' : '편집'],
    ['review', '검토 · 승인'],
    ['export', `내보내기${canExport(m.status) ? '' : ` <i class="lock" title="승인 후 열려요">${ICON.lock}</i>`}`],
  ] : [];
  bar.innerHTML = `
    <div class="magbar-top">
      <a class="magbar-back" href="${owner ? '/magazines.html?mine=1' : '/magazines.html'}" aria-label="${owner ? '내 매거진' : '둘러보기'}로 돌아가기">${ICON.back}<span>${owner ? '내 매거진' : '둘러보기'}</span></a>
      <div class="magbar-title">
        <h1 id="magTitle">${esc(m.title || '제목 없음')}</h1>
        <div class="magbar-meta">${statusBadge(m.status)}${typeBadge(m.type)}<span>${esc(m.author?.nickname || '')}${owner ? ' (나)' : ''}</span></div>
      </div>
      <div class="magbar-right">
        <span id="saveState" aria-live="polite"></span>
        ${step && step.tab !== active ? `<a class="primary magbar-cta" data-go href="${hrefFor(step.tab, m.id)}" title="${esc(step.hint)}">${esc(step.label)} →</a>` : ''}
      </div>
    </div>
    ${owner ? `<div class="magbar-bottom">
      <nav class="magtabs" aria-label="매거진 메뉴">${tabs.map(([k, label]) => `<a data-go href="${hrefFor(k, m.id)}"${k === active ? ' class="on" aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
      <ol class="magsteps" aria-label="진행 단계: ${esc(STATUS_LABEL[m.status])}">${STATUS_FLOW.map((s, i) => `<li class="${i < at ? 'done' : i === at ? 'current' : ''}"${i === at ? ' aria-current="step"' : ''}>${STATUS_LABEL[s]}</li>`).join('')}</ol>
    </div>` : ''}`;
  if (beforeNavigate) {
    bar.querySelectorAll('[data-go]').forEach(a => {
      a.addEventListener('click', async e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        await beforeNavigate().catch(() => {});
        location.href = a.href;
      });
    });
  }
}
