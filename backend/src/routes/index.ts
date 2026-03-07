import { Router } from 'express';
import authRoutes from './auth.routes';
import courseRoutes from './course.routes';
import mockTestRoutes from './mocktest.routes';
import insightsRoutes from './insights.routes';
import advancedRoutes from './advanced.routes';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
router.use('/auth', authRoutes);
router.use('/courses', courseRoutes);
router.use('/mock-tests', mockTestRoutes);
router.use('/insights', insightsRoutes);
router.use('/advanced', advancedRoutes);

export default router;
