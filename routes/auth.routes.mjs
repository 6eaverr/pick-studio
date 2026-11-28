import { Router } from 'express';
import { signup, loginHandler, logout, me } from '../controllers/auth.controller.mjs';
import { validateSignup, validateLogin } from '../validators/auth.validator.mjs';
import { isLoggedIn, isNotLoggedIn } from '../middlewares/auth.mjs';

// /auth — 회원가입·로그인·로그아웃 (세션 쿠키 방식)
const router = Router();

// 회원가입: 로그인 상태면 400 ALREADY_LOGGED_IN, 형식 오류 400, 이메일 중복 409 → 성공 201 + 바로 로그인
router.post('/signup', isNotLoggedIn, validateSignup, signup);
// 로그인은 이미 로그인한 상태에서도 허용 → 다른 계정으로 바로 전환 (passport 0.7의 req.login 이 세션 id를 새로 발급)
router.post('/login', validateLogin, loginHandler);
// 로그아웃(세션 삭제)과 내 정보 조회는 로그인 필요 → 아니면 401
router.post('/logout', isLoggedIn, logout);
router.get('/me', isLoggedIn, me);

export default router;
