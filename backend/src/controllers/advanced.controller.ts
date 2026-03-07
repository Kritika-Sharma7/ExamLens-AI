import { Request, Response } from 'express';
import { KnowledgeGraphService } from '../services/knowledgeGraph.service';
import { PYQAnalysisService } from '../services/pyqAnalysis.service';
import { AdaptiveTestService } from '../services/adaptiveTest.service';
import { AnswerEvaluatorService } from '../services/answerEvaluator.service';
import { SlideExplanationService } from '../services/slideExplanation.service';
import { RAGChatService } from '../services/ragChat.service';
import { ExamReadinessService } from '../services/examReadiness.service';
import { RevisionSessionService } from '../services/revisionSession.service';
import { logger } from '../utils/logger';

export class AdvancedFeaturesController {
  // ==================== Knowledge Graph ====================
  
  static async getKnowledgeGraph(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const graph = await KnowledgeGraphService.getKnowledgeGraph(courseId);
      res.json({ success: true, data: graph });
    } catch (error) {
      logger.error('Error getting knowledge graph:', error);
      res.status(500).json({ success: false, error: 'Failed to get knowledge graph' });
    }
  }

  static async buildKnowledgeGraph(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const graph = await KnowledgeGraphService.buildKnowledgeGraph(courseId);
      res.json({ success: true, data: graph });
    } catch (error) {
      logger.error('Error building knowledge graph:', error);
      res.status(500).json({ success: false, error: 'Failed to build knowledge graph' });
    }
  }

  static async getTopicHierarchy(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const hierarchy = await KnowledgeGraphService.getTopicHierarchy(courseId);
      res.json({ success: true, data: hierarchy });
    } catch (error) {
      logger.error('Error getting topic hierarchy:', error);
      res.status(500).json({ success: false, error: 'Failed to get topic hierarchy' });
    }
  }

  // ==================== Advanced PYQ Analysis ====================

  static async getPYQAnalysis(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const analysis = await PYQAnalysisService.getCachedAnalysis(courseId);
      res.json({ success: true, data: analysis });
    } catch (error) {
      logger.error('Error getting PYQ analysis:', error);
      res.status(500).json({ success: false, error: 'Failed to get PYQ analysis' });
    }
  }

  static async refreshPYQAnalysis(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const analysis = await PYQAnalysisService.analyzeCoursePYQs(courseId);
      res.json({ success: true, data: analysis });
    } catch (error) {
      logger.error('Error refreshing PYQ analysis:', error);
      res.status(500).json({ success: false, error: 'Failed to refresh PYQ analysis' });
    }
  }

  static async classifyQuestion(req: Request, res: Response) {
    try {
      const { questionText } = req.body;
      const category = await PYQAnalysisService.classifyQuestion(questionText);
      res.json({ success: true, data: { category } });
    } catch (error) {
      logger.error('Error classifying question:', error);
      res.status(500).json({ success: false, error: 'Failed to classify question' });
    }
  }

  // ==================== Adaptive Testing ====================

  static async generateAdaptiveTest(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const config = req.body;
      
      const result = await AdaptiveTestService.generateAdaptiveTest(userId, courseId, config);
      res.json({ success: true, data: result });
    } catch (error) {
      logger.error('Error generating adaptive test:', error);
      res.status(500).json({ success: false, error: 'Failed to generate adaptive test' });
    }
  }

  static async getUserPerformanceProfile(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      
      const profile = await AdaptiveTestService.getUserPerformanceProfile(userId, courseId);
      res.json({ success: true, data: profile });
    } catch (error) {
      logger.error('Error getting performance profile:', error);
      res.status(500).json({ success: false, error: 'Failed to get performance profile' });
    }
  }

  static async adjustDifficulty(req: Request, res: Response) {
    try {
      const { currentDifficulty, isCorrect, responseTime, expectedTime } = req.body;
      const nextDifficulty = AdaptiveTestService.calculateNextDifficulty(
        currentDifficulty, isCorrect, responseTime, expectedTime
      );
      res.json({ success: true, data: { nextDifficulty } });
    } catch (error) {
      logger.error('Error adjusting difficulty:', error);
      res.status(500).json({ success: false, error: 'Failed to adjust difficulty' });
    }
  }

  // ==================== AI Answer Evaluator ====================

  static async evaluateAnswer(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const result = await AnswerEvaluatorService.evaluateAnswer(req.body, userId);
      res.json({ success: true, data: result });
    } catch (error) {
      logger.error('Error evaluating answer:', error);
      res.status(500).json({ success: false, error: 'Failed to evaluate answer' });
    }
  }

  static async evaluateAnswersBatch(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const { answers } = req.body;
      const results = await AnswerEvaluatorService.evaluateBatch(answers, userId);
      res.json({ success: true, data: results });
    } catch (error) {
      logger.error('Error batch evaluating answers:', error);
      res.status(500).json({ success: false, error: 'Failed to batch evaluate answers' });
    }
  }

  static async getEvaluationHistory(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const limit = parseInt(req.query.limit as string) || 20;
      const history = await AnswerEvaluatorService.getEvaluationHistory(userId, limit);
      res.json({ success: true, data: history });
    } catch (error) {
      logger.error('Error getting evaluation history:', error);
      res.status(500).json({ success: false, error: 'Failed to get evaluation history' });
    }
  }

  static async getImprovementPlan(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const plan = await AnswerEvaluatorService.generateImprovementPlan(userId);
      res.json({ success: true, data: plan });
    } catch (error) {
      logger.error('Error generating improvement plan:', error);
      res.status(500).json({ success: false, error: 'Failed to generate improvement plan' });
    }
  }

  // ==================== Slide Explanation ====================

  static async explainSlide(req: Request, res: Response) {
    try {
      const { slideContent } = req.body;
      const explanation = await SlideExplanationService.getSlideExplanation(slideContent);
      res.json({ success: true, data: explanation });
    } catch (error) {
      logger.error('Error explaining slide:', error);
      res.status(500).json({ success: false, error: 'Failed to explain slide' });
    }
  }

  static async explainConcept(req: Request, res: Response) {
    try {
      const { concept, courseId } = req.body;
      const explanation = await SlideExplanationService.explainConcept(concept, courseId);
      res.json({ success: true, data: explanation });
    } catch (error) {
      logger.error('Error explaining concept:', error);
      res.status(500).json({ success: false, error: 'Failed to explain concept' });
    }
  }

  static async interactiveSlideExplanation(req: Request, res: Response) {
    try {
      const { slideContent, currentQuestion } = req.body;
      // Use explain concept as interactive response
      const response = await SlideExplanationService.explainConcept(
        currentQuestion, 
        slideContent.slideId
      );
      res.json({ success: true, data: response });
    } catch (error) {
      logger.error('Error in interactive explanation:', error);
      res.status(500).json({ success: false, error: 'Failed to get interactive explanation' });
    }
  }

  static async generateSlideFlashcards(req: Request, res: Response) {
    try {
      const { slideId, pageNumber, count } = req.body;
      const flashcards = await SlideExplanationService.generateFlashcards(slideId, pageNumber, count);
      res.json({ success: true, data: flashcards });
    } catch (error) {
      logger.error('Error generating flashcards:', error);
      res.status(500).json({ success: false, error: 'Failed to generate flashcards' });
    }
  }

  static async generateSlideMindMap(req: Request, res: Response) {
    try {
      const { slideId, pageNumber } = req.body;
      const mindMap = await SlideExplanationService.generateMindMap(slideId, pageNumber);
      res.json({ success: true, data: mindMap });
    } catch (error) {
      logger.error('Error generating mind map:', error);
      res.status(500).json({ success: false, error: 'Failed to generate mind map' });
    }
  }

  // ==================== RAG Chat ====================

  static async getChatSession(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const session = await RAGChatService.getOrCreateSession(userId, courseId);
      res.json({ success: true, data: session });
    } catch (error) {
      logger.error('Error getting chat session:', error);
      res.status(500).json({ success: false, error: 'Failed to get chat session' });
    }
  }

  static async sendChatMessage(req: Request, res: Response) {
    try {
      const { sessionId } = req.params;
      const { message, courseId } = req.body;
      const response = await RAGChatService.sendMessage(sessionId, message, courseId);
      res.json({ success: true, data: response });
    } catch (error) {
      logger.error('Error sending chat message:', error);
      res.status(500).json({ success: false, error: 'Failed to send message' });
    }
  }

  static async getChatHistory(req: Request, res: Response) {
    try {
      const { sessionId } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;
      const history = await RAGChatService.getChatHistory(sessionId, limit);
      res.json({ success: true, data: history });
    } catch (error) {
      logger.error('Error getting chat history:', error);
      res.status(500).json({ success: false, error: 'Failed to get chat history' });
    }
  }

  static async getUserChatSessions(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const courseId = req.query.courseId as string;
      const sessions = await RAGChatService.getUserSessions(userId, courseId);
      res.json({ success: true, data: sessions });
    } catch (error) {
      logger.error('Error getting user sessions:', error);
      res.status(500).json({ success: false, error: 'Failed to get user sessions' });
    }
  }

  static async archiveChatSession(req: Request, res: Response) {
    try {
      const { sessionId } = req.params;
      await RAGChatService.archiveSession(sessionId);
      res.json({ success: true, message: 'Session archived' });
    } catch (error) {
      logger.error('Error archiving session:', error);
      res.status(500).json({ success: false, error: 'Failed to archive session' });
    }
  }

  static async summarizeChatSession(req: Request, res: Response) {
    try {
      const { sessionId } = req.params;
      const summary = await RAGChatService.summarizeSession(sessionId);
      res.json({ success: true, data: { summary } });
    } catch (error) {
      logger.error('Error summarizing session:', error);
      res.status(500).json({ success: false, error: 'Failed to summarize session' });
    }
  }

  static async exportChatAsNotes(req: Request, res: Response) {
    try {
      const { sessionId } = req.params;
      const notes = await RAGChatService.exportAsStudyNotes(sessionId);
      res.json({ success: true, data: { notes } });
    } catch (error) {
      logger.error('Error exporting chat:', error);
      res.status(500).json({ success: false, error: 'Failed to export chat' });
    }
  }

  static async quickAsk(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const { question } = req.body;
      const response = await RAGChatService.quickAsk(question, courseId);
      res.json({ success: true, data: response });
    } catch (error) {
      logger.error('Error in quick ask:', error);
      res.status(500).json({ success: false, error: 'Failed to get quick answer' });
    }
  }

  // ==================== Exam Readiness ====================

  static async getExamReadiness(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const readiness = await ExamReadinessService.getQuickSummary(userId, courseId);
      res.json({ success: true, data: readiness });
    } catch (error) {
      logger.error('Error getting exam readiness:', error);
      res.status(500).json({ success: false, error: 'Failed to get exam readiness' });
    }
  }

  static async calculateExamReadiness(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const readiness = await ExamReadinessService.calculateReadiness(userId, courseId);
      res.json({ success: true, data: readiness });
    } catch (error) {
      logger.error('Error calculating exam readiness:', error);
      res.status(500).json({ success: false, error: 'Failed to calculate exam readiness' });
    }
  }

  static async getReadinessTrend(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const trend = await ExamReadinessService.getReadinessTrend(userId, courseId);
      res.json({ success: true, data: trend });
    } catch (error) {
      logger.error('Error getting readiness trend:', error);
      res.status(500).json({ success: false, error: 'Failed to get readiness trend' });
    }
  }

  static async compareWithPeers(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const comparison = await ExamReadinessService.compareWithPeers(userId, courseId);
      res.json({ success: true, data: comparison });
    } catch (error) {
      logger.error('Error comparing with peers:', error);
      res.status(500).json({ success: false, error: 'Failed to compare with peers' });
    }
  }

  static async getReadinessSummary(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const summary = await ExamReadinessService.getQuickSummary(userId, courseId);
      res.json({ success: true, data: summary });
    } catch (error) {
      logger.error('Error getting readiness summary:', error);
      res.status(500).json({ success: false, error: 'Failed to get readiness summary' });
    }
  }

  // ==================== Revision Sessions ====================

  static async startRevisionSession(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const config = req.body;
      const session = await RevisionSessionService.createSession(userId, courseId, config);
      res.json({ success: true, data: session });
    } catch (error) {
      logger.error('Error starting revision session:', error);
      res.status(500).json({ success: false, error: 'Failed to start revision session' });
    }
  }

  static async recordRevisionReview(req: Request, res: Response) {
    try {
      const { sessionId } = req.params;
      const { answers } = req.body;
      const progress = await RevisionSessionService.completeSession(sessionId, answers);
      res.json({ success: true, data: progress });
    } catch (error) {
      logger.error('Error recording review:', error);
      res.status(500).json({ success: false, error: 'Failed to record review' });
    }
  }

  static async completeRevisionSession(req: Request, res: Response) {
    try {
      const { sessionId } = req.params;
      const { answers } = req.body;
      const progress = await RevisionSessionService.completeSession(sessionId, answers);
      res.json({ success: true, data: progress });
    } catch (error) {
      logger.error('Error completing session:', error);
      res.status(500).json({ success: false, error: 'Failed to complete session' });
    }
  }

  static async getRevisionHistory(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const courseId = req.query.courseId as string;
      const history = await RevisionSessionService.getUserHistory(userId, courseId);
      res.json({ success: true, data: history });
    } catch (error) {
      logger.error('Error getting revision history:', error);
      res.status(500).json({ success: false, error: 'Failed to get revision history' });
    }
  }

  static async quickTopicRevision(req: Request, res: Response) {
    try {
      const { topicId } = req.params;
      const session = await RevisionSessionService.getSession(topicId);
      res.json({ success: true, data: session });
    } catch (error) {
      logger.error('Error getting quick revision:', error);
      res.status(500).json({ success: false, error: 'Failed to get quick revision' });
    }
  }

  static async getRecommendedRevisionMode(req: Request, res: Response) {
    try {
      const { courseId } = req.params;
      const userId = (req as any).user.id;
      const recommendation = await RevisionSessionService.getRecommendedTopics(userId, courseId);
      res.json({ success: true, data: recommendation });
    } catch (error) {
      logger.error('Error getting recommendation:', error);
      res.status(500).json({ success: false, error: 'Failed to get recommendation' });
    }
  }
}
