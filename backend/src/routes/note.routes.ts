import { Router } from 'express';
import { handleUpdateNote } from '../controllers/note.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);
router.put('/:id', requireRole(['admin', 'member']), handleUpdateNote);

export default router;
