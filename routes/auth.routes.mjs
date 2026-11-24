import { Router } from 'express';
import { signup, loginHandler, logout, me } from '../controllers/auth.controller.mjs';
import { validateSignup, validateLogin } from '../validators/auth.validator.mjs';
import { isLoggedIn, isNotLoggedIn } from '../middlewares/auth.mjs';

const router = Router();

router.post('/signup', isNotLoggedIn, validateSignup, signup);
// 로그인은 이미 로그인한 상태에서도 허용 → 다른 계정으로 바로 전환 (passport 0.7의 req.login 이 세션 id를 새로 발급)
router.post('/login', validateLogin, loginHandler);
router.post('/logout', isLoggedIn, logout);
router.get('/me', isLoggedIn, me);

export default router;
