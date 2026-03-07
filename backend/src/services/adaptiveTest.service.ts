import { prisma } from '../database';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';
import { Difficulty } from '@prisma/client';

interface AdaptiveQuestion {
  id?: string;
  question: string;
  options: string[];
  correctAnswer: string;
  difficulty: Difficulty;
  topicId: string;
  topicName: string;
  marks: number;
  explanation?: string;
}

interface AdaptiveTestConfig {
  totalQuestions: number;
  targetDifficulty: number; // 0-1 scale
  focusWeakTopics: boolean;
  includeAllTopics: boolean;
  timePerQuestion: number; // in seconds
}

interface UserPerformanceProfile {
  overallAccuracy: number;
  topicScores: Record<string, { accuracy: number; attempts: number }>;
  weakTopics: string[];
  strongTopics: string[];
  averageTimePerQuestion: number;
  preferredDifficulty: Difficulty;
}

export class AdaptiveTestService {
  private static readonly DIFFICULTY_WEIGHTS = {
    EASY: 0.25,
    MEDIUM: 0.5,
    HARD: 0.75
  };

  /**
   * Generate an adaptive mock test based on user performance
   */
  static async generateAdaptiveTest(
    userId: string,
    courseId: string,
    config: Partial<AdaptiveTestConfig> = {}
  ): Promise<{ mockTest: any; questions: AdaptiveQuestion[] }> {
    try {
      const fullConfig: AdaptiveTestConfig = {
        totalQuestions: config.totalQuestions || 20,
        targetDifficulty: config.targetDifficulty || 0.5,
        focusWeakTopics: config.focusWeakTopics ?? true,
        includeAllTopics: config.includeAllTopics ?? false,
        timePerQuestion: config.timePerQuestion || 90
      };

      // Get user's performance profile
      const profile = await this.getUserPerformanceProfile(userId, courseId);
      
      // Get course topics
      const topics = await prisma.extractedTopic.findMany({
        where: { courseId }
      });

      if (topics.length === 0) {
        throw new Error('No topics found for this course');
      }

      // Calculate topic distribution
      const topicDistribution = this.calculateTopicDistribution(
        topics,
        profile,
        fullConfig
      );

      // Generate questions
      const questions = await this.generateQuestions(
        courseId,
        topicDistribution,
        profile,
        fullConfig
      );

      // Determine target difficulty enum
      const targetDiff: Difficulty = fullConfig.targetDifficulty < 0.35 
        ? 'EASY' 
        : fullConfig.targetDifficulty > 0.65 
          ? 'HARD' 
          : 'MEDIUM';

      // Create mock test with section
      const mockTest = await prisma.mockTest.create({
        data: {
          name: `Adaptive Test - ${new Date().toLocaleDateString()}`,
          description: 'AI-generated adaptive test based on your performance',
          duration: Math.round(fullConfig.totalQuestions * fullConfig.timePerQuestion / 60),
          totalMarks: questions.reduce((sum, q) => sum + q.marks, 0),
          courseId,
          isAdaptive: true,
          targetDifficulty: targetDiff,
          sections: {
            create: {
              name: 'Adaptive Questions',
              order: 0,
              questions: {
                create: questions.map((q, index) => ({
                  questionText: q.question,
                  questionType: 'MCQ',
                  options: q.options,
                  correctAnswer: q.correctAnswer,
                  marks: q.marks,
                  difficulty: q.difficulty,
                  topicId: q.topicId,
                  explanation: q.explanation,
                  order: index
                }))
              }
            }
          }
        },
        include: {
          sections: {
            include: {
              questions: {
                include: {
                  topic: true
                }
              }
            }
          }
        }
      });

      return { mockTest, questions };
    } catch (error) {
      logger.error('Error generating adaptive test:', error);
      throw error;
    }
  }

  /**
   * Get user's performance profile
   */
  static async getUserPerformanceProfile(
    userId: string,
    courseId: string
  ): Promise<UserPerformanceProfile> {
    try {
      // Get all user responses for this course
      const attempts = await prisma.mockAttempt.findMany({
        where: {
          userId,
          mockTest: { courseId }
        },
        include: {
          responses: {
            include: {
              question: {
                include: {
                  topic: true
                }
              }
            }
          }
        }
      });

      const allResponses = attempts.flatMap(a => a.responses);

      if (allResponses.length === 0) {
        return this.getDefaultProfile();
      }

      // Calculate topic-wise scores
      const topicScores: Record<string, { correct: number; total: number }> = {};

      for (const response of allResponses) {
        const topicId = response.question.topicId || 'general';
        
        if (!topicScores[topicId]) {
          topicScores[topicId] = { correct: 0, total: 0 };
        }
        
        topicScores[topicId].total++;
        if (response.isCorrect) {
          topicScores[topicId].correct++;
        }
      }

      // Calculate metrics
      const overallCorrect = allResponses.filter(r => r.isCorrect).length;
      const overallAccuracy = overallCorrect / allResponses.length;

      // Convert to accuracy format
      const topicScoresFormatted: Record<string, { accuracy: number; attempts: number }> = {};
      for (const [topicId, scores] of Object.entries(topicScores)) {
        topicScoresFormatted[topicId] = {
          accuracy: scores.correct / scores.total,
          attempts: scores.total
        };
      }

      // Identify weak and strong topics
      const sortedTopics = Object.entries(topicScoresFormatted)
        .sort((a, b) => a[1].accuracy - b[1].accuracy);
      
      const weakTopics = sortedTopics
        .filter(([_, scores]) => scores.accuracy < 0.5)
        .map(([topicId]) => topicId);
      
      const strongTopics = sortedTopics
        .filter(([_, scores]) => scores.accuracy >= 0.7)
        .map(([topicId]) => topicId);

      // Determine preferred difficulty
      let preferredDifficulty: Difficulty = 'MEDIUM';
      if (overallAccuracy < 0.4) {
        preferredDifficulty = 'EASY';
      } else if (overallAccuracy > 0.7) {
        preferredDifficulty = 'HARD';
      }

      return {
        overallAccuracy,
        topicScores: topicScoresFormatted,
        weakTopics,
        strongTopics,
        averageTimePerQuestion: 90,
        preferredDifficulty
      };
    } catch (error) {
      logger.error('Error getting user profile:', error);
      return this.getDefaultProfile();
    }
  }

  /**
   * Calculate topic distribution for the test
   */
  private static calculateTopicDistribution(
    topics: { id: string; name: string }[],
    profile: UserPerformanceProfile,
    config: AdaptiveTestConfig
  ): { topicId: string; topicName: string; count: number; difficulty: Difficulty[] }[] {
    const distribution: { topicId: string; topicName: string; count: number; difficulty: Difficulty[] }[] = [];
    let remainingQuestions = config.totalQuestions;

    // First, allocate to weak topics if enabled
    if (config.focusWeakTopics && profile.weakTopics.length > 0) {
      const weakTopicCount = Math.ceil(config.totalQuestions * 0.5);
      const perWeakTopic = Math.ceil(weakTopicCount / profile.weakTopics.length);
      
      for (const topicId of profile.weakTopics) {
        const topic = topics.find(t => t.id === topicId);
        if (topic) {
          const count = Math.min(perWeakTopic, remainingQuestions);
          distribution.push({
            topicId,
            topicName: topic.name,
            count,
            difficulty: this.getDifficultyMix('weak', config.targetDifficulty)
          });
          remainingQuestions -= count;
        }
      }
    }

    // Distribute remaining questions across other topics
    if (remainingQuestions > 0) {
      const otherTopics = topics.filter(
        t => !profile.weakTopics.includes(t.id)
      );
      
      if (otherTopics.length > 0) {
        const perTopic = Math.ceil(remainingQuestions / otherTopics.length);
        
        for (const topic of otherTopics) {
          if (remainingQuestions <= 0) break;
          
          const isStrong = profile.strongTopics.includes(topic.id);
          const count = Math.min(perTopic, remainingQuestions);
          
          distribution.push({
            topicId: topic.id,
            topicName: topic.name,
            count,
            difficulty: this.getDifficultyMix(isStrong ? 'strong' : 'medium', config.targetDifficulty)
          });
          remainingQuestions -= count;
        }
      }
    }

    return distribution;
  }

  /**
   * Get difficulty mix based on topic strength
   */
  private static getDifficultyMix(
    strength: 'weak' | 'medium' | 'strong',
    targetDifficulty: number
  ): Difficulty[] {
    const adjustedDifficulty = strength === 'weak' 
      ? Math.max(0.2, targetDifficulty - 0.2)
      : strength === 'strong'
        ? Math.min(0.8, targetDifficulty + 0.2)
        : targetDifficulty;

    if (adjustedDifficulty < 0.35) {
      return ['EASY', 'EASY', 'MEDIUM'];
    } else if (adjustedDifficulty < 0.55) {
      return ['EASY', 'MEDIUM', 'MEDIUM', 'HARD'];
    } else {
      return ['MEDIUM', 'HARD', 'HARD'];
    }
  }

  /**
   * Generate questions based on distribution
   */
  private static async generateQuestions(
    courseId: string,
    distribution: { topicId: string; topicName: string; count: number; difficulty: Difficulty[] }[],
    profile: UserPerformanceProfile,
    config: AdaptiveTestConfig
  ): Promise<AdaptiveQuestion[]> {
    const questions: AdaptiveQuestion[] = [];

    for (const item of distribution) {
      // Try to get existing questions from PYQs
      const existingQuestions = await prisma.pYQQuestion.findMany({
        where: {
          topicId: item.topicId,
          difficulty: { in: item.difficulty }
        },
        take: item.count
      });

      // Use existing questions
      for (const eq of existingQuestions) {
        if (questions.length >= config.totalQuestions) break;
        
        questions.push({
          id: eq.id,
          question: eq.questionText,
          options: ['Option A', 'Option B', 'Option C', 'Option D'], // Default options for PYQ
          correctAnswer: eq.answer || 'A',
          difficulty: eq.difficulty,
          topicId: item.topicId,
          topicName: item.topicName,
          marks: eq.marks || this.getMarksForDifficulty(eq.difficulty),
          explanation: eq.explanation || undefined
        });
      }

      // Generate additional questions if needed
      const remaining = item.count - existingQuestions.length;
      if (remaining > 0 && questions.length < config.totalQuestions) {
        const generated = await this.generateAIQuestions(
          item.topicName,
          remaining,
          item.difficulty,
          item.topicId
        );
        questions.push(...generated);
      }
    }

    return questions.slice(0, config.totalQuestions);
  }

  /**
   * Generate questions using AI
   */
  private static async generateAIQuestions(
    topicName: string,
    count: number,
    difficulties: Difficulty[],
    topicId: string
  ): Promise<AdaptiveQuestion[]> {
    try {
      const systemPrompt = `Generate ${count} MCQ exam questions on the topic "${topicName}".
Each question should have:
- question: The question text
- options: Array of 4 options
- correctAnswer: The correct option text (A, B, C, or D)
- difficulty: One of ${difficulties.join(', ')}
- explanation: Brief explanation of correct answer

Return a JSON array.`;

      const response = await AIService.chat(systemPrompt, `Generate questions for: ${topicName}`);
      
      try {
        const parsed = JSON.parse(response);
        return parsed.map((q: any) => ({
          question: q.question,
          options: q.options || ['Option A', 'Option B', 'Option C', 'Option D'],
          correctAnswer: q.correctAnswer || 'A',
          difficulty: (q.difficulty || 'MEDIUM') as Difficulty,
          topicId,
          topicName,
          marks: this.getMarksForDifficulty(q.difficulty as Difficulty || 'MEDIUM'),
          explanation: q.explanation
        }));
      } catch {
        return this.getMockQuestions(topicName, count, difficulties, topicId);
      }
    } catch {
      return this.getMockQuestions(topicName, count, difficulties, topicId);
    }
  }

  /**
   * Get mock questions for fallback
   */
  private static getMockQuestions(
    topicName: string,
    count: number,
    difficulties: Difficulty[],
    topicId: string
  ): AdaptiveQuestion[] {
    const questions: AdaptiveQuestion[] = [];
    
    for (let i = 0; i < count; i++) {
      const difficulty = difficulties[i % difficulties.length];
      questions.push({
        question: `Question ${i + 1} about ${topicName} (${difficulty})`,
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctAnswer: 'A',
        difficulty,
        topicId,
        topicName,
        marks: this.getMarksForDifficulty(difficulty)
      });
    }
    
    return questions;
  }

  /**
   * Get marks based on difficulty
   */
  private static getMarksForDifficulty(difficulty: Difficulty): number {
    switch (difficulty) {
      case 'EASY': return 1;
      case 'MEDIUM': return 2;
      case 'HARD': return 3;
      default: return 2;
    }
  }

  /**
   * Get default performance profile
   */
  private static getDefaultProfile(): UserPerformanceProfile {
    return {
      overallAccuracy: 0.5,
      topicScores: {},
      weakTopics: [],
      strongTopics: [],
      averageTimePerQuestion: 90,
      preferredDifficulty: 'MEDIUM'
    };
  }

  /**
   * Adjust difficulty based on real-time performance
   */
  static calculateNextDifficulty(
    currentDifficulty: number,
    isCorrect: boolean,
    responseTime: number,
    expectedTime: number
  ): number {
    let adjustment = 0;
    
    // Adjust based on correctness
    if (isCorrect) {
      adjustment += 0.1;
      // Bonus for quick correct answers
      if (responseTime < expectedTime * 0.5) {
        adjustment += 0.05;
      }
    } else {
      adjustment -= 0.15;
    }

    // Clamp between 0 and 1
    return Math.max(0, Math.min(1, currentDifficulty + adjustment));
  }
}
