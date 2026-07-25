import { Router } from 'express';
import { handleLogin, handleLogout, handleGetMe } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.post('/login', handleLogin);
router.post('/logout', requireAuth, handleLogout);
router.get('/me', requireAuth, handleGetMe);

export default router;
