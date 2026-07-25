import { Router } from 'express';
import { handleCreateUser, handleGetUsers } from '../controllers/user.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// All user management routes require Authentication AND Admin role
router.use(requireAuth);
router.use(requireRole(['admin']));

router.get('/', handleGetUsers);
router.post('/', handleCreateUser);

export default router;
