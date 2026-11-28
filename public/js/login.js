// 로그인 화면: POST /auth/login → 성공(200)하면 원래 가려던 화면(next)으로, 실패(400·401)하면 서버 메시지를 폼 아래에 표시
import { api, safeNext } from './api.js';
import { $, startEmpty } from './ui.js';

startEmpty($('#loginForm'));
// next 는 같은 사이트 경로만 허용 (외부 주소로 보내는 오픈 리다이렉트 방지)
const next = safeNext(new URLSearchParams(location.search).get('next'));
$('#signupLink').href = `/signup.html${next !== '/magazines.html' ? `?next=${encodeURIComponent(next)}` : ''}`;

function showError(message) {
  $('#formError').textContent = message;
  $('#formError').hidden = false;
}

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  $('#formError').hidden = true;
  const email = $('#email').value.trim();
  const password = $('#password').value;
  if (!email || !password) return showError('이메일과 비밀번호를 입력하세요.');
  $('#submitBtn').disabled = true;
  try {
    await api('/auth/login', { method: 'POST', body: { email, password }, redirectOn401: false });
    location.href = next;
  } catch (err) {
    showError(err.code === 'ALREADY_LOGGED_IN' ? '이미 로그인되어 있습니다. 잠시 후 이동합니다.' : err.message);
    if (err.code === 'ALREADY_LOGGED_IN') setTimeout(() => { location.href = next; }, 800);
    $('#password').value = '';
    $('#password').focus();
  } finally {
    $('#submitBtn').disabled = false;
  }
});
