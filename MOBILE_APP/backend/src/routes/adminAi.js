import { Router } from 'express';
import { adminAuthMiddleware } from '../middleware/auth.js';
import { getAiInsights, adminAiChat } from '../controllers/adminAiController.js';

const router = Router();

router.use(adminAuthMiddleware);

router.get('/insights', getAiInsights);
router.post('/chat', adminAiChat);

export default router;
