import { Router } from 'express';
import { CourseController } from '../controllers/course.controller';
import { SlideController } from '../controllers/slide.controller';
import { PYQController } from '../controllers/pyq.controller';
import { MockTestController } from '../controllers/mocktest.controller';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { upload } from '../services/upload.service';
import {
  createCourseSchema,
  updateCourseSchema,
  courseIdParamSchema,
  generateMockTestSchema,
} from '../validators/schemas';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Course CRUD
router.post('/', validate(createCourseSchema), CourseController.create);
router.get('/', CourseController.getAll);
router.get('/:courseId', validate(courseIdParamSchema), CourseController.getById);
router.put('/:courseId', validate(updateCourseSchema), CourseController.update);
router.delete('/:courseId', validate(courseIdParamSchema), CourseController.delete);

// Course topics and analytics
router.get('/:courseId/topics', validate(courseIdParamSchema), CourseController.getTopics);
router.get('/:courseId/analytics', validate(courseIdParamSchema), CourseController.getAnalytics);

// Slides
router.post('/:courseId/slides', upload.single('file'), SlideController.upload);
router.get('/:courseId/slides', validate(courseIdParamSchema), SlideController.getAll);
router.get('/:courseId/slides/:slideId', SlideController.getDetails);
router.get('/:courseId/slides/:slideId/topics', SlideController.getTopics);
router.delete('/:courseId/slides/:slideId', SlideController.delete);

// PYQs
router.post('/:courseId/pyqs', upload.single('file'), PYQController.upload);
router.get('/:courseId/pyqs', validate(courseIdParamSchema), PYQController.getAll);
router.get('/:courseId/pyqs/analysis', validate(courseIdParamSchema), PYQController.getAnalysis);
router.get('/:courseId/pyqs/:pyqId', PYQController.getQuestions);
router.delete('/:courseId/pyqs/:pyqId', PYQController.delete);

// Mock Tests
router.post('/:courseId/mock-tests/generate', validate(generateMockTestSchema), MockTestController.generate);
router.get('/:courseId/mock-tests', validate(courseIdParamSchema), MockTestController.getAll);

export default router;
