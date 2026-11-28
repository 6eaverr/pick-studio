import { Router } from 'express';
import * as source from '../controllers/source.controller.mjs';
import { isLoggedIn, isOwner } from '../middlewares/auth.mjs';
import { validatePatchSource } from '../validators/magazine.validator.mjs';

// /api/sources — 출처 확인 체크(verified)·삭제 (작성자만). 모든 출처가 확인돼야 승인 가능(shared/status-rules.js)
const router = Router();

router.patch('/:id', isLoggedIn, isOwner('source'), validatePatchSource, source.patch);
router.delete('/:id', isLoggedIn, isOwner('source'), source.remove);

export default router;
