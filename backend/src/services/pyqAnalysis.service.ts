import { prisma } from '../database';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';

interface PYQAnalysisResult {
  topicFrequency: Record<string, number>;
  questionTypeDistribution: Record<string, number>;
  marksWeightage: Record<string, number>;
  difficultyDistribution: Record<string, number>;
  yearWiseTrends: Record<string, any>;
  predictions: string[];
  highPriorityTopics: string[];
  mediumPriorityTopics: string[];
  lowPriorityTopics: string[];
}

// In-memory cache for analysis results
const analysisCache = new Map<string, { result: PYQAnalysisResult; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

export class PYQAnalysisService {
  /**
   * Perform comprehensive PYQ analysis for a course
   */
  static async analyzeCoursePYQs(courseId: string): Promise<PYQAnalysisResult> {
    try {
      // Check cache first
      const cached = analysisCache.get(courseId);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.result;
      }

      // Get all PYQ questions with related data
      const questions = await prisma.pYQQuestion.findMany({
        where: {
          pyq: { courseId }
        },
        include: {
          topic: true,
          pyq: true
        }
      });

      if (questions.length === 0) {
        return this.getEmptyAnalysis();
      }

      // Calculate topic frequency
      const topicFrequency: Record<string, number> = {};
      for (const q of questions) {
        const topicName = q.topic?.name || 'Uncategorized';
        topicFrequency[topicName] = (topicFrequency[topicName] || 0) + 1;
      }

      // Calculate question type distribution
      const questionTypeDistribution: Record<string, number> = {
        MCQ: 0,
        CONCEPTUAL: 0,
        NUMERICAL: 0,
        DERIVATION: 0,
        CASE_STUDY: 0,
        DIAGRAM: 0,
        SHORT_ANSWER: 0,
        LONG_ANSWER: 0
      };
      
      for (const q of questions) {
        const category = q.questionCategory || 'CONCEPTUAL';
        questionTypeDistribution[category] = (questionTypeDistribution[category] || 0) + 1;
      }

      // Convert to percentages
      const totalQuestions = questions.length;
      for (const type in questionTypeDistribution) {
        questionTypeDistribution[type] = Math.round(
          (questionTypeDistribution[type] / totalQuestions) * 100
        );
      }

      // Calculate marks weightage per topic
      const marksWeightage: Record<string, number> = {};
      const topicMarksTotal: Record<string, number> = {};
      const topicQuestionCount: Record<string, number> = {};
      
      for (const q of questions) {
        const topicName = q.topic?.name || 'Uncategorized';
        topicMarksTotal[topicName] = (topicMarksTotal[topicName] || 0) + (q.marks || 0);
        topicQuestionCount[topicName] = (topicQuestionCount[topicName] || 0) + 1;
      }
      
      for (const topic in topicMarksTotal) {
        marksWeightage[topic] = Math.round(
          topicMarksTotal[topic] / topicQuestionCount[topic]
        );
      }

      // Calculate difficulty distribution
      const difficultyDistribution: Record<string, number> = {
        EASY: 0,
        MEDIUM: 0,
        HARD: 0
      };
      
      for (const q of questions) {
        const difficulty = q.difficulty || 'MEDIUM';
        difficultyDistribution[difficulty] = (difficultyDistribution[difficulty] || 0) + 1;
      }
      
      for (const diff in difficultyDistribution) {
        difficultyDistribution[diff] = Math.round(
          (difficultyDistribution[diff] / totalQuestions) * 100
        );
      }

      // Year-wise trends
      const yearWiseTrends: Record<string, any> = {};
      for (const q of questions) {
        const year = q.pyq.year?.toString() || 'Unknown';
        if (!yearWiseTrends[year]) {
          yearWiseTrends[year] = {
            total: 0,
            topics: {},
            types: {}
          };
        }
        yearWiseTrends[year].total++;
        
        const topicName = q.topic?.name || 'Uncategorized';
        yearWiseTrends[year].topics[topicName] = 
          (yearWiseTrends[year].topics[topicName] || 0) + 1;
        
        const category = q.questionCategory || 'CONCEPTUAL';
        yearWiseTrends[year].types[category] = 
          (yearWiseTrends[year].types[category] || 0) + 1;
      }

      // Prioritize topics
      const sortedTopics = Object.entries(topicFrequency)
        .sort((a, b) => b[1] - a[1])
        .map(([topic]) => topic);
      
      const totalTopics = sortedTopics.length;
      const highPriorityTopics = sortedTopics.slice(0, Math.ceil(totalTopics * 0.3));
      const mediumPriorityTopics = sortedTopics.slice(
        Math.ceil(totalTopics * 0.3),
        Math.ceil(totalTopics * 0.6)
      );
      const lowPriorityTopics = sortedTopics.slice(Math.ceil(totalTopics * 0.6));

      // Generate AI predictions
      const predictions = await this.generatePredictions(
        topicFrequency,
        questionTypeDistribution,
        yearWiseTrends
      );

      const result: PYQAnalysisResult = {
        topicFrequency,
        questionTypeDistribution,
        marksWeightage,
        difficultyDistribution,
        yearWiseTrends,
        predictions,
        highPriorityTopics,
        mediumPriorityTopics,
        lowPriorityTopics
      };

      // Cache the result
      analysisCache.set(courseId, { result, timestamp: Date.now() });

      return result;
    } catch (error) {
      logger.error('Error analyzing PYQs:', error);
      throw error;
    }
  }

  /**
   * Get cached PYQ analysis (or compute if not cached)
   */
  static async getCachedAnalysis(courseId: string): Promise<PYQAnalysisResult> {
    return this.analyzeCoursePYQs(courseId);
  }

  /**
   * Clear cache for a course
   */
  static clearCache(courseId?: string): void {
    if (courseId) {
      analysisCache.delete(courseId);
    } else {
      analysisCache.clear();
    }
  }

  /**
   * Classify question type using AI
   */
  static async classifyQuestion(questionText: string): Promise<string> {
    try {
      const systemPrompt = `Classify this exam question into one of these categories:
- MCQ: Multiple choice question
- CONCEPTUAL: Asks to explain concepts/theory
- NUMERICAL: Requires calculations
- DERIVATION: Asks to derive formulas/proofs
- CASE_STUDY: Scenario-based question
- DIAGRAM: Requires drawing diagrams
- SHORT_ANSWER: Brief factual answer
- LONG_ANSWER: Detailed essay-type

Return only the category name in uppercase.`;

      const response = await AIService.chat(systemPrompt, questionText);
      const category = response.trim().toUpperCase();
      
      const validCategories = [
        'MCQ', 'CONCEPTUAL', 'NUMERICAL', 'DERIVATION',
        'CASE_STUDY', 'DIAGRAM', 'SHORT_ANSWER', 'LONG_ANSWER'
      ];
      
      return validCategories.includes(category) ? category : 'CONCEPTUAL';
    } catch {
      return 'CONCEPTUAL';
    }
  }

  /**
   * Generate predictions based on analysis
   */
  private static async generatePredictions(
    topicFrequency: Record<string, number>,
    questionTypes: Record<string, number>,
    yearTrends: Record<string, any>
  ): Promise<string[]> {
    try {
      const systemPrompt = `You are an exam pattern analyst. Based on past exam data, generate 5-7 specific predictions for the upcoming exam.

Return a JSON array of prediction strings. Each prediction should be actionable and specific.`;

      const data = JSON.stringify({
        topicFrequency,
        questionTypeDistribution: questionTypes,
        yearWiseTrends: yearTrends
      }, null, 2);

      const response = await AIService.chat(systemPrompt, `Exam data:\n${data}`);
      
      try {
        return JSON.parse(response);
      } catch {
        return [
          'Focus on frequently appearing topics',
          'Expect a mix of conceptual and numerical questions',
          'Practice derivations from core topics',
          'Review past year patterns for question styles'
        ];
      }
    } catch {
      return [
        'Focus on high-frequency topics',
        'Practice all question types',
        'Review recent exam patterns'
      ];
    }
  }

  /**
   * Get empty analysis structure
   */
  private static getEmptyAnalysis(): PYQAnalysisResult {
    return {
      topicFrequency: {},
      questionTypeDistribution: {
        MCQ: 0,
        CONCEPTUAL: 0,
        NUMERICAL: 0,
        DERIVATION: 0,
        CASE_STUDY: 0,
        DIAGRAM: 0,
        SHORT_ANSWER: 0,
        LONG_ANSWER: 0
      },
      marksWeightage: {},
      difficultyDistribution: { EASY: 33, MEDIUM: 34, HARD: 33 },
      yearWiseTrends: {},
      predictions: [],
      highPriorityTopics: [],
      mediumPriorityTopics: [],
      lowPriorityTopics: []
    };
  }

  /**
   * Get topics by priority range
   */
  private static getTopPriorityTopics(
    frequency: Record<string, number>,
    endPercent: number,
    startPercent: number = 0
  ): string[] {
    const sorted = Object.entries(frequency)
      .sort((a, b) => b[1] - a[1])
      .map(([topic]) => topic);
    
    const total = sorted.length;
    const start = Math.floor(total * startPercent);
    const end = Math.ceil(total * endPercent);
    
    return sorted.slice(start, end);
  }
}
