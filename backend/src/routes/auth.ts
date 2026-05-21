import { Router } from 'express';
import * as authController from '../controllers/authController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/login', authController.login);
// Self-service registration always creates a VIEWER; promoting to a higher
// role requires an admin via /api/admin/users.
router.post('/register', authController.register);
router.get('/me', requireAuth, authController.me);

export default router;
