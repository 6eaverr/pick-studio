import { Router } from 'express';
import * as card from '../controllers/card.controller.mjs';
import { isLoggedIn, isOwner } from '../middlewares/auth.mjs';
import { validateUpdateCard } from '../validators/magazine.validator.mjs';

// /api/cards — 카드 수정·삭제 (작성자만: 로그인 401 → id 400 → 없음 404 → 남의 카드 403)
// 카드 추가·순서 변경은 매거진 단위라 magazine.routes.mjs 에 있음
const router = Router();

router.put('/:id', isLoggedIn, isOwner('card'), validateUpdateCard, card.update);
router.delete('/:id', isLoggedIn, isOwner('card'), card.remove);

export default router;
