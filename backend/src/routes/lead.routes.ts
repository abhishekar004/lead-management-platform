import { Router } from 'express';
import { 
  handlePublicLeadSubmission, 
  handleGetLeads, 
  handleGetLeadById, 
  handleUpdateLeadStatus, 
  handleAssignLead,
  handleGetLeadActivities
} from '../controllers/lead.controller';
import { handleAddNote, handleGetLeadNotes } from '../controllers/note.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { publicLeadRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Public endpoint for unauthenticated lead capture form (with rate limiting)
router.post('/public', publicLeadRateLimiter, handlePublicLeadSubmission);

// Protected routes (require auth)
router.use(requireAuth);

router.get('/', requireRole(['admin', 'member']), handleGetLeads);
router.get('/:id', requireRole(['admin', 'member']), handleGetLeadById);
router.patch('/:id/status', requireRole(['admin', 'member']), handleUpdateLeadStatus);
router.patch('/:id/assign', requireRole(['admin', 'member']), handleAssignLead);

// Lead Notes & Immutable Activity Feed
router.get('/:id/notes', requireRole(['admin', 'member']), handleGetLeadNotes);
router.post('/:id/notes', requireRole(['admin', 'member']), handleAddNote);
router.get('/:id/activity', requireRole(['admin', 'member']), handleGetLeadActivities);

export default router;
