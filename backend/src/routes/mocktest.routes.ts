import { Router } from 'express';
import { MockTestController } from '../controllers/mocktest.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get all mock tests for user (across all courses)
router.get('/', MockTestController.getAllUserMockTests);

// Get all user attempts - must come before /:mockTestId to prevent conflict
router.get('/attempts', MockTestController.getUserAttempts);

// Attempt-specific routes - must come before /:mockTestId
router.get('/attempts/:attemptId', MockTestController.getAttempt);
router.post('/attempts/:attemptId/responses', MockTestController.saveResponse);
router.post('/attempts/:attemptId/submit', MockTestController.submitAttempt);
router.get('/attempts/:attemptId/results', MockTestController.getAttemptResults);

// Get mock test by ID - at the end to not conflict with other routes
router.get('/:mockTestId', MockTestController.getById);

// Start attempt
router.post('/:mockTestId/start', MockTestController.startAttempt);

export default router;
