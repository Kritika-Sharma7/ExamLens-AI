import { Router } from 'express';
import { AdvancedFeaturesController } from '../controllers/advanced.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ==================== Knowledge Graph ====================
router.get('/courses/:courseId/knowledge-graph', AdvancedFeaturesController.getKnowledgeGraph);
router.post('/courses/:courseId/knowledge-graph/build', AdvancedFeaturesController.buildKnowledgeGraph);
router.get('/courses/:courseId/topic-hierarchy', AdvancedFeaturesController.getTopicHierarchy);

// ==================== Advanced PYQ Analysis ====================
router.get('/courses/:courseId/pyq-analysis', AdvancedFeaturesController.getPYQAnalysis);
router.post('/courses/:courseId/pyq-analysis/refresh', AdvancedFeaturesController.refreshPYQAnalysis);
router.post('/questions/classify', AdvancedFeaturesController.classifyQuestion);

// ==================== Adaptive Testing ====================
router.post('/courses/:courseId/adaptive-test/generate', AdvancedFeaturesController.generateAdaptiveTest);
router.get('/courses/:courseId/performance-profile', AdvancedFeaturesController.getUserPerformanceProfile);
router.post('/adaptive-test/adjust-difficulty', AdvancedFeaturesController.adjustDifficulty);

// ==================== AI Answer Evaluator ====================
router.post('/evaluate-answer', AdvancedFeaturesController.evaluateAnswer);
router.post('/evaluate-answers/batch', AdvancedFeaturesController.evaluateAnswersBatch);
router.get('/evaluation-history', AdvancedFeaturesController.getEvaluationHistory);
router.get('/improvement-plan', AdvancedFeaturesController.getImprovementPlan);

// ==================== Slide Explanation ====================
router.post('/slides/explain', AdvancedFeaturesController.explainSlide);
router.post('/concepts/explain', AdvancedFeaturesController.explainConcept);
router.post('/slides/interactive', AdvancedFeaturesController.interactiveSlideExplanation);
router.post('/slides/flashcards', AdvancedFeaturesController.generateSlideFlashcards);
router.post('/slides/mindmap', AdvancedFeaturesController.generateSlideMindMap);

// ==================== RAG Chat ====================
router.get('/courses/:courseId/chat/session', AdvancedFeaturesController.getChatSession);
router.post('/chat/sessions/:sessionId/message', AdvancedFeaturesController.sendChatMessage);
router.get('/chat/sessions/:sessionId/history', AdvancedFeaturesController.getChatHistory);
router.get('/chat/sessions', AdvancedFeaturesController.getUserChatSessions);
router.post('/chat/sessions/:sessionId/archive', AdvancedFeaturesController.archiveChatSession);
router.post('/chat/sessions/:sessionId/summary', AdvancedFeaturesController.summarizeChatSession);
router.post('/chat/sessions/:sessionId/export', AdvancedFeaturesController.exportChatAsNotes);
router.post('/courses/:courseId/quick-ask', AdvancedFeaturesController.quickAsk);

// ==================== Exam Readiness ====================
router.get('/courses/:courseId/exam-readiness', AdvancedFeaturesController.getExamReadiness);
router.post('/courses/:courseId/exam-readiness/calculate', AdvancedFeaturesController.calculateExamReadiness);
router.get('/courses/:courseId/exam-readiness/trend', AdvancedFeaturesController.getReadinessTrend);
router.get('/courses/:courseId/exam-readiness/compare', AdvancedFeaturesController.compareWithPeers);
router.get('/courses/:courseId/exam-readiness/summary', AdvancedFeaturesController.getReadinessSummary);

// ==================== Revision Sessions ====================
router.post('/courses/:courseId/revision/start', AdvancedFeaturesController.startRevisionSession);
router.post('/revision/sessions/:sessionId/review', AdvancedFeaturesController.recordRevisionReview);
router.post('/revision/sessions/:sessionId/complete', AdvancedFeaturesController.completeRevisionSession);
router.get('/revision/sessions/history', AdvancedFeaturesController.getRevisionHistory);
router.get('/topics/:topicId/quick-revision', AdvancedFeaturesController.quickTopicRevision);
router.get('/courses/:courseId/revision/recommend', AdvancedFeaturesController.getRecommendedRevisionMode);

export default router;
