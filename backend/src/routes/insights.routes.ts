import { Router } from 'express';
import { InsightsController } from '../controllers/insights.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Visual explanations
router.post('/visual-explanation', InsightsController.getVisualExplanation);

// Study plan generation
router.post('/study-plan', InsightsController.generateStudyPlan);

// Performance analysis
router.post('/performance-analysis', InsightsController.analyzePerformance);

// Exam insights from PYQs
router.post('/exam-insights', InsightsController.getExamInsights);

// Get topic frequency from a course's PYQs
router.get('/courses/:courseId/topic-frequency', InsightsController.getTopicFrequency);

export default router;
